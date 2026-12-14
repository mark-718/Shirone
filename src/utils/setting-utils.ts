import {
	AUTO_MODE,
	DARK_MODE,
	DEFAULT_THEME,
	LIGHT_MODE,
	TEXTURE_CHANGE_EVENT,
	TEXTURE_OPACITY_KEY,
	TEXTURE_PRESET_KEY,
	TEXTURE_PRESETS,
	THEME_CHANGE_EVENT,
	WALLPAPER_MODE_CHANGE_EVENT,
	WALLPAPER_MODE_KEY,
} from "@constants/constants.ts";
import { applyCurrentScheme } from "@utils/theme-utils";
import { expressiveCodeConfig, resolveSiteThemeOptions, siteConfig } from "@/config";
import type { LIGHT_DARK_MODE, WallpaperMode } from "@/types/config";
import type { TexturePreset } from "@/types/textureConfig";
import { readPreference, writePreference } from "./preferences-storage";

export function isTexturePreset(value: unknown): value is TexturePreset {
	return (
		typeof value === "string" &&
		(TEXTURE_PRESETS as readonly string[]).includes(value)
	);
}

export function getDefaultTexturePreset(): TexturePreset {
	const textureCfg =
		typeof siteConfig.texture === "object" ? siteConfig.texture : undefined;
	const fallback = textureCfg?.defaultPreset ?? "starlight";
	const value =
		document.getElementById("config-carrier")?.dataset.texturePreset;
	return isTexturePreset(value) ? value : fallback;
}

export function getStoredTexturePreset(): TexturePreset {
	const value = readPreference(TEXTURE_PRESET_KEY);
	return isTexturePreset(value) ? value : getDefaultTexturePreset();
}

export function setTexturePreset(preset: TexturePreset): void {
	writePreference(TEXTURE_PRESET_KEY, preset);
	document.documentElement.dataset.texturePreset = preset;
	window.dispatchEvent(
		new CustomEvent(TEXTURE_CHANGE_EVENT, {
			detail: { preset, opacity: getStoredTextureOpacity() },
		}),
	);
}

export function getDefaultTextureOpacity(): number {
	const textureCfg =
		typeof siteConfig.texture === "object" ? siteConfig.texture : undefined;
	const fallback = textureCfg?.defaultOpacity ?? 0.12;
	const carrier = document.getElementById("config-carrier");
	const val = carrier?.dataset.textureOpacity;
	if (val) {
		const parsed = Number.parseFloat(val);
		if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
			return parsed;
		}
	}
	return fallback;
}

export function getStoredTextureOpacity(): number {
	const value = readPreference(TEXTURE_OPACITY_KEY);
	if (value) {
		const parsed = Number.parseFloat(value);
		if (!Number.isNaN(parsed) && parsed >= 0 && parsed <= 1) {
			return parsed;
		}
	}
	return getDefaultTextureOpacity();
}

export function setTextureOpacity(opacity: number): void {
	const clamped = Math.min(Math.max(opacity, 0), 1);
	writePreference(TEXTURE_OPACITY_KEY, String(clamped));
	document.documentElement.style.setProperty(
		"--texture-opacity",
		String(clamped),
	);
	window.dispatchEvent(
		new CustomEvent(TEXTURE_CHANGE_EVENT, {
			detail: { preset: getStoredTexturePreset(), opacity: clamped },
		}),
	);
}

export function isWallpaperMode(value: unknown): value is WallpaperMode {
	return (
		value === "banner" ||
		value === "none" ||
		value === "fullscreen" ||
		value === "overlay"
	);
}

export function getDefaultWallpaperMode(): WallpaperMode {
	const value =
		document.getElementById("config-carrier")?.dataset.wallpaperMode;
	return isWallpaperMode(value) ? value : "none";
}

export function getStoredWallpaperMode(): WallpaperMode {
	const value = readPreference(WALLPAPER_MODE_KEY);
	return isWallpaperMode(value) ? value : getDefaultWallpaperMode();
}

export function setWallpaperMode(mode: WallpaperMode): void {
	writePreference(WALLPAPER_MODE_KEY, mode);
	const effective = resolveEffectiveWallpaperMode(mode);
	document.documentElement.dataset.wallpaperMode = effective;
	window.dispatchEvent(
		new CustomEvent(WALLPAPER_MODE_CHANGE_EVENT, { detail: { mode: effective } }),
	);
}

/**
 * 当前皮肤能否使用「整页壁纸」（全屏 / 覆盖透明）。
 *
 * `siteTheme.pageWallpaperIds` 留空表示不限制；一旦填写，未列出的皮肤
 * （通常包含 `default`）会把这两个模式回落成横幅，避免切回主题原貌后
 * 页面还挂着满屏壁纸、却没有任何入口能改回来。
 */
