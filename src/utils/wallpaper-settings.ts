/**
 * 壁纸（Banner / 整页壁纸）的访客偏好。
 *
 * 站点在 `siteConfig.banner` 里决定「有没有」这些能力（标题、轮播、水波纹、渐变过渡），
 * 这里只记录访客想不想看：站点没开的能力不会出现在面板里，也就不会写出多余键。
 *
 * 除了四个开关，还存放「整页壁纸」的排布（经典 / Hero）与三个透明设置。
 * 所有写入都会同步 `<html>` 的 data 属性与 CSS 变量，样式立即生效，不必刷新。
 */
import type { WallpaperLayout } from "@/types/config";

export const WALLPAPER_KEYS = {
	/** 首页壁纸标题（banner.homeText） */
	title: "wallpaper-home-title",
	/** 多图轮播（banner.carousel.enable） */
	carousel: "wallpaper-carousel",
	/** 底部水波纹（banner.waves） */
	waves: "wallpaper-waves",
	/** 轮播交叉淡入；关闭后瞬时切换 */
	fade: "wallpaper-fade",
} as const;

export type WallpaperSettingId = keyof typeof WALLPAPER_KEYS;
/** 面板切换后广播，首帧与 BannerStage 之外的消费方可以即时跟上 */
export const WALLPAPER_CHANGE_EVENT = "wallpaper-settings-change";

/** id → `<html>` 上的 dataset 键，与 Layout.astro 首帧脚本保持一致 */
const DATASET_KEYS: Record<WallpaperSettingId, string> = {
	title: "wallpaperTitle",
	carousel: "wallpaperCarousel",
	waves: "wallpaperWaves",
	fade: "wallpaperFade",
};

/** 把单项状态同步到 `<html data-wallpaper-…>`，CSS 规则据此生效 */
function applyToDocument(id: WallpaperSettingId, enabled: boolean): void {
	if (typeof document === "undefined") return;
	document.documentElement.dataset[DATASET_KEYS[id]] = enabled ? "on" : "off";
}

/** 读取单项；未设置时返回 true（跟随站点默认） */
export function getWallpaperSetting(id: WallpaperSettingId): boolean {
	if (typeof localStorage === "undefined") return true;
	return localStorage.getItem(WALLPAPER_KEYS[id]) !== "off";
}

/** 写入单项：落盘 → 同步属性 → 广播 */
export function setWallpaperSetting(
	id: WallpaperSettingId,
	enabled: boolean,
): void {
	if (typeof localStorage === "undefined") return;
	localStorage.setItem(WALLPAPER_KEYS[id], enabled ? "on" : "off");
	applyToDocument(id, enabled);
	window.dispatchEvent(
		new CustomEvent(WALLPAPER_CHANGE_EVENT, { detail: { id, enabled } }),
	);
}

/** 恢复单项为站点默认：清掉存储键 → 属性回 on → 广播 */
export function resetWallpaperSetting(id: WallpaperSettingId): void {
	if (typeof localStorage === "undefined") return;
	localStorage.removeItem(WALLPAPER_KEYS[id]);
	applyToDocument(id, true);
	window.dispatchEvent(
		new CustomEvent(WALLPAPER_CHANGE_EVENT, { detail: { id, enabled: true } }),
	);
}

// ---------------------------------------------------------------------------
// 整页壁纸（fullscreen / overlay）
// ---------------------------------------------------------------------------

/** `fullscreen` 下首页首屏排布 */
export const WALLPAPER_LAYOUT_KEY = "wallpaper-layout";
export const DEFAULT_WALLPAPER_LAYOUT: WallpaperLayout = "classic";

export interface WallpaperAppearance {
	/** fullscreen 之外的那层壁纸不透明度（0–100，仅 overlay 生效） */
	opacity: number;
	/** 壁纸模糊半径（0–24px） */
	blur: number;
	/** 内容表面不透明度（30–100） */
	card: number;
}

