/**
 * 页脚配置类型。
 */
export interface FooterConfig {
	/**
	 * 是否启用自定义页脚 HTML 注入。
	 * 开启后将读取 src/config/FooterConfig.html 中的内容注入到页脚；
	 * 关闭时（false）满足零额外负担，不进行文件读取与额外 DOM 渲染。
	 */
	enable: boolean;
	/**
	 * 门户大页脚（shironemark 皮肤的品牌区版式）的显示范围：
	 * - `home`：只在首页显示大页脚，其他页面用默认小页脚（默认值）
	 * - `all`：所有页面都用大页脚
	 * - `off`：所有页面都用默认小页脚
	 *
	 * 只影响版式，不影响数据：两套页脚共用同一份配置与同一份自定义 HTML。
	 */
	portal: "home" | "all" | "off";
}
