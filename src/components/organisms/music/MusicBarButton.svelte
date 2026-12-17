<script lang="ts">
/**
 * 顶栏音乐播放按钮：只负责「播放 / 暂停」这一个动作。
 *
 * 与侧栏播放器共用 music-runtime 的全局单例，所以两处状态天然同步：
 * 侧栏里点了暂停，这颗按钮也跟着变；反之亦然。
 * 默认 display:none —— 只有 Mark 门户皮肤把它放进顶栏，其他皮肤零占位。
 */
import IconButton from "@components/atoms/action/IconButton.svelte";
import Tooltip from "@components/atoms/overlay/Tooltip.svelte";
import { onMount } from "svelte";
import type { ResolvedMusicOptions } from "@/config/musicConfig";
import type { MusicRuntime, MusicSnapshot } from "@/types/musicConfig";

interface Props {
	options: ResolvedMusicOptions;
	labels: {
		play: string;
		pause: string;
	};
}

let { options, labels }: Props = $props();

let runtime = $state<MusicRuntime | null>(null);
let snapshot = $state<MusicSnapshot | null>(null);

onMount(() => {
	let active = true;
	let unsubscribe = () => {};
	void import("@utils/music").then(({ getMusicRuntime }) => {
		if (!active) return;
		runtime = getMusicRuntime(options);
		unsubscribe = runtime.subscribe((next) => {
			snapshot = next;
		});
	});
	return () => {
		active = false;
		unsubscribe();
	};
});

const playing = $derived(snapshot?.status === "playing");
const controlLabel = $derived(playing ? labels.pause : labels.play);
</script>

<span class="music-bar-button" data-music-bar-button>
	<Tooltip label={controlLabel} placement="bottom">
		<IconButton
			icon="material-symbols:play-arrow-rounded"
			checkedIcon="material-symbols:pause-rounded"
			label={controlLabel}
			size="small"
			toggle
			checked={playing}
			onclick={() => void runtime?.toggle()}
		/>
	</Tooltip>
</span>

<style>
	.music-bar-button {
		display: none;
		align-items: center;
	}
</style>