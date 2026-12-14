<script lang="ts">
import AccentBar from "@components/atoms/display/AccentBar.svelte";
import PanelStack from "@components/atoms/display/PanelStack.svelte";
import SegmentedButton from "@components/atoms/selection/SegmentedButton.svelte";
import Slider from "@components/atoms/selection/Slider.svelte";
import Switch from "@components/atoms/selection/Switch.svelte";
import I18nKey from "@i18n/i18nKey";
import { i18n } from "@i18n/translation";
import Icon from "@iconify/svelte";
import {
	defaultMode,
	flipToMode,
	getStoredMode,
	LAYOUT_MODE_CHANGE_EVENT,
	storeMode,
} from "@utils/layout-mode";
import {
	MC_SPECS,
	MC_STYLES,
	type McSpec,
	type McStyle,
} from "@utils/mc-types";
import {
	getDefaultHue,
	getDefaultSiteTheme,
	getDefaultTextureOpacity,
	getDefaultTexturePreset,
	getHue,
	getMotionPreference,
	getSiteThemeIds,
	getStoredSiteTheme,
	getStoredTextureOpacity,
	getStoredTexturePreset,
	getStoredWallpaperMode,
	setHue,
	setMotionPreference,
	setSiteTheme,
	setTextureOpacity,
	setTexturePreset,
	setWallpaperMode,
} from "@utils/setting-utils";
import {
	getSpec,
	getStyle,
	loadSchemeEngine,
	setSpec,
	setStyle,
	warnSchemeEngineUnavailable,
} from "@utils/theme-utils";
import { getStoredSakura, setSakura } from "@utils/sakura";
import {
	DEFAULT_WALLPAPER_APPEARANCE,
	getWallpaperAppearance,
	getWallpaperLayout,
	getWallpaperSetting,
	resetWallpaperAppearance,
	resetWallpaperSetting,
	setWallpaperAppearance,
	setWallpaperLayout,
	setWallpaperSetting,
} from "@utils/wallpaper-settings";
import { onMount } from "svelte";
import {
	getDefaultSpec,
	getDefaultStyle,
	resolveDisplaySettings,
	siteConfig,
} from "@/config";
import type { WallpaperLayout, WallpaperMode } from "@/types/config";
import type { PostListMode } from "@/types/postListConfig";
import type { TexturePreset } from "@/types/textureConfig";

let { class: className = "" }: { class?: string } = $props();

const displayConfig = resolveDisplaySettings();

const defaultHue = getDefaultHue();
const defaultStyle = getDefaultStyle() as McStyle;
const defaultSpec = getDefaultSpec() as McSpec;
let hue = $state(getHue());
let style = $state<McStyle>(getStyle());
let spec = $state<McSpec>(getSpec());
let dark = $state(
	typeof document !== "undefined" &&
		document.documentElement.classList.contains("dark"),
);

let motionReduced = $state(false);
// 樱花特效：纯访客偏好，独立于站点配色，切换后由常驻的 SakuraPetals 监听事件即时响应
let sakuraEnabled = $state(false);
let lastAppliedSakura = sakuraEnabled;
// 九宫格色卡在面板首次打开前不计算（9 次配色解算只在用户真正查看时发生）
let panelOpened = $state(false);
// 配色引擎（约 80 KB）不进首屏：面板首次打开时才加载，到达前色卡留空
let schemeEngine = $state<Awaited<ReturnType<typeof loadSchemeEngine>> | null>(
	null,
);
let schemeEngineRequested = false;
// 加载失败（断网、部署后旧文件已不存在）时色卡继续留空，下次打开面板再试一次
function requestSchemeEngine() {
	if (schemeEngine || schemeEngineRequested) return;
	schemeEngineRequested = true;
	void loadSchemeEngine()
		.then((engine) => {
			schemeEngine = engine;
		}, warnSchemeEngineUnavailable)
		.finally(() => {
			schemeEngineRequested = false;
		});
}

// 文章列表布局（list/grid）：初始值取访客偏好，变化时存储 + FLIP 重排
const defaultLayoutMode = defaultMode();
let postListMode = $state<PostListMode>(getStoredMode());
let lastAppliedMode = postListMode;
const defaultWallpaperMode = siteConfig.wallpaperMode.defaultMode;
let wallpaperMode = $state<WallpaperMode>(getStoredWallpaperMode());
let lastAppliedWallpaperMode = wallpaperMode;

// 背景纹理预设与浓度
const defaultTexturePreset = getDefaultTexturePreset();
const defaultTextureOpacity = getDefaultTextureOpacity();
let texturePreset = $state<TexturePreset>(getStoredTexturePreset());
let lastAppliedTexturePreset = texturePreset;
let textureOpacity = $state<number>(getStoredTextureOpacity());

// 站点实际开启了哪些壁纸能力（构建期配置），只有开启的才在面板里出现
const wallpaperToggles = {
	title: siteConfig.banner.homeText.enable,
	carousel: siteConfig.banner.carousel.enable,
	waves: siteConfig.banner.waves.enable,
	// 渐变过渡依附于轮播，没有轮播就没有交叉淡入
	fade: siteConfig.banner.carousel.enable,
};
const hasWallpaperToggles =
	wallpaperToggles.title ||
	wallpaperToggles.carousel ||
	wallpaperToggles.waves ||
	wallpaperToggles.fade;

// 壁纸细项：标题 / 轮播 / 水波纹 / 渐变过渡。
let wallpaperTitle = $state(getWallpaperSetting("title"));
let wallpaperCarousel = $state(getWallpaperSetting("carousel"));
let wallpaperWaves = $state(getWallpaperSetting("waves"));
let wallpaperFade = $state(getWallpaperSetting("fade"));
// 记录已落盘的值，避免首帧把「跟随站点默认」写成显式值
const lastAppliedWallpaper = {
	title: wallpaperTitle,
	carousel: wallpaperCarousel,
	waves: wallpaperWaves,
	fade: wallpaperFade,
};

// 整页壁纸：首页首屏排布 + 三个透明设置
let wallpaperLayout = $state<WallpaperLayout>(getWallpaperLayout());
let lastAppliedLayout = wallpaperLayout;
const initialAppearance = getWallpaperAppearance();
let wallpaperOpacity = $state(initialAppearance.opacity);
let wallpaperBlur = $state(initialAppearance.blur);
let wallpaperCard = $state(initialAppearance.card);
const lastAppliedAppearance = { ...initialAppearance };

