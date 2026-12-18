import type { FooterConfig } from "@/types/footerConfig";
import { withUserConfig } from "../utils/config-overlay.ts";

/**
 * 页脚配置。
 *
 * - `enable`：开启后读取 src/config/FooterConfig.html 的内容注入页脚，
 *   默认页脚与门户大页脚共用同一份内容；关闭时零额外 DOM 占位、零文件读取开销。
 * - `portal`：门户大页脚的显示范围（`home` / `all` / `off`），只切换版式，不影响数据。
 */
export const footerConfig: FooterConfig = withUserConfig("footer", {
	enable: false,
	portal: "home",
});
