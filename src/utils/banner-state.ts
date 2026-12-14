import type { WallpaperMode } from "@/types/config";
import type { SidebarPage } from "@/types/sidebarConfig";

export type BannerViewport = "desktop" | "mobile";
export type BannerContentLayout = "banner" | "compact";

export type BannerCopyMode = "home" | "context" | null;

export interface BannerStateInput {
	mode: WallpaperMode;
	page: SidebarPage | undefined;
	viewport: BannerViewport;
	imageCount: number;
	carouselEnabled: boolean;
	reducedMotion: boolean;
}

export interface BannerState {
	visible: boolean;
	assetGroup: BannerViewport | null;
	copyMode: BannerCopyMode;
	rotate: boolean;
	transparentTopAppBar: boolean;
	contentLayout: BannerContentLayout;
}

export function resolveBannerState(input: BannerStateInput): BannerState {
	const isHome = input.page === "home";
	// fullscreen / overlay 是「整页壁纸」：它在任何页面、任何视口都作为背景存在，
	// 但只有首页那套大标题文案会出现；文章页不抢 attention，只留背景。
	const isPageWallpaper =
		input.mode === "fullscreen" || input.mode === "overlay";
	const bannerLike = input.mode === "banner" || isPageWallpaper;
	const visible =
		bannerLike &&
		input.imageCount > 0 &&
		(isPageWallpaper ||
			input.viewport === "desktop" ||
			isHome);

	const copyMode: BannerCopyMode = !visible
		? null
		: isHome
			? "home"
			: isPageWallpaper
				? null
				: "context";

	return {
		visible,
		assetGroup: visible ? input.viewport : null,
		copyMode,
		rotate:
			visible &&
			// 整页壁纸是「背景」而不是「横幅」，轮播会让整屏画面在阅读时闪动，
			// 所以只在横幅模式下转动；全屏 / 覆盖透明固定一张。
			!isPageWallpaper &&
			input.carouselEnabled &&
			input.imageCount > 1 &&
			!input.reducedMotion,
		transparentTopAppBar: visible,
		// 整页壁纸不留横幅占位，内容直接从顶栏下方开始，只有 hero 布局会另开一屏
		contentLayout: visible && input.mode === "banner" ? "banner" : "compact",
	};
}