// 站点皮肤：id → 卡片（名称 / 一句说明 / 图标）。
// 新增皮肤时在这里补一条；未登记的皮肤退回原始 id 与通用图标，
// 这样样式文件先落地、文案后补也不会出现空白卡片。
const siteThemeCards: {
	value: string;
	label: string;
	desc: string;
	icon: string;
}[] = getSiteThemeIds().map((id) => ({
	value: id,
	label:
		id === "default"
			? i18n(I18nKey.siteThemeDefault)
			: id === "shironemark"
				? i18n(I18nKey.siteThemeShironemark)
				: id,
	desc:
		id === "default"
			? i18n(I18nKey.siteThemeDefaultDesc)
			: id === "shironemark"
				? i18n(I18nKey.siteThemeShironemarkDesc)
				: "",
	icon:
		id === "default"
			? "material-symbols:dashboard-outline"
			: id === "shironemark"
				? "material-symbols:contrast"
				: "material-symbols:palette-outline",
}));

/**
 * 面板标签页。和「一把全重置」不同，每一页里的每个分组都有自己的 ↺，
 * 所以这里只负责切换视图，不再持有分段重置。
 */
type PanelTab = "appearance" | "wallpaper" | "effects" | "theme";
let activeTab = $state<PanelTab>("appearance");

/**
 * 自制皮肤面板的标签页。默认皮肤走另一套两页标签（外观 / 主题），
 * 见下方 legacyTab。
 */
const tabs = $derived(
	[
		{
			id: "appearance" as const,
			icon: "material-symbols:palette-outline",
			labelKey: I18nKey.appearanceTab,
		},
		{
			id: "wallpaper" as const,
			icon: "material-symbols:wallpaper",
			labelKey: I18nKey.wallpaperTab,
		},
		{
			id: "effects" as const,
			icon: "material-symbols:auto-awesome-outline-rounded",
			labelKey: I18nKey.effectsTab,
		},
		{
			id: "theme" as const,
			icon: "material-symbols:layers-outline",
			labelKey: I18nKey.themeTab,
		},
	].filter((tab) => {
		// 关掉对应能力时这一页不出现在标签行里，面板不会出现空页
		if (tab.id === "theme") return displayConfig.siteTheme;
		if (tab.id === "wallpaper") return displayConfig.wallpaperMode;
		if (tab.id === "effects")
			return displayConfig.reduceMotion || displayConfig.sakura;
		return true;
	}),
);

/** 默认皮肤：外观 / 主题 两页。主题页只放皮肤切换，其余保持主题原貌。 */
let legacyTab = $state<"appearance" | "theme">("appearance");
const defaultSiteTheme = getDefaultSiteTheme();
let siteTheme = $state(getStoredSiteTheme());
let lastAppliedSiteTheme = siteTheme;
/**
 * 自制皮肤才用这套分段面板；默认皮肤保持主题原貌的单页面板。
 * 这样自定义功能全压在一条分支里，回退到上游主题时几乎零改动。
 */
const usesCustomPanel = $derived(siteTheme !== "default");

const textureOptions: {
	value: TexturePreset;
	labelKey: I18nKey;
	icon: string;
}[] = [
	{
		value: "none",
		labelKey: I18nKey.texturePresetNone,
		icon: "material-symbols:block-rounded",
	},
	{
		value: "starlight",
		labelKey: I18nKey.texturePresetStarlight,
		icon: "material-symbols:auto-awesome-outline-rounded",
	},
	{
		value: "cyber-dots",
		labelKey: I18nKey.texturePresetCyberDots,
		icon: "material-symbols:grid-view-rounded",
	},
	{
		value: "topography",
		labelKey: I18nKey.texturePresetTopography,
		icon: "material-symbols:waves-rounded",
	},
	{
		value: "geometric",
		labelKey: I18nKey.texturePresetGeometric,
		icon: "material-symbols:category-outline-rounded",
	},
	{
		value: "sakura",
		labelKey: I18nKey.texturePresetSakura,
		icon: "material-symbols:local-florist-outline-rounded",
	},
	{
		value: "jigsaw",
		labelKey: I18nKey.texturePresetJigsaw,
		icon: "material-symbols:extension-outline",
	},
];

/** 自制皮肤：四种背景模式 */
const wallpaperModeOptions: {
	value: WallpaperMode;
	labelKey: I18nKey;
	icon: string;
}[] = [
	{
		value: "banner",
		labelKey: I18nKey.wallpaperModeBanner,
		icon: "material-symbols:web-asset",
	},
	{
		value: "fullscreen",
		labelKey: I18nKey.wallpaperModeFullscreen,
		icon: "material-symbols:fullscreen",
	},
	{
		value: "overlay",
		labelKey: I18nKey.wallpaperModeOverlay,
		icon: "material-symbols:blur-on",
	},
	{
		value: "none",
		labelKey: I18nKey.wallpaperModeNone,
		icon: "material-symbols:format-color-fill",
	},
];

/** 默认皮肤：只有主题原貌的两档 */
const legacyWallpaperOptions: { value: string; label: string }[] = [
	{ value: "none", label: i18n(I18nKey.wallpaperModeNone) },
	{ value: "banner", label: i18n(I18nKey.wallpaperModeBanner) },
];

// 明暗切换时重算色卡（LightDarkSwitch 改 <html> 的 class）
onMount(() => {
	const observer = new MutationObserver(() => {
		dark = document.documentElement.classList.contains("dark");
	});
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"],
	});
	motionReduced = getMotionPreference();
	sakuraEnabled = getStoredSakura();
	lastAppliedSakura = sakuraEnabled;
	const panel = document.getElementById("display-setting");
	// 引擎到手之前一直观察：每次打开面板都会再请求一次，直到加载成功
	let panelWasOpen = false;
	const onPanelClassChange = () => {
		const open = !panel?.classList.contains("float-panel-closed");
		if (open && !panelWasOpen) {
			panelOpened = true;
			requestSchemeEngine();
		}
		panelWasOpen = open;
		if (schemeEngine) panelObserver.disconnect();
	};
	const panelObserver = new MutationObserver(onPanelClassChange);
	if (panel) {
		panelObserver.observe(panel, {
			attributes: true,
			attributeFilter: ["class"],
		});
		onPanelClassChange();
	}
	return () => {
		observer.disconnect();
		panelObserver.disconnect();
	};
});

// ---- 分组重置：每段只回滚自己那几项，其余访客偏好原样保留 ----

/** 主题配色：色相 / 配色风格 / Color Spec */
function resetThemeColor() {
	hue = defaultHue;
	style = defaultStyle;
	spec = defaultSpec;
}