export function allowsPageWallpaper(siteThemeId?: string): boolean {
	const ids = resolveSiteThemeOptions().pageWallpaperIds;
	if (ids.length === 0) return true;
	return ids.includes(siteThemeId ?? "default");
}

/** 把访客的存储选择换算成当前皮肤下真正生效的背景模式 */
export function resolveEffectiveWallpaperMode(mode: WallpaperMode): WallpaperMode {
	if (mode !== "fullscreen" && mode !== "overlay") return mode;
	return allowsPageWallpaper(document.documentElement.dataset.siteTheme)
		? mode
		: "banner";
}

/**
 * 站点皮肤（skin）偏好读写。
 *
 * 皮肤只是 `html[data-site-theme]` 一个属性：写属性即切换，CSS 负责其余部分，
 * 组件不重挂载，所以切皮肤不会打断 Swup、播放器或侧栏状态。
 */
const SITE_THEME_KEY = "site-theme";

/** 当前站点允许的皮肤 id（首个固定为 default，即主题原貌） */
export function getSiteThemeIds(): string[] {
	return resolveSiteThemeOptions().ids;
}

export function isSiteThemeId(value: unknown): value is string {
	return typeof value === "string" && getSiteThemeIds().includes(value);
}

/** 站点配置里的默认皮肤；皮肤系统关闭时恒为 default */
export function getDefaultSiteTheme(): string {
	return resolveSiteThemeOptions().defaultId;
}

export function getStoredSiteTheme(): string {
	const value = readPreference(SITE_THEME_KEY);
	return isSiteThemeId(value) ? value : getDefaultSiteTheme();
}

export function setSiteTheme(id: string): void {
	if (!isSiteThemeId(id)) {
		return;
	}
	writePreference(SITE_THEME_KEY, id);
	document.documentElement.dataset.siteTheme = id;
	// 皮肤切换可能改变整页壁纸的可用性（如切回 default），立即重放一次背景模式
	const stored = getStoredWallpaperMode();
	const effective = resolveEffectiveWallpaperMode(stored);
	if (document.documentElement.dataset.wallpaperMode !== effective) {
		document.documentElement.dataset.wallpaperMode = effective;
		window.dispatchEvent(
			new CustomEvent(WALLPAPER_MODE_CHANGE_EVENT, {
				detail: { mode: effective },
			}),
		);
	}
}

export function getDefaultHue(): number {
	return siteConfig.themeColor.hue;
}

export function getHue(): number {
	const stored = readPreference("hue");
	return stored ? Number.parseInt(stored, 10) : getDefaultHue();
}

export function setHue(hue: number): void {
	writePreference("hue", String(hue));
	const r = document.querySelector(":root") as HTMLElement;
	if (!r) {
		return;
	}
	r.style.setProperty("--hue", String(hue));
	applyCurrentScheme();
}

export function applyThemeToDocument(theme: LIGHT_DARK_MODE): void {
	switch (theme) {
		case LIGHT_MODE:
			document.documentElement.classList.remove("dark");
			break;
		case DARK_MODE:
			document.documentElement.classList.add("dark");
			break;
		case AUTO_MODE:
			if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
				document.documentElement.classList.add("dark");
			} else {
				document.documentElement.classList.remove("dark");
			}
			break;
	}

	// Set the theme for Expressive Code based on current mode
	// (light/dark code block themes)
	const isDark = document.documentElement.classList.contains("dark");
	document.documentElement.setAttribute(
		"data-theme",
		isDark
			? (expressiveCodeConfig.darkTheme ?? expressiveCodeConfig.theme)
			: (expressiveCodeConfig.lightTheme ?? expressiveCodeConfig.theme),
	);

	// 广播明暗状态变化，供按需加载的第三方组件（如 giscus iframe）同步主题
	window.dispatchEvent(
		new CustomEvent(THEME_CHANGE_EVENT, { detail: { isDark } }),
	);

	// Dark mode affects the resolved M3/M3E scheme
	applyCurrentScheme();
}

export function setTheme(theme: LIGHT_DARK_MODE): void {
	writePreference("theme", theme);
	applyThemeToDocument(theme);
}

export function getStoredTheme(): LIGHT_DARK_MODE {
	return (readPreference("theme") as LIGHT_DARK_MODE) || DEFAULT_THEME;
}

const MOTION_KEY = "mc-motion";

/** 是否开启「减少动态效果」（手动覆盖 prefers-reduced-motion） */
export function getMotionPreference(): boolean {
	return readPreference(MOTION_KEY) === "reduced";
}

export function applyMotionPreference(reduced: boolean): void {
	document.documentElement.classList.toggle("motion-reduced", reduced);
}

export function setMotionPreference(reduced: boolean): void {
	writePreference(MOTION_KEY, reduced ? "reduced" : "full");
	applyMotionPreference(reduced);
}
