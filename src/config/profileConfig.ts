import type { ProfileConfig } from "@/types/config";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 博主资料：头像 / 名称 / 简介 / 社交链接（侧栏 Profile 卡片、页脚、RSS 作者等消费）。
 * 类型见 src/types/config.ts。
 */
export const profileConfig: ProfileConfig = withUserConfig("profile", {
	avatar: "assets/images/profile/avatar.png", // Relative to the /src directory. Relative to the /public directory if it starts with '/'
	name: "Mark",
	bio: "机电专业，喜欢折腾电子硬件、PCB 与 CNC；记录动手过程与踩坑笔记。",
	links: [
		{
			name: "GitHub",
			icon: "fa7-brands:github", // Visit https://icones.js.org/ for icon codes
			url: "https://github.com/mark-718",
		},
		{
			name: "Bilibili", // 显示名称
			icon: "fa7-brands:bilibili", // 只能用这 4 个集：fa7-brands / fa7-solid / material-symbols / simple-icons
			url: "https://b23.tv/pc0KTw3", // 跳转地址
		},
		{
			name: "抖音",
			icon: "fa7-brands:tiktok",
			url: "https://v.douyin.com/mQpLBKCMOUs/",
		},
	],
});