/** 列表布局 */
function resetLayout() {
	postListMode = defaultLayoutMode;
}

/** 背景纹理（预设 + 浓度） */
function resetTexture() {
	texturePreset = defaultTexturePreset;
	textureOpacity = defaultTextureOpacity;
}

/** 页面背景模式（横幅 / 纯色） */
function resetWallpaperMode2() {
	wallpaperMode = defaultWallpaperMode;
}

/** 壁纸细项：清掉存储键，重新跟随站点默认 */
function resetWallpaperExtras() {
	for (const id of ["title", "carousel", "waves", "fade"] as const) {
		resetWallpaperSetting(id);
	}
	lastAppliedWallpaper.title = true;
	lastAppliedWallpaper.carousel = true;
	lastAppliedWallpaper.waves = true;
	lastAppliedWallpaper.fade = true;
	wallpaperTitle = true;
	wallpaperCarousel = true;
	wallpaperWaves = true;
	wallpaperFade = true;
}

/** 全屏布局：回到经典 */
function resetFullscreenLayout() {
	lastAppliedLayout = "classic";
	wallpaperLayout = "classic";
	setWallpaperLayout("classic");
}

/** 透明设置：三项一起回默认 */
function resetAppearance() {
	resetWallpaperAppearance();
	const defaults = DEFAULT_WALLPAPER_APPEARANCE;
	Object.assign(lastAppliedAppearance, defaults);
	wallpaperOpacity = defaults.opacity;
	wallpaperBlur = defaults.blur;
	wallpaperCard = defaults.card;
}

/** 动效与特效：减少动效 + 樱花 */
function resetEffects() {
	motionReduced = false;
	lastAppliedSakura = false;
	sakuraEnabled = false;
}

/** 整站皮肤 */
function resetSiteTheme2() {
	siteTheme = defaultSiteTheme;
}

/** 默认皮肤面板的「一键恢复」：与主题原貌一致，回滚全部外观项 */
function confirmReset() {
	resetThemeColor();
	resetLayout();
	resetTexture();
	resetEffects();
	wallpaperMode = defaultWallpaperMode;
	siteTheme = defaultSiteTheme;
}

// 各组是否有可重置的偏离（控制各自 ↺ 的可见性）
const themeColorDirty = $derived(
	hue !== defaultHue || style !== defaultStyle || spec !== defaultSpec,
);
const layoutDirty = $derived(postListMode !== defaultLayoutMode);
const textureDirty = $derived(
	texturePreset !== defaultTexturePreset ||
		textureOpacity !== defaultTextureOpacity,
);
const wallpaperModeDirty = $derived(wallpaperMode !== defaultWallpaperMode);
const wallpaperExtrasDirty = $derived(
	!wallpaperTitle || !wallpaperCarousel || !wallpaperWaves || !wallpaperFade,
);
const fullscreenLayoutDirty = $derived(wallpaperLayout !== "classic");
const appearanceDirty = $derived(
	wallpaperOpacity !== DEFAULT_WALLPAPER_APPEARANCE.opacity ||
		wallpaperBlur !== DEFAULT_WALLPAPER_APPEARANCE.blur ||
		wallpaperCard !== DEFAULT_WALLPAPER_APPEARANCE.card,
);
const effectsDirty = $derived(motionReduced || sakuraEnabled);
const siteThemeDirty = $derived(siteTheme !== defaultSiteTheme);
/** 默认皮肤面板的全局重置可见性 */
const isDirty = $derived(
	themeColorDirty ||
		layoutDirty ||
		textureDirty ||
		effectsDirty ||
		wallpaperModeDirty ||
		siteThemeDirty,
);

$effect(() => {
	if (hue || hue === 0) setHue(hue);
});
$effect(() => {
	setStyle(style);
});
$effect(() => {
	setSpec(spec);
});
$effect(() => {
	setMotionPreference(motionReduced);
});
// 樱花特效：与动效偏好同一套「首帧不写、变化才落盘」的保护逻辑
$effect(() => {
	if (sakuraEnabled === lastAppliedSakura) return;
	lastAppliedSakura = sakuraEnabled;
	setSakura(sakuraEnabled);
});
$effect(() => {
	if (wallpaperMode === lastAppliedWallpaperMode) return;
	lastAppliedWallpaperMode = wallpaperMode;
	setWallpaperMode(wallpaperMode);
});
$effect(() => {
	if (texturePreset === lastAppliedTexturePreset) return;
	lastAppliedTexturePreset = texturePreset;
	setTexturePreset(texturePreset);
});
// 壁纸细项：四项各自独立落盘，未变化的项不写，避免把站点默认固化成访客值
$effect(() => {
	if (wallpaperTitle === lastAppliedWallpaper.title) return;
	lastAppliedWallpaper.title = wallpaperTitle;
	setWallpaperSetting("title", wallpaperTitle);
});
$effect(() => {
	if (wallpaperCarousel === lastAppliedWallpaper.carousel) return;
	lastAppliedWallpaper.carousel = wallpaperCarousel;
	setWallpaperSetting("carousel", wallpaperCarousel);
});
$effect(() => {
	if (wallpaperWaves === lastAppliedWallpaper.waves) return;
	lastAppliedWallpaper.waves = wallpaperWaves;
	setWallpaperSetting("waves", wallpaperWaves);
});
$effect(() => {
	if (wallpaperFade === lastAppliedWallpaper.fade) return;
	lastAppliedWallpaper.fade = wallpaperFade;
	setWallpaperSetting("fade", wallpaperFade);
});
// 整页壁纸：布局与三项透明设置
$effect(() => {
	if (wallpaperLayout === lastAppliedLayout) return;
	lastAppliedLayout = wallpaperLayout;
	setWallpaperLayout(wallpaperLayout);
});
$effect(() => {
	if (wallpaperOpacity === lastAppliedAppearance.opacity) return;
	lastAppliedAppearance.opacity = wallpaperOpacity;
	setWallpaperAppearance("opacity", wallpaperOpacity);
});
$effect(() => {
	if (wallpaperBlur === lastAppliedAppearance.blur) return;
	lastAppliedAppearance.blur = wallpaperBlur;
	setWallpaperAppearance("blur", wallpaperBlur);
});
$effect(() => {
	if (wallpaperCard === lastAppliedAppearance.card) return;
	lastAppliedAppearance.card = wallpaperCard;
	setWallpaperAppearance("card", wallpaperCard);
});
// 皮肤：只写 data-site-theme，CSS 负责外观，组件不重挂载
$effect(() => {
	if (siteTheme === lastAppliedSiteTheme) return;
	lastAppliedSiteTheme = siteTheme;
	setSiteTheme(siteTheme);
});
$effect(() => {
	setTextureOpacity(textureOpacity);
});
$effect(() => {
	if (postListMode === lastAppliedMode) return;
	lastAppliedMode = postListMode;
	storeMode(postListMode);
	// 全局广播：番剧页等其它消费方（.anime-list）跟随切换并各自 FLIP
	window.dispatchEvent(
		new CustomEvent(LAYOUT_MODE_CHANGE_EVENT, {
			detail: { layout: postListMode },
		}),
	);
	// 首页才有 #post-list；其它页面仅存储偏好 + 事件同步，下次进首页生效
	const container = document.getElementById("post-list");
	if (container) flipToMode(container, postListMode);
});

