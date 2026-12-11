/**
 * 侧边栏布局配置（数据驱动编排）。
 *
 * 【核心概念】
 * 1. arrangement（侧栏编排模式）：
 *    - "single"（单栏，默认）：所有 widget 放入主侧栏，适合紧凑布局（页框 85rem）；
 *    - "dual"（双栏）：column: "secondary" 的 widget 放入副侧栏（视口 ≥ 1280px 展开三列，页框 96rem），
 *      在 1024px~1279px 之间会自动优雅退化为单栏，无需手动适配。
 * 2. side（主栏物理位置）：
 *    - "left"：主侧栏在左侧（默认），dual 模式下副栏自动落右侧；
 *    - "right"：主侧栏在右侧，dual 模式下副栏落左侧。
 * 3. widget 属性：
 *    - type：组件类型（"profile" | "music" | "announcement" | "categories" | "tags" | "series" | "stats" | "calendar" | "toc"）；
 *    - enable：是否启用该 widget；
 *    - slot："top"（固定在顶部）| "sticky"（页面滚动时吸顶跟随）；
 *    - column："primary"（主栏，默认）| "secondary"（副栏，仅在 arrangement: "dual" 时生效）；
 *    - pages：仅在指定页面展示（如 ["home", "post"]，省略时默认全页面展示）；
 *    - collapseAfter：折叠阈值（适用于 categories/tags/series，超出条数显示展开按钮）。
 *
 * 类型定义见 src/types/sidebarConfig.ts。
 */
import type { SidebarConfig } from "@/types/sidebarConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

export const sidebarConfig: SidebarConfig = withUserConfig("sidebar", {
	enable: true,
	// "dual" = 左侧主栏 + 右侧副栏（两框并排）。视口 ≥1280px 才展开副栏，
	// 1280px 以下自动退化为单栏，不需要手动切回 "single"。
	arrangement: "dual",
	side: "left",
	/*
	 * 【每个 widget 归哪一栏，只看它的 column 字段】
	 * - 省略 column 或写 "primary" → 放进左侧主栏
	 * - 写 "secondary"            → 放进右侧副栏（仅在 "dual" + 视口 ≥1280px 时渲染）
	 *
	 * 主栏：profile 资料卡 / music 音乐播放器 / announcement 公告 /
	 *       categories 分类 / series 系列 / tags 标签
	 * 副栏：stats 站点统计 / calendar 日历 / toc 文章目录（仅文章页）
	 *
	 * 副栏里所有 widget 都 enable:false 时，整站自动退回单栏（右框消失），
	 * 这也是为什么之前把 stats 挪到 primary 后右边就空了。
	 */
	components: [
		{ type: "profile", enable: true, slot: "top" }, // 主栏：头像 + 昵称 + 简介 + 社交图标
		{ type: "music", enable: true, slot: "top" }, // 主栏：音乐播放器
		{ type: "announcement", enable: true, slot: "top", pages: ["home"] }, // 主栏：首页公告
		{
			type: "categories", // 主栏：文章分类（超过 5 条自动折叠）
			enable: true,
			slot: "sticky",
			collapseAfter: 5,
			pages: [
				"home",
				"archive",
				"friends",
				"moments",
				"anime",
				"compass",
				"skills",
				"projects",
				"devices",
				"games",
				"timeline",
				"albums",
				"about",
				"post",
			],
		},
		{
			// 主栏：系列（同一主题的多篇文章，按最新一篇排序）
			// 组件 src/components/molecules/Series.astro 只在「站内有系列」时渲染，
			// 系列数量超过 collapseAfter 时卡片底部出现「查看全部系列」→ /series/
			type: "series",
			enable: true,
			slot: "sticky",
			collapseAfter: 5,
			pages: [
				"home",
				"archive",
				"friends",
				"moments",
				"anime",
				"compass",
				"skills",
				"projects",
				"devices",
				"games",
				"timeline",
				"albums",
				"about",
				"post",
			],
		},
		{
			type: "tags", // 主栏：标签云（超过 6 条折叠）
			enable: false,
			slot: "sticky",
			collapseAfter: 6,
			pages: [
				"home",
				"archive",
				"friends",
				"moments",
				"anime",
				"compass",
				"skills",
				"projects",
				"devices",
				"games",
				"timeline",
				"albums",
				"about",
				"post",
			],
		},
		{
			type: "stats", // 副栏：站点统计（文章数 / 字数 / 运行时长等）
			enable: true,
			slot: "top",
			column: "secondary",
			pages: ["home", "archive", "categories", "tags"],
		},
		{
			type: "calendar", // 副栏：日历（可点日期翻归档）
			enable: true,
			slot: "top",
			column: "secondary",
		},
		{
			type: "toc", // 副栏：文章目录，只在文章详情页出现
			enable: true,
			slot: "sticky",
			column: "secondary",
			pages: ["post"],
		},
	],
});
