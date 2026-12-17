/**
 * 音乐播放列表的构建期处理：解析配置 + 把封面压成 webp 并生成 srcset。
 *
 * 侧栏播放器和顶栏播放按钮共用这一份结果。原因：音乐运行时是全局单例，
 * 谁先调用 getMusicRuntime() 就用谁的 options 初始化；如果顶栏按钮拿未优化的
 * playlist 抢先初始化，侧栏封面会退回原始资源路径（在 /src 下根本取不到图）。
 * 统一入口后，无论谁先挂载，播放列表都是同一份已优化数据。
 */
import { getImage } from "astro:assets";
import { resolveImageAsset } from "@utils/asset-utils";
import { musicConfig, resolveMusicOptions } from "@/config/musicConfig";
import type { ResolvedMusicOptions } from "@/config/musicConfig";
import { musicTracks } from "@/data/music";

/** 侧栏封面按 52px 展示，出两档候选够用 */
const COVER_WIDTHS = [64, 128] as const;

export async function resolveOptimizedMusicOptions(): Promise<ResolvedMusicOptions | null> {
	const options = resolveMusicOptions(musicConfig);
	if (!options) return null;

	const configuredTracks =
		musicConfig.tracks ??
		(musicConfig.provider === "local" || musicConfig.provider === "mixed"
			? musicTracks
			: []);
	const configuredCovers = new Map(
		configuredTracks.map((track) => [track.id.trim(), track.cover] as const),
	);

	return {
		...options,
		playlist: await Promise.all(
			options.playlist.map(async (track) => {
				const configuredCover = configuredCovers.get(track.id) ?? track.cover;
				if (!configuredCover) return track;
				const asset = await resolveImageAsset(configuredCover);
				if (typeof asset === "string") return track;
				const widths: number[] = COVER_WIDTHS.filter(
					(width) => width <= asset.width,
				);
				if (!widths.length) widths.push(asset.width);
				const candidates = await Promise.all(
					widths.map(async (width) => ({
						width,
						image: await getImage({
							src: asset,
							width,
							format: "webp",
							quality: 68,
						}),
					})),
				);
				return {
					...track,
					cover: candidates.at(-1)?.image.src ?? asset.src,
					coverSrcset: candidates
						.map(({ image, width }) => `${image.src} ${width}w`)
						.join(", "),
					coverSizes: "52px",
					coverWidth: asset.width,
					coverHeight: asset.height,
				};
			}),
		),
	};
}