function styleKey(s: McStyle): I18nKey {
	switch (s) {
		case "tonalSpot":
			return I18nKey.styleTonalSpot;
		case "vibrant":
			return I18nKey.styleVibrant;
		case "content":
			return I18nKey.styleContent;
		case "expressive":
			return I18nKey.styleExpressive;
		case "rainbow":
			return I18nKey.styleRainbow;
		case "fruitSalad":
			return I18nKey.styleFruitSalad;
		case "monochrome":
			return I18nKey.styleMonochrome;
		case "neutral":
			return I18nKey.styleNeutral;
		case "fidelity":
			return I18nKey.styleFidelity;
	}
}

/** 某个风格在当前色相/明暗/规范下的 primary/secondary/tertiary */
function styleColors(s: McStyle, h: number, d: boolean, sp: McSpec) {
	if (!schemeEngine) return null;
	const scheme = schemeEngine.resolveScheme(h, d, s, sp);
	return {
		primary: scheme.primary ?? "#888",
		secondary: scheme.secondary ?? "#888",
		tertiary: scheme.tertiary ?? "#888",
	};
}

/** 当前主色（标题右侧预览圆点） */
const currentColor = $derived(
	(panelOpened ? styleColors(style, hue, dark, spec)?.primary : null) ??
		"transparent",
);

/** 9 个风格的色卡预览（3×3 网格） */
const stylePreviews = $derived(
	MC_STYLES.map((s) => ({
		style: s,
		label: i18n(styleKey(s)),
		colors: panelOpened ? styleColors(s, hue, dark, spec) : null,
	})),
);
</script>