export const DEFAULT_WALLPAPER_APPEARANCE: WallpaperAppearance = {
	opacity: 80,
	blur: 10,
	card: 60,
};

const APPEARANCE_KEYS = {
	opacity: "wallpaper-wallpaper-opacity",
	blur: "wallpaper-blur",
	card: "wallpaper-card-opacity",
} as const;

export type WallpaperAppearanceId = keyof typeof APPEARANCE_KEYS;

/** 把三个数值写成 CSS 变量（0–1 / px / 0–1），首帧与面板共用这套映射 */
function applyAppearance(appearance: WallpaperAppearance): void {
	if (typeof document === "undefined") return;
	const root = document.documentElement;
	root.style.setProperty(
		"--wallpaper-page-opacity",
		String(appearance.opacity / 100),
	);
	root.style.setProperty("--wallpaper-blur", `${appearance.blur}px`);
	// 纯数字版本：CSS 用它算 blur 半径和补边放大倍数，
	// 让「全屏壁纸」与「覆盖透明」共用同一套几何，切换时背景不会一大一小
	root.style.setProperty("--wallpaper-blur-num", String(appearance.blur));
	root.style.setProperty(
		"--wallpaper-card-opacity",
		String(appearance.card / 100),
	);
}

function clamp(value: number, min: number, max: number): number {
	return Math.min(max, Math.max(min, value));
}

export function getWallpaperLayout(): WallpaperLayout {
	if (typeof localStorage === "undefined") return DEFAULT_WALLPAPER_LAYOUT;
	const value = localStorage.getItem(WALLPAPER_LAYOUT_KEY);
	return value === "hero" || value === "classic"
		? value
		: DEFAULT_WALLPAPER_LAYOUT;
}

export function setWallpaperLayout(layout: WallpaperLayout): void {
	if (typeof localStorage === "undefined") return;
	localStorage.setItem(WALLPAPER_LAYOUT_KEY, layout);
	document.documentElement.dataset.wallpaperLayout = layout;
	window.dispatchEvent(
		new CustomEvent(WALLPAPER_CHANGE_EVENT, {
			detail: { id: "layout", layout },
		}),
	);
}

export function getWallpaperAppearance(): WallpaperAppearance {
	const result = { ...DEFAULT_WALLPAPER_APPEARANCE };
	if (typeof localStorage === "undefined") return result;
	for (const id of Object.keys(APPEARANCE_KEYS) as WallpaperAppearanceId[]) {
		const raw = localStorage.getItem(APPEARANCE_KEYS[id]);
		if (raw === null) continue;
		const parsed = Number.parseFloat(raw);
		if (Number.isFinite(parsed)) result[id] = parsed;
	}
	return result;
}

export function setWallpaperAppearance(
	id: WallpaperAppearanceId,
	value: number,
): void {
	if (typeof localStorage === "undefined") return;
	const limits: Record<WallpaperAppearanceId, [number, number]> = {
		opacity: [0, 100],
		blur: [0, 24],
		card: [30, 100],
	};
	const [min, max] = limits[id];
	const next = Math.round(clamp(value, min, max));
	localStorage.setItem(APPEARANCE_KEYS[id], String(next));
	const appearance = getWallpaperAppearance();
	appearance[id] = next;
	applyAppearance(appearance);
	window.dispatchEvent(
		new CustomEvent(WALLPAPER_CHANGE_EVENT, {
			detail: { id, appearance },
		}),
	);
}

/** 三项一起回默认：清键 + 重设变量 */
export function resetWallpaperAppearance(): void {
	if (typeof localStorage === "undefined") return;
	for (const key of Object.values(APPEARANCE_KEYS)) {
		localStorage.removeItem(key);
	}
	applyAppearance(DEFAULT_WALLPAPER_APPEARANCE);
	window.dispatchEvent(
		new CustomEvent(WALLPAPER_CHANGE_EVENT, {
			detail: { id: "reset", appearance: DEFAULT_WALLPAPER_APPEARANCE },
		}),
	);
}