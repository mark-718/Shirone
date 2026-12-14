/**
 * 樱花特效的访客偏好存取。
 *
 * 约定：
 * 1. 默认关闭。关闭时页面里没有任何樱花节点，也没有 requestAnimationFrame 或动画帧，
 *    即「零额外负担」；只有访客在显示设置里主动打开才渲染。
 * 2. 状态只存 localStorage，且与 `motion-reduced`（减少动效）互斥：
 *    减少动效打开时组件不渲染花瓣。
 */
export const SAKURA_KEY = "sakura-enabled";
/** 面板内切换后广播，让常驻的樱花层立即响应，不必刷新页面 */
export const SAKURA_CHANGE_EVENT = "sakura-effect-change";

/** 读取访客选择；未设置时返回 false（默认不飘） */
export function getStoredSakura(): boolean {
	if (typeof localStorage === "undefined") return false;
	return localStorage.getItem(SAKURA_KEY) === "true";
}

/** 写入访客选择并广播变更 */
export function setSakura(enabled: boolean): void {
	if (typeof localStorage === "undefined") return;
	localStorage.setItem(SAKURA_KEY, String(enabled));
	window.dispatchEvent(
		new CustomEvent(SAKURA_CHANGE_EVENT, { detail: { enabled } }),
	);
}