<!-- 每个分组标题：左侧小竖条 + 标题 + 本组 ↺（只回滚这一组） -->
{#snippet sectionHead(title: string, dirty: boolean, onreset: () => void)}
    <div class="m3-section-head">
        <AccentBar size="small" />
        <span class="m3-section-head__title">{title}</span>
        <button
            type="button"
            aria-label={i18n(I18nKey.resetToDefault)}
            title={i18n(I18nKey.resetToDefault)}
            class="m3-section-reset"
            class:hidden={!dirty}
            onclick={onreset}
        >
            <Icon icon="fa7-solid:arrow-rotate-left" class="text-[0.75rem]" />
        </button>
    </div>
{/snippet}

<!-- 主题配色：色相 + 风格九宫格 + Color Spec（两套面板共用） -->
{#snippet themeColorSection()}
    <Slider bind:value={hue} min={0} max={360} step={5} label={i18n(I18nKey.themeColor)} />
    {#if displayConfig.colorStyle}
        <div class="flex flex-col gap-2 pt-1">
            <span class="display-settings__section-label">{i18n(I18nKey.colorStyle)}</span>
            <div class="grid grid-cols-3 gap-2" role="radiogroup" aria-label={i18n(I18nKey.colorStyle)}>
                {#each stylePreviews as p (p.style)}
                    <button
                        type="button"
                        role="radio"
                        aria-checked={style === p.style}
                        title={p.label}
                        aria-label={p.label}
                        class="m3-style-cell"
                        class:selected={style === p.style}
                        onclick={() => (style = p.style)}
                    >
                        <span class="m3-style-cell__dots">
                            <span class="m3-style-cell__dot" style={p.colors && `background: ${p.colors.primary}`}></span>
                            <span class="m3-style-cell__dot" style={p.colors && `background: ${p.colors.secondary}`}></span>
                            <span class="m3-style-cell__dot" style={p.colors && `background: ${p.colors.tertiary}`}></span>
                        </span>
                        <span class="m3-style-cell__name">{p.label}</span>
                    </button>
                {/each}
            </div>
        </div>
    {/if}
    {#if displayConfig.colorSpec}
        <div class="flex flex-col gap-1.5 pt-1">
            <span class="display-settings__section-label">{i18n(I18nKey.colorSpec)}</span>
            <SegmentedButton
                options={MC_SPECS.map((s) => ({
                    value: s,
                    label: s === "2021" ? i18n(I18nKey.spec2021) : i18n(I18nKey.spec2025),
                }))}
                bind:value={spec}
                label={i18n(I18nKey.colorSpec)}
            />
        </div>
    {/if}
{/snippet}

<!-- 背景纹理九宫格（两套面板共用） -->
{#snippet textureSection()}
    <div class="grid grid-cols-3 gap-2" role="radiogroup" aria-label={i18n(I18nKey.texturePreset)}>
        {#each textureOptions as opt (opt.value)}
            <button
                type="button"
                role="radio"
                aria-checked={texturePreset === opt.value}
                title={i18n(opt.labelKey)}
                aria-label={i18n(opt.labelKey)}
                class="m3-style-cell"
                class:selected={texturePreset === opt.value}
                onclick={() => (texturePreset = opt.value)}
            >
                <Icon icon={opt.icon} class="text-lg" />
                <span class="m3-style-cell__name">{i18n(opt.labelKey)}</span>
            </button>
        {/each}
    </div>
{/snippet}

<!-- 壁纸细项开关（自制皮肤专用） -->
{#snippet wallpaperSwitchRow(id: "title" | "carousel" | "waves" | "fade", icon: string, labelKey: I18nKey)}
    <div class="m3-setting-row">
        <Icon icon={icon} class="text-lg text-[var(--primary)]" />
        <span class="m3-setting-row__label">{i18n(labelKey)}</span>
        {#if id === "title"}
            <Switch bind:checked={wallpaperTitle} label={i18n(labelKey)} icons />
        {:else if id === "carousel"}
            <Switch bind:checked={wallpaperCarousel} label={i18n(labelKey)} icons />
        {:else if id === "waves"}
            <Switch bind:checked={wallpaperWaves} label={i18n(labelKey)} icons />
        {:else}
            <Switch bind:checked={wallpaperFade} label={i18n(labelKey)} icons />
        {/if}
    </div>
{/snippet}

<div id="display-setting" class="float-panel float-panel-closed absolute transition-all w-80 max-h-[calc(100dvh-5rem)] overflow-y-auto overscroll-contain m3-scroll-contain {className}">

{#if usesCustomPanel}
    <!-- ================= 自制皮肤：分段面板 ================= -->
    {#if tabs.length > 1}
        <div class="display-settings__tabs-wrap">
            <div class="display-settings__tabs" role="tablist" aria-label={i18n(I18nKey.displaySettings)}>
                {#each tabs as tab (tab.id)}
                    <button
                        type="button"
                        role="tab"
                        aria-selected={activeTab === tab.id}
                        class="display-settings__tab"
                        class:selected={activeTab === tab.id}
                        onclick={() => (activeTab = tab.id)}
                    >
                        <Icon icon={tab.icon} class="text-base" />
                        {i18n(tab.labelKey)}
                    </button>
                {/each}
            </div>
        </div>
    {/if}

    {#if activeTab === "theme" && displayConfig.siteTheme}
        <PanelStack>
            <div class="p-3 flex flex-col gap-3" role="tabpanel" aria-label={i18n(I18nKey.themeTab)}>
                {@render sectionHead(i18n(I18nKey.themeTab), siteThemeDirty, resetSiteTheme2)}
                <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label={i18n(I18nKey.themeTab)}>
                    {#each siteThemeCards as card (card.value)}
                        <button
                            type="button"
                            role="radio"
                            aria-checked={siteTheme === card.value}
                            title={card.desc || card.label}
                            class="m3-theme-card"
                            class:selected={siteTheme === card.value}
                            onclick={() => (siteTheme = card.value)}
                        >
                            <Icon icon={card.icon} class="text-xl" />
                            <span class="m3-theme-card__name">{card.label}</span>
                            {#if card.desc}
                                <span class="m3-theme-card__desc">{card.desc}</span>
                            {/if}
                        </button>
                    {/each}
                </div>
            </div>
        </PanelStack>
    {:else if activeTab === "wallpaper"}
        <PanelStack>
            <!-- 页面背景：横幅 / 全屏壁纸 / 覆盖透明 / 纯色 + 全屏布局 -->
            {#if displayConfig.wallpaperMode}
                <div class="p-4 flex flex-col gap-3">
                    {@render sectionHead(i18n(I18nKey.wallpaperMode), wallpaperModeDirty, resetWallpaperMode2)}
                    <div class="grid grid-cols-2 gap-2" role="radiogroup" aria-label={i18n(I18nKey.wallpaperMode)}>
                        {#each wallpaperModeOptions as opt (opt.value)}
                            <button
                                type="button"
                                role="radio"
                                aria-checked={wallpaperMode === opt.value}
                                title={i18n(opt.labelKey)}
                                class="m3-wallpaper-card"
                                class:selected={wallpaperMode === opt.value}
                                onclick={() => (wallpaperMode = opt.value)}
                            >
                                <Icon icon={opt.icon} class="text-xl" />
                                <span class="m3-wallpaper-card__name">{i18n(opt.labelKey)}</span>
                            </button>
                        {/each}
                    </div>

                    {#if wallpaperMode === "fullscreen"}
                        <div class="flex flex-col gap-1.5 pt-1">
                            <div class="flex items-center justify-between">
                                <span class="display-settings__section-label">{i18n(I18nKey.fullscreenLayout)}</span>
                                <button
                                    type="button"
                                    aria-label={i18n(I18nKey.resetToDefault)}
                                    title={i18n(I18nKey.resetToDefault)}
                                    class="m3-section-reset m3-section-reset--inline"
                                    class:hidden={!fullscreenLayoutDirty}
                                    onclick={resetFullscreenLayout}
                                >
                                    <Icon icon="fa7-solid:arrow-rotate-left" class="text-[0.75rem]" />
                                </button>
                            </div>
                            <SegmentedButton
                                options={[
                                    { value: "classic", label: i18n(I18nKey.layoutClassic) },
                                    { value: "hero", label: i18n(I18nKey.layoutHero) },
                                ]}
                                bind:value={wallpaperLayout}
                                label={i18n(I18nKey.fullscreenLayout)}
                            />
                        </div>
                    {/if}
                </div>
            {/if}

            <!-- 透明设置：整页壁纸才有意义。数值带单位，与参考站读数一致 -->
            {#if wallpaperMode === "fullscreen" || wallpaperMode === "overlay"}
                <div class="p-4 flex flex-col gap-3">
                    {@render sectionHead(i18n(I18nKey.transparentSettings), appearanceDirty, resetAppearance)}

                    {#if wallpaperMode === "overlay"}
                        <div class="flex flex-col gap-1">
                            <div class="m3-slider-head">
                                <span class="display-settings__section-label">{i18n(I18nKey.wallpaperOpacity)}</span>
                                <span class="m3-slider-value">{wallpaperOpacity}%</span>
                            </div>
                            <Slider bind:value={wallpaperOpacity} min={0} max={100} step={5} label={i18n(I18nKey.wallpaperOpacity)} />
                        </div>
                    {/if}

                    <div class="flex flex-col gap-1">
                        <div class="m3-slider-head">
                            <span class="display-settings__section-label">{i18n(I18nKey.backgroundBlur)}</span>
                            <span class="m3-slider-value">{wallpaperBlur.toFixed(1)}px</span>
                        </div>
                        <Slider bind:value={wallpaperBlur} min={0} max={24} step={1} label={i18n(I18nKey.backgroundBlur)} />
                    </div>

                    <div class="flex flex-col gap-1">
                        <div class="m3-slider-head">
                            <span class="display-settings__section-label">{i18n(I18nKey.cardOpacity)}</span>
                            <span class="m3-slider-value">{wallpaperCard}%</span>
                        </div>
                        <Slider bind:value={wallpaperCard} min={30} max={100} step={5} label={i18n(I18nKey.cardOpacity)} />
                    </div>
                </div>
            {/if}

            <!-- 壁纸设置：首页壁纸标题在横幅与全屏下都给（Hero 靠它显示站点名），
                 轮播 / 水波纹 / 渐变过渡只属于横幅，整页壁纸下不出现。 -->
            {#if hasWallpaperToggles && (wallpaperMode === "banner" || wallpaperMode === "fullscreen")}
                <div class="p-4 flex flex-col gap-2">
                    {@render sectionHead(i18n(I18nKey.wallpaperSettings), wallpaperExtrasDirty, resetWallpaperExtras)}
                    {#if wallpaperToggles.title}
                        {@render wallpaperSwitchRow("title", "material-symbols:title", I18nKey.wallpaperTitle)}
                    {/if}
                    {#if wallpaperMode === "banner" && wallpaperToggles.carousel}
                        {@render wallpaperSwitchRow("carousel", "material-symbols:slideshow", I18nKey.wallpaperCarousel)}
                    {/if}
                    {#if wallpaperMode === "banner" && wallpaperToggles.waves}
                        {@render wallpaperSwitchRow("waves", "material-symbols:water", I18nKey.wallpaperWaves)}
                    {/if}
                    {#if wallpaperMode === "banner" && wallpaperToggles.fade}
                        {@render wallpaperSwitchRow("fade", "material-symbols:gradient", I18nKey.wallpaperFade)}
                    {/if}
                </div>
            {/if}

        </PanelStack>
    {:else if activeTab === "effects"}
        <PanelStack>
            {#if displayConfig.reduceMotion || displayConfig.sakura}
                <div class="p-4 flex flex-col gap-2">
                    {@render sectionHead(i18n(I18nKey.effectsTab), effectsDirty, resetEffects)}
                    {#if displayConfig.reduceMotion}
                        <div class="m3-setting-row">
                            <Icon icon="material-symbols:motion-photos-off" class="text-lg text-[var(--primary)]" />
                            <span class="m3-setting-row__label">{i18n(I18nKey.reduceMotion)}</span>
                            <Switch bind:checked={motionReduced} label={i18n(I18nKey.reduceMotion)} icons />
                        </div>
                    {/if}
                    {#if displayConfig.sakura}
                        <div class="m3-setting-row">
                            <Icon icon="material-symbols:local-florist-outline-rounded" class="text-lg text-[var(--primary)]" />
                            <span class="m3-setting-row__label">{i18n(I18nKey.sakuraEffect)}</span>
                            <Switch bind:checked={sakuraEnabled} label={i18n(I18nKey.sakuraEffect)} icons />
                        </div>
                    {/if}
                </div>
            {/if}
        </PanelStack>
    {:else}
        <PanelStack>
            <div class="p-4 flex flex-col gap-3" role="tabpanel" aria-label={i18n(I18nKey.appearanceTab)}>
                <div class="flex flex-row items-center justify-between gap-2">
                    {@render sectionHead(i18n(I18nKey.themeColor), themeColorDirty, resetThemeColor)}
                    <div class="flex flex-row gap-2 items-center">
                        <div title={i18n(I18nKey.themeColor)}
                             class="h-10 min-w-20 px-1 rounded-(--shape-corner-m) flex items-center justify-center
                                    bg-(--surface-container) text-base font-bold text-(--on-surface)">
                            {hue}
                        </div>
                        <div class="h-10 w-10 rounded-full" title={i18n(I18nKey.themeColor)}
                             style={`background: ${currentColor}; box-shadow: inset 0 0 0 1px var(--outline-variant)`}></div>
                    </div>
                </div>
                {@render themeColorSection()}
            </div>

            {#if displayConfig.layoutMode}
                <div class="p-4 flex flex-col gap-3">
                    {@render sectionHead(i18n(I18nKey.layoutMode), layoutDirty, resetLayout)}
                    <SegmentedButton
                        options={[
                            { value: "list", label: i18n(I18nKey.layoutList) },
                            { value: "grid", label: i18n(I18nKey.layoutGrid) },
                        ]}
                        bind:value={postListMode}
                        label={i18n(I18nKey.layoutMode)}
                    />
                </div>
            {/if}

            {#if displayConfig.texture}
                <div class="p-4 flex flex-col gap-2">
                    {@render sectionHead(i18n(I18nKey.texturePreset), textureDirty, resetTexture)}
                    {@render textureSection()}
                </div>
            {/if}

        </PanelStack>
    {/if}
{:else}
    <!-- ================= 默认皮肤：外观 / 主题 两页 =================
         外观页就是主题原貌的单页面板，一个像素都不动；
         主题页只放皮肤切换，让访客能一眼看出「可以换一套外观」。 -->
    {#if displayConfig.siteTheme}
        <div class="display-settings__tabs-wrap">
            <div class="display-settings__tabs" role="tablist" aria-label={i18n(I18nKey.displaySettings)}>
                <button
                    type="button"
                    role="tab"
                    aria-selected={legacyTab === "appearance"}
                    class="display-settings__tab"
                    class:selected={legacyTab === "appearance"}
                    onclick={() => (legacyTab = "appearance")}
                >
                    <Icon icon="material-symbols:palette-outline" class="text-base" />
                    {i18n(I18nKey.appearanceTab)}
                </button>
                <button
                    type="button"
                    role="tab"
                    aria-selected={legacyTab === "theme"}
                    class="display-settings__tab"
                    class:selected={legacyTab === "theme"}
                    onclick={() => (legacyTab = "theme")}
                >
                    <Icon icon="material-symbols:layers-outline" class="text-base" />
                    {i18n(I18nKey.themeTab)}
                </button>
            </div>
        </div>
    {/if}

    {#if legacyTab === "theme" && displayConfig.siteTheme}
        <PanelStack>
            <div class="p-4 flex flex-col gap-1.5" role="tabpanel" aria-label={i18n(I18nKey.themeTab)}>
                <span class="display-settings__section-label">{i18n(I18nKey.themeTab)}</span>
                <SegmentedButton
                    options={siteThemeCards.map((card) => ({ value: card.value, label: card.label }))}
                    bind:value={siteTheme}
                    label={i18n(I18nKey.themeTab)}
                />
            </div>
        </PanelStack>
    {:else}
    <PanelStack>
        <div class="p-4 flex flex-col gap-3">
            <div class="flex flex-row gap-2 items-center justify-between">
                <div class="flex gap-2 font-bold text-lg text-[var(--on-surface)] transition relative ml-3">
                    <AccentBar size="small" class="absolute -left-3 top-[0.33rem]" />
                    {i18n(I18nKey.themeColor)}
                    <button aria-label={i18n(I18nKey.resetToDefault)} class="float-control w-7 h-7 rounded-md active:scale-90 will-change-transform flex items-center justify-center"
                            class:opacity-0={!isDirty} class:pointer-events-none={!isDirty} onclick={confirmReset}>
                        <Icon icon="fa7-solid:arrow-rotate-left" class="text-[0.875rem]"></Icon>
                    </button>
                </div>
                <div class="flex gap-1 items-center">
                    <div title={i18n(I18nKey.themeColor)}
                         class="h-7 min-w-16 px-1 rounded-(--shape-corner-m) flex items-center justify-center
                                bg-(--surface-container) text-sm font-bold text-(--on-surface)">
                        {hue}
                    </div>
                    <div class="h-7 w-7 rounded-full" title={i18n(I18nKey.themeColor)}
                         style={`background: ${currentColor}; box-shadow: inset 0 0 0 1px var(--outline-variant)`}></div>
                </div>
            </div>
            <Slider bind:value={hue} min={0} max={360} step={5} label={i18n(I18nKey.themeColor)} />
            {#if displayConfig.colorStyle}
                <div class="flex flex-col gap-2 pt-1">
                    <span class="text-sm font-bold text-[var(--on-surface-variant)] ml-1">{i18n(I18nKey.colorStyle)}</span>
                    <div class="grid grid-cols-3 gap-2" role="radiogroup" aria-label={i18n(I18nKey.colorStyle)}>
                        {#each stylePreviews as p (p.style)}
                            <button
                                type="button"
                                role="radio"
                                aria-checked={style === p.style}
                                title={p.label}
                                aria-label={p.label}
                                class="m3-style-cell"
                                class:selected={style === p.style}
                                onclick={() => (style = p.style)}
                            >
                                <span class="m3-style-cell__dots">
                                    <span class="m3-style-cell__dot" style={p.colors && `background: ${p.colors.primary}`}></span>
                                    <span class="m3-style-cell__dot" style={p.colors && `background: ${p.colors.secondary}`}></span>
                                    <span class="m3-style-cell__dot" style={p.colors && `background: ${p.colors.tertiary}`}></span>
                                </span>
                                <span class="m3-style-cell__name">{p.label}</span>
                            </button>
                        {/each}
                    </div>
                </div>
            {/if}
            {#if displayConfig.colorSpec}
                <div class="flex flex-col gap-1.5 pt-1">
                    <span class="display-settings__section-label">{i18n(I18nKey.colorSpec)}</span>
                    <SegmentedButton
                        options={MC_SPECS.map((s) => ({
                            value: s,
                            label: s === "2021" ? i18n(I18nKey.spec2021) : i18n(I18nKey.spec2025),
                        }))}
                        bind:value={spec}
                        label={i18n(I18nKey.colorSpec)}
                    />
                </div>
            {/if}
        </div>

        {#if displayConfig.wallpaperMode || displayConfig.layoutMode || displayConfig.texture}
            <div class="p-4 flex flex-col gap-3">
                {#if displayConfig.wallpaperMode}
                    <div class="flex flex-col gap-1.5">
                        <span class="display-settings__section-label">{i18n(I18nKey.wallpaperMode)}</span>
                        <SegmentedButton
                            options={legacyWallpaperOptions}
                            bind:value={
                                () => (wallpaperMode === "none" ? "none" : "banner"),
                                (value) => { wallpaperMode = value === "none" ? "none" : "banner"; }
                            }
                            label={i18n(I18nKey.wallpaperMode)}
                        />
                    </div>
                {/if}
                {#if displayConfig.layoutMode}
                    <div class="flex flex-col gap-1.5">
                        <span class="display-settings__section-label">{i18n(I18nKey.layoutMode)}</span>
                        <SegmentedButton
                            options={[
                                { value: "list", label: i18n(I18nKey.layoutList) },
                                { value: "grid", label: i18n(I18nKey.layoutGrid) },
                            ]}
                            bind:value={postListMode}
                            label={i18n(I18nKey.layoutMode)}
                        />
                    </div>
                {/if}
                {#if displayConfig.texture}
                    <div class="flex flex-col gap-2 pt-1">
                        <span class="display-settings__section-label">{i18n(I18nKey.texturePreset)}</span>
                        {@render textureSection()}
                    </div>
                {/if}
            </div>
        {/if}

        {#if displayConfig.reduceMotion || displayConfig.sakura}
            <div class="p-4 flex flex-col gap-3">
                {#if displayConfig.reduceMotion}
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <Icon icon="material-symbols:motion-photos-off" class="text-lg text-[var(--primary)]" />
                            <span class="text-sm font-bold text-[var(--on-surface)]">{i18n(I18nKey.reduceMotion)}</span>
                        </div>
                        <Switch bind:checked={motionReduced} label={i18n(I18nKey.reduceMotion)} icons />
                    </div>
                {/if}
                {#if displayConfig.sakura}
                    <div class="flex items-center justify-between">
                        <div class="flex items-center gap-2">
                            <Icon icon="material-symbols:local-florist-outline-rounded" class="text-lg text-[var(--primary)]" />
                            <span class="text-sm font-bold text-[var(--on-surface)]">{i18n(I18nKey.sakuraEffect)}</span>
                        </div>
                        <Switch bind:checked={sakuraEnabled} label={i18n(I18nKey.sakuraEffect)} icons />
                    </div>
                {/if}
            </div>
        {/if}

    </PanelStack>
    {/if}
{/if}
</div>


<style lang="stylus">
    /* 分组标题行：竖条 + 标题 + 本组重置，整行与内容左对齐 */
    .m3-section-head
        display: flex
        align-items: center
        gap: var(--m3e-space-2)
        min-height: 1.75rem
        margin-bottom: var(--m3e-space-1)

    .m3-section-head__title
        font: var(--m3e-type-title-small)
        font-weight: 700
        color: var(--on-surface)

    /* 单组重置：1px 描边小方块，只有本组有偏离时才出现 */
    .m3-section-reset
        display: inline-flex
        align-items: center
        justify-content: center
        width: 1.375rem
        height: 1.375rem
        padding: 0
        border: 1px solid var(--outline-variant)
        border-radius: var(--shape-corner-s)
        background: transparent
        color: var(--on-surface-variant)
        cursor: pointer
        transition: background-color var(--m3e-duration-short) var(--m3e-easing-standard), color var(--m3e-duration-short) var(--m3e-easing-standard), border-color var(--m3e-duration-short) var(--m3e-easing-standard)
        &:hover
            color: var(--on-surface)
            border-color: var(--outline)
            background: unquote("color-mix(in oklab, var(--on-surface) 8%, transparent)")
        &:active
            transform: scale(0.92)
        &.hidden
            visibility: hidden
            pointer-events: none
        &--inline
            margin-left: 0

    /* 开关行：图标 + 文案 + 右侧开关，整行一个浅底卡片 */
    .m3-setting-row
        display: flex
        align-items: center
        gap: var(--m3e-space-2)
        padding: var(--m3e-space-2) var(--m3e-space-3)
        border-radius: var(--shape-corner-m)
        background: var(--surface-container)

    .m3-setting-row__label
        flex: 1
        min-width: 0
        font: var(--m3e-type-label-large)
        font-weight: 600
        color: var(--on-surface)

    /* 滑条上方一行：标签 + 当前数值 */
    .m3-slider-head
        display: flex
        align-items: center
        justify-content: space-between

    .m3-slider-value
        min-width: 2.5rem
        padding: 0 var(--m3e-space-1)
        border-radius: var(--shape-corner-xs)
        background: var(--surface-container)
        font: var(--m3e-type-label-large)
        font-variant-numeric: tabular-nums
        font-weight: 700
        color: var(--on-surface)
        text-align: center

    .display-settings__section-label
        font: var(--m3e-type-label-large)
        font-weight: 700
        color: var(--on-surface-variant)
        margin-left: var(--m3e-space-1)

    .m3-style-cell
        display: flex
        flex-direction: column
        align-items: center
        justify-content: center
        gap: var(--m3e-space-1)
        padding: var(--m3e-space-2) var(--m3e-space-1)
        border: none
        border-radius: var(--shape-corner-m)
        background: transparent
        color: var(--on-surface-variant)
        font: var(--m3e-type-label-small)
        cursor: pointer
        user-select: none
        --m3e-state-color: var(--on-surface)
        transition: background-color var(--m3e-duration-short) var(--m3e-easing-standard), color var(--m3e-duration-short) var(--m3e-easing-standard)
        &:hover
            background: unquote("color-mix(in oklab, var(--on-surface) 8%, transparent)")
        &.selected
            background: var(--secondary-container)
            color: var(--on-secondary-container)
            font-weight: 600
            color: var(--on-secondary-container)

        &__dots
            display: flex
            gap: 0.25rem

        &__dot
            width: 0.625rem
            height: 0.625rem
            border-radius: var(--shape-corner-full)
            box-shadow: unquote("inset 0 0 0 1px color-mix(in oklab, var(--on-surface) 20%, transparent)")

        &__name
            max-width: 100%
            overflow: hidden
            text-overflow: ellipsis
            white-space: nowrap

    :global(#display-setting.m3-scroll-contain)
        scrollbar-width: thin
        scrollbar-color: var(--scrollbar-bg) transparent
        -webkit-overflow-scrolling: touch
        &::-webkit-scrollbar
            width: 0.375rem
        &::-webkit-scrollbar-track
            background: transparent
        &::-webkit-scrollbar-thumb
            background: var(--scrollbar-bg)
            border-radius: var(--shape-corner-full)
            &:hover
                background: var(--scrollbar-bg-hover)
            &:active
                background: var(--scrollbar-bg-active)

    /* 顶部标签页：与 PanelStack 同宽同圆角，选中格用 secondary-container 实心块 */
    .display-settings__tabs-wrap
        padding: var(--m3e-space-2) var(--m3e-space-2) 0

    .display-settings__tabs
        display: flex
        gap: 0.25rem
        padding: 0.25rem
        border-radius: var(--shape-corner-l)
        background: var(--surface-container)

    .display-settings__tab
        flex: 1
        display: flex
        flex-direction: column
        align-items: center
        justify-content: center
        gap: 0.125rem
        padding: var(--m3e-space-2) 0.125rem
        border: none
        border-radius: var(--shape-corner-m)
        background: transparent
        color: var(--on-surface-variant)
        font: var(--m3e-type-label-small)
        font-weight: 600
        cursor: pointer
        user-select: none
        transition: background-color var(--m3e-duration-short) var(--m3e-easing-standard), color var(--m3e-duration-short) var(--m3e-easing-standard)
        &:hover
            background: unquote("color-mix(in oklab, var(--on-surface) 8%, transparent)")
        &.selected
            background: var(--secondary-container)
            color: var(--on-secondary-container)
            font-weight: 700

    /* 页面背景卡片：图标 + 名称的胶囊卡，选中态靠描边而非底色，灰阶皮肤里也能区分 */
    .m3-wallpaper-card
        display: flex
        flex-direction: column
        align-items: center
        justify-content: center
        gap: var(--m3e-space-1)
        padding: var(--m3e-space-3) var(--m3e-space-1)
        border: none
        border-radius: var(--shape-corner-m)
        background: var(--surface-container)
        color: var(--on-surface-variant)
        cursor: pointer
        user-select: none
        transition: background-color var(--m3e-duration-short) var(--m3e-easing-standard), color var(--m3e-duration-short) var(--m3e-easing-standard)
        &:hover
            color: var(--on-surface)
        &.selected
            background: var(--secondary-container)
            color: var(--on-secondary-container)
            box-shadow: unquote("inset 0 0 0 1.5px var(--on-surface)")
        &__name
            font: var(--m3e-type-label-large)
            font-weight: 700

    /* 主题卡：图标 + 名称 + 一句布局说明，选中态与九宫格色卡保持一致 */
    .m3-theme-card
        display: flex
        flex-direction: column
        align-items: center
        justify-content: center
        gap: 0.125rem
        padding: var(--m3e-space-3) var(--m3e-space-1)
        border: none
        border-radius: var(--shape-corner-m)
        background: transparent
        color: var(--on-surface-variant)
        cursor: pointer
        user-select: none
        transition: background-color var(--m3e-duration-short) var(--m3e-easing-standard), color var(--m3e-duration-short) var(--m3e-easing-standard)
        &:hover
            background: unquote("color-mix(in oklab, var(--on-surface) 8%, transparent)")
        &.selected
            background: var(--secondary-container)
            color: var(--on-secondary-container)
            /* 灰阶皮肤里 secondary-container 与分段底色同为一级灰，只靠底色分不出选中，
               所以再压一条 1.5px 内描边，任何配色下都成立 */
            box-shadow: unquote("inset 0 0 0 1.5px var(--on-surface)")
        &__name
            font: var(--m3e-type-title-small)
            font-weight: 700
            color: var(--on-surface)
        &.selected &__name
            color: var(--on-secondary-container)
        &__desc
            font: var(--m3e-type-label-small)
            text-align: center
            opacity: 0.85
</style>