<script lang="ts">
/**
 * 樱花特效层：访客在显示设置里主动打开时才挂载。
 *
 * 设计约束（与项目「零额外负担」规则一致）：
 * 1. 默认关闭 —— 关闭时渲染 `null`，页面里没有节点、没有动画帧。
 * 2. 打开后只增加 18 个 span，用 CSS 关键帧下落，不跑 requestAnimationFrame。
 * 3. 系统 `prefers-reduced-motion: reduce` 或站点内「减少动效」开启时自动收起，
 *    访客的开关状态仍保留，关掉减少动效后会自己回来。
 * 4. 花瓣是视觉元素，颜色取主色与樱粉的混合：默认皮肤偏粉，黑白门户皮肤自动偏灰。
 */
import { getStoredSakura, SAKURA_CHANGE_EVENT } from "@utils/sakura";
import { onMount } from "svelte";

const PETAL_COUNT = 24;

let enabled = $state(false);

// 确定性伪随机：同一序号每次生成同样的参数，避免重渲染时花瓣瞬移
function noise(seed: number): number {
	const value = Math.sin(seed * 12.9898) * 43758.5453;
	return ((value % 1) + 1) % 1;
}

const petals = Array.from({ length: PETAL_COUNT }, (_, i) => ({
	left: noise(i + 1) * 100,
	size: 10 + noise(i + 11) * 14,
	duration: 10 + noise(i + 21) * 9,
	delay: -noise(i + 31) * 18,
	drift: (noise(i + 41) - 0.5) * 180,
	spin: 180 + noise(i + 51) * 360,
}));

function motionReduced(): boolean {
	if (typeof window === "undefined") return false;
	return (
		window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
		document.documentElement.classList.contains("motion-reduced")
	);
}

onMount(() => {
	const sync = () => {
		enabled = getStoredSakura() && !motionReduced();
	};

	sync();
	window.addEventListener(SAKURA_CHANGE_EVENT, sync);
	const media = window.matchMedia("(prefers-reduced-motion: reduce)");
	media.addEventListener("change", sync);
	// 站点内的「减少动效」只切换 <html class="motion-reduced">，用观察器跟上
	const observer = new MutationObserver(sync);
	observer.observe(document.documentElement, {
		attributes: true,
		attributeFilter: ["class"],
	});

	return () => {
		window.removeEventListener(SAKURA_CHANGE_EVENT, sync);
		media.removeEventListener("change", sync);
		observer.disconnect();
	};
});
</script>

{#if enabled}
	<div class="sakura-layer" aria-hidden="true">
		{#each petals as petal, i (i)}
			<span
				class="sakura-petal"
				style={`--petal-left: ${petal.left}%; --petal-size: ${petal.size}px; --petal-duration: ${petal.duration}s; --petal-delay: ${petal.delay}s; --petal-drift: ${petal.drift}px; --petal-spin: ${petal.spin}deg`}
			></span>
		{/each}
	</div>
{/if}

<style lang="stylus">
.sakura-layer
	position: fixed
	top: 0
	left: 0
	width: 100vw
	height: 100vh
	overflow: hidden
	pointer-events: none
	/* 必须高于 #main-layout（z-30，整页内容层），否则花瓣会被正文整片盖住；
	   低于顶栏 z-50 与悬浮控件 z-45，避免飘进交互区 */
	z-index: 40

.sakura-petal
	position: absolute
	top: -10vh
	left: var(--petal-left)
	width: var(--petal-size)
	height: calc(var(--petal-size) * 0.82)
	/* 樱花本体色属内容型颜色例外：主色与樱粉混合，保证各皮肤下都像花瓣 */
	background: unquote("color-mix(in oklab, var(--primary) 26%, #ffa2c0)")
	opacity: 0.62
	border-radius: 62% 8% 62% 8%
	will-change: transform
	animation: petal-fall var(--petal-duration) linear var(--petal-delay) infinite

@keyframes petal-fall
	0%
		transform: translate3d(0, -12vh, 0) rotate(0deg)
		opacity: 0
	12%
		opacity: 0.62
	88%
		opacity: 0.62
	100%
		transform: translate3d(var(--petal-drift), 112vh, 0) rotate(var(--petal-spin))
		opacity: 0
</style>