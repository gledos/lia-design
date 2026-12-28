# Lia Design

给博客和 [ggame](https://github.com/gledos/ggame) 使用的 Material 3 Expressive 设计系统。普通 HTML 和 CSS 即可使用，波纹与加载器增强由可选的 ES 模块提供。运行时无框架依赖。

## 本地预览

使用 Node.js 22 或更高版本。在仓库根目录运行 `npm ci`、`npm test` 和 `npm run build`。

- 浏览器交互测试使用 Playwright。运行 `npx playwright install chromium` 后执行 `npm run test:browser`，也可设置 `CHROMIUM_PATH` 指向已有 Chromium。
- 直接用浏览器打开 `dist/index.html`，试用配色、交互卡片、按钮组、筛选和脚注。单独更新预览可运行 `npm run preview`。
- `scripts/fixtures.json` 保存博客 Python-Markdown 与 Remark 的示例输出。预览不需要安装 Python，也不会读取另一份仓库。
- `dist/lia-design/` 可整体复制到静态站，包含内嵌图形的 CSS、动效、筛选、基础控件模块和加载器许可。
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
| 按钮组 | `.lia-group > button` 默认采用连接式，相邻内角随按压变化。在组上设置 `data-variant="standard"` 可让按钮在行内分配剩余空间，按下时向两侧扩展。宿主负责切换 aria-pressed 或 aria-expanded 和业务状态 |
| 交互卡片 | 给整块可点击的链接或按钮加 `.lia-card`，宿主负责布局、初始圆角和 `--lia-card-fill` 底色，组件负责悬停、焦点、按压与波纹。卡片内避免嵌套按钮 |
| 搜索框 | `.lia-search > input[type=search]`，搜索逻辑由宿主提供 |
| 图形 | `.lia-badge` 支持 works、actors、control、sources，缺省为圆形 |
| 顶栏与站内搜索 | 从 @gledos/lia-design/finder 导入 installFinder，支持短语、标签、排除词、方向键与输入法，见[接入说明](docs/design-sharing.md) |
| 首页与清单 | 横幅、搜索栏、板块目录、带图标的文章行和可独立跳转的标签，见[同步说明](docs/design-sharing.md) |
| 页面 | 面包屑、标题与标签、文末日期、回到顶部、页脚，见[页面组件](docs/design-sharing.md) |
| 正文 | `.lia-prose` 从 [ggame 原生规则](ggame/) 生成，包含链接、提示框、代码、表格、脚注、引用与图片、任务清单和选项卡，见[同步说明](docs/design-sharing.md) |
| 加载 | 空的 `span.lia-loader` 和 `span.lia-wave`。由宿主控制显示时机并提供 role=status 和文字 |

关闭 JavaScript 后保留原生导航、按钮和折叠。水波纹与七种形状的插值由 installMotion 加强。它只注册一次，返回清理函数。若局部导航会替换根元素，卸载前调用清理函数，再为新根安装。用户选择减少动效时在根上添加 `data-reduce-motion`，系统减少动效设置始终优先。加载器会动态插入样式，严格禁止内联样式的站点应改为构建期生成关键帧。


## 按压反馈

状态层使用操作元素的 `::before`，焦点环不受波纹裁剪。请把自定义装饰放在子元素内。按压期间可通过 `[data-lia-pressed]` 联动卡片内部的图形，持久选中状态仍由宿主维护。不要依赖波纹节点判断是否按下。

鼠标从落点扩散，触屏等待 120 ms 以区分滚动和轻点。按 Enter 或按钮上的空格键从中心扩散，不模拟点击。减少动效模式保留状态层和焦点环，关闭波纹和按钮宽度动画。链接请使用带 href 的 a，按钮优先用原生 disabled。使用 aria-disabled 时宿主仍须阻止操作。

## 搜索和筛选

从 `@gledos/lia-design/filters` 导入 `installFilters`，传入容器和接收查询字符串的回调。先由宿主写入输入值、aria-pressed 和初始结果。回调在输入法提交、清空搜索、点击标签或打开搜索视图时运行。可读取各组的选中值进行筛选。返回值提供 reset() 清空条件和 dispose() 解除绑定。

- `.lia-chips` 中放带 aria-pressed 的 `button.lia-chip`，默认多选。组上加 data-single 可互斥切换。可选的 data-all 按钮表示不限条件。
- `.lia-search` 内放有可访问名称的搜索输入框和可选的 data-search-clear 按钮。Escape 先清除关键词。参考[组件预览](scripts/design-preview.html)。
- 需要全屏搜索时，将搜索框单独包一层，另提供 data-search-open 按钮和 `dialog.lia-search-view`。在对话框内放 data-search-slot 容器、data-search-back 按钮和宿主的结果列表。打开后同一个搜索框移入容器，回车或关闭后回到原位。入口内的 data-search-label 可显示当前查询。宿主决定在哪些屏宽显示入口。

## 动效与等待提示

位移、尺寸和圆角使用 `--lia-spatial-fast/default/slow` 三档时长（350、500、750 ms）。小控件可用 `--lia-motion-shape`，大范围移动配合 `--lia-ease-travel`。颜色和透明度使用 `--lia-effects-fast/default/slow`（150、200、300 ms）与不回弹的 `--lia-ease-effects`。例如 `transition: border-radius var(--lia-motion-shape), background-color var(--lia-motion-color)`。宿主自定义动画也要同时遵守系统和站内减少动效设置。

给 .lia-loader 加 `data-variant="contained"` 可显示圆形底色。设置 `--lia-loader-step` 控制每次变形的时长，默认 650 ms。给多个加载器或波浪加 `data-sync` 可在 installMotion 安装后按当前文档时间同步。静态模式保留图形与文字。

```js
import { beginLoading } from "@gledos/lia-design/motion";
const task = beginLoading(statusElement, { region: main, signal });
try {
  await loadPage(signal);
} finally {
  task.finish();
}
```

提供初始隐藏且带 role=status 的元素。默认 180 ms 后显示，等待达到 800 ms 时添加 data-expanded 供宿主切换布局，可用 delay 和 expandAfter 调整。调用 dismiss() 仅隐藏提示。finish() 或中止信号会同时清除区域的 aria-busy。同一元素只由最近一次任务控制，无最短展示时间。

## 基础控件

引入总样式后，从 `@gledos/lia-design/controls` 导入 `installControls`、`syncSlider`、`showSnackbar`。在控件挂载后执行 `const dispose = installControls(root)`，替换容器前调用 `dispose()`。静态站可以直接使用 controls.js。完整标记见[预览源文件](scripts/design-preview.html)。

| 控件 | 接入方式 |
| --- | --- |
| 对话框 | 触发按钮的 data-dialog 指向 dialog.lia-dialog 的 ID。提供 aria-labelledby 和 method=dialog 的关闭表单。 |
| 菜单 | 触发按钮带 data-menu、aria-haspopup=menu 和 aria-expanded=false。菜单使用 popover、role=menu，操作按钮带 role=menuitem 和 tabindex=-1。支持上下方向键、Home、End 和 Escape。 |
| 滑块 | 在 .lia-slider 内依次放置装饰用 span.lia-wave 和原生范围输入框。在容器上加 data-wave 启用波浪。用脚本改值后调用 syncSlider(input)。 |
| 开关、单选、复选 | 使用带 label 的原生 input，分别加 .lia-switch、.lia-radio、.lia-checkbox。开关用 type=checkbox 和 role=switch。 |
| 排序 | button.lia-btn.lia-sort 的 value 在 asc 和 desc 间切换，监听 change 执行排序并更新按钮文案。 |
| 提示 | data-tooltip 和 aria-describedby 指向带 role=tooltip、popover=manual 的 .lia-tooltip。按钮仍需独立的可访问名称。 |
| 短消息 | 对空的 .lia-snackbar[role=status] 调用 showSnackbar(element, text, duration)，默认 3500 ms。 |

菜单和提示使用浏览器原生 Popover API。控件模块不保存偏好，也不会引入运行时依赖。

## 图片查看器

来自 ggame 的 `docs/js/image-viewer.js`、`image-align.js`、`lightbox-footnotes.js` 和 `docs/css/images.css`。在页面根元素设置 `lia-design`，并加载基础样式和动效。每次换页前调用返回的清理函数，新正文插入后重新挂载。

```js
import "@gledos/lia-design/viewer.css";
import { installImageViewer } from "@gledos/lia-design/viewer";
const dispose = installImageViewer(document.querySelector("article .lia-prose"));
// 在宿主卸载正文时调用 dispose()
```

- 只传入正文容器，避开目录与封面。普通图片和指向原图的链接会加入浏览顺序。带其他链接的图片、显式高度不超过 20 的行内图标和 `.off-glb` 保持原用途。可用 `data-no-viewer` 跳过整块内容。
- SVG、像素画、原图最长边不超过 256px 或最短边不超过 64px 的位图保留直角。像素画使用 `image-rendering: pixelated`。透明标志可指定 `data-logo-bg="light"` 或 `"dark"`。来源脚注使用 `data-footnote` 关联当前正文的脚注标识。
- 有不同列标题的表格，同一行的单图单元格组成对照组。按需加载 ggame 托管的 img-comparison-slider 8.0.7。若加载失败可切换对照图。对齐计算由同源 Worker 执行。
- 设备支持 WebGL2 时可在本机增强低分辨率图片。WebSR 代码与权重按需加载，MIT 许可在 `viewer/websr-webgl-0.1.0.js` 文件开头。分发静态导出物时保持 `viewer.js`、`viewer.css` 和 `viewer/` 相邻。
- ggame 回接时保留构建期的图片尺寸、对照表、JPEG XL 解码和原图链接，停用旧查看器的事件绑定。新模块接管灯箱的脚注、手势和焦点。一个页面只挂载一个查看器。
