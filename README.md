# Lia Design

给博客和 [ggame](https://github.com/gledos/ggame) 使用的 Material 3 Expressive 设计系统。普通 HTML 和 CSS 即可使用，波纹与加载器增强由可选的 ES 模块提供。运行时无框架依赖。

## 本地预览

使用 Node.js 22 或更高版本。在仓库根目录运行 `npm ci`、`npm test` 和 `npm run build`。

- 直接用浏览器打开 `dist/index.html`，试用配色、交互卡片、按钮组、筛选和脚注。单独更新预览可运行 `npm run preview`。
- `scripts/fixtures.json` 保存博客 Python-Markdown 与 Remark 的示例输出。预览不需要安装 Python，也不会读取另一份仓库。
- `dist/lia-design/` 可整体复制到静态站，包含内嵌图形的 CSS、动效模块和加载器许可。
- `npm pack` 生成本地安装包。也可以在应用里安装固定提交的 GitHub 源码归档。本项目没有发布到 npm 注册表。

见 [双站维护说明](docs/design-sharing.md) 和 [M3E 源码调研与交互计划](docs/m3e.md)。

## 来源与许可

基础样式和图形源自 ggame（CC0）。加载器包含 Alerix 与 Android 开源项目的代码，分发时请保留 [版权声明与 Apache 2.0 许可](loading-Apache-2.0.txt)。仓库新增部分尚未指定统一开源许可。

## Astro 接入

在布局中导入 `@gledos/lia-design`。用一个稳定的外层元素设置 `lia-design`，避免重复嵌套。默认跟随系统，显式选择用 `data-theme="light"` 或 `data-theme="dark"`。根字号 16px 时默认尺寸与 ggame 相同。主题可在同一元素上覆盖变量。使用支持 light-dark()、:has() 和 CSS mask 的现代浏览器。

```astro
---
import "@gledos/lia-design";
---
<div class="lia-design">
  <div class="lia-group" role="group" aria-label="类别" data-size="small">
    <button type="button" aria-pressed="true">全部</button>
    <button type="button" aria-pressed="false">游戏</button>
  </div>
  <div class="lia-list">
    <a class="lia-row" href="/archive.html">
      <span class="lia-badge" data-shape="works">01</span>文章归档
    </a>
  </div>
  <article class="lia-prose"><slot /></article>
</div>
<script>
  import { installMotion } from "@gledos/lia-design/motion";
  const root = document.querySelector<HTMLElement>(".lia-design");
  if (root) installMotion(root);
</script>
```

| 用途 | 标记与行为 |
| --- | --- |
| 实心、色调、文字按钮 | `.lia-btn` 默认实心，可设 `data-tone="tonal"` 或 `text` |
| 图标按钮和标签 | `.lia-icon-btn` 需要可访问名称，`.lia-chip` 用 aria-pressed 表达选中 |
| 连接按钮 | `.lia-group > button`，宿主负责切换 aria-pressed 或 aria-expanded 和业务状态 |
| 交互卡片 | 给整块可点击的链接或按钮加 `.lia-card`，宿主负责布局、初始圆角和 `--lia-card-fill` 底色，组件负责悬停、焦点、按压与波纹。卡片内避免嵌套按钮 |
| 搜索框 | `label.lia-search > input[type=search]`，搜索逻辑由宿主提供 |
| 图形 | `.lia-badge` 支持 works、actors、control、sources，缺省为圆形 |
| 正文 | `.lia-prose` 支持提示框、折叠、PyMdown 相邻式选项卡、Python 和 Remark 脚注 |
| 加载 | 空的 `span.lia-loader` 和 `span.lia-wave`。由宿主控制显示时机并提供 role=status 和文字 |

关闭 JavaScript 后保留原生导航、按钮和折叠。水波纹与七种形状的插值由 installMotion 加强。它只注册一次，返回清理函数。若局部导航会替换根元素，卸载前调用清理函数，再为新根安装。用户选择减少动效时在根上添加 `data-reduce-motion`，系统减少动效设置始终优先。加载器会动态插入样式，严格禁止内联样式的站点应改为构建期生成关键帧。
