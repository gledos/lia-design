# 从 ggame 到 Lia Design

第二阶段基于 ggame 的 `fa3ec611afd29553be745c6f5c95e1308ac2de74`。共享样式和交互在本仓库维护。博客锁定 GitHub 提交，ggame 的正文通过本地副本接入，其余组件仍由站点维护。

## 第九阶段的顶栏和站内搜索

header.css 和 header-search.css 保留在 Wiki 的 md3.css 原位置。finder.css 只插入 search-dialog.css 的同名标记，保留 Zensical 的基础样式、许可说明和 Shadow DOM。升级后检查两张样式表、输入法、键盘与 Pagefind 搜索结果。Wiki 的索引、同义词和排序继续由本站维护。

博客的 finder.css 从上述三份文件和 scripts/finder-base.css 生成。短选择器都限定在 .lia-finder 内，避免影响普通页面。顶栏搜索入口使用 .lia-header-search 下的 .lia-search__button，窄屏入口使用 .lia-header__button。入口加 data-finder-open，保留可直达归档的 href。

在 .lia-design 下放一个有唯一 id、aria-label 和 lia-finder 类的 dialog，调用 installFinder(dialog, items, examples)，换页前执行返回的清理函数。传入已公开条目的 title、href、category、tags、summary。href 应由宿主生成，只指向可信页面。小型站点可直接使用 createFinderIndex(items) 做本地筛选。查询解析沿用 ggame docs/js/search.js 的 parse，后续调整语法时同步核对两个版本。示例见 scripts/design-preview.html。

## 第八阶段的首页、板块与文章列表

ggame/home.css 和 ggame/category-listing.css 保持独立文件，和 section-icons.css、searchbar.css 一起生成 listing.css。同步时复制 dist/ggame/ 的全部 CSS 到 Wiki 的 vendor/lia-design/。前两份按原文件名发布，后两份按原顺序装入 md3.css。构建后检查首页、板块和标签页，并确认 CSS 中的形状地址和源码链接。主页波浪图形取自原首页 SVG，宿主在 .lia-hero__art 内放自己的图标。

博客使用 .lia-hero、.lia-searchbar、.lia-groups、.lia-directory 和 .lia-category-listing。目录颜色与形状使用 lia-group-works、lia-group-actors、lia-group-control、lia-group-sources。文章行用 .lia-post 和 data-lia-group，标题链接必须在 h3 里，整行命中区域由链接的伪元素提供。标签链接放在同级 .lia-post-tags 中，避免嵌套链接。完整示例见 scripts/design-preview.html。

数据、筛选与分页由宿主管理。仅在接入显示更多逻辑后使用 data-lia-initial。首页默认展示最近八条，完整清单保留所有可访问的链接。验证窄屏双列目录、单列清单、桌面四列目录、双列清单以及焦点和标签点击。

## 第七阶段的页面组件

原生文件与正文规则一起保存在 ggame/。tags、heading、path、dates、top、footer 对应标签、标题布局、面包屑、日期、回顶按钮和页脚。构建时从这六组生成 page.css，scripts/page-base.css 只补充没有 Zensical 时缺少的默认布局。npm test 会检查四份生成文件与二十一组源文件的对应关系。

Wiki 将 dist/ggame/*.css 复制到 vendor/lia-design/，另将 dist/ggame/back-top.js 复制到 docs/js/back-top.js，保持加载地址不变。CSS 的对应标记仍在 docs/css/md3.css。同步后确认正文、文章导航、标签页、页脚和回顶。回退时同步回退脚本、样式与标记。

博客直接导入 @gledos/lia-design 和 @gledos/lia-design/back-top。标签文本放在 .lia-tag-chip 的 span 内，紧凑版追加 .lia-tag-chip--dense，筛选按钮追加 .lia-filter-chip 并使用 aria-pressed。标题 .lia-heading 与 .lia-tags 紧邻。面包屑、日期与页脚按预览页的结构编写。回顶按钮使用 .lia-top，初始化后移除 hidden，宿主用 inert 控制显隐。Wiki 仍使用主题原生按钮。两站共享 320 毫秒回顶动画和中断处理。

## 第六阶段的正文同步

以 ggame 的 docs/css/md3.css 为准，八组原生规则保存在 ggame/。只在这里改共用样式。运行 npm run build 和 npm test，再运行 npm run test:browser。脚本将原生文件复制到 dist/ggame/，同时将选择器、色彩和尺寸映射到博客的 prose.css。提交生成文件，测试会检查它是否过期。scripts/prose-base.css 补充无 Zensical 主题时需要的布局、图标与 PyMdown 相邻选项卡。

在 Wiki 工作树中同步 dist/ggame/*.css 到 vendor/lia-design/，核对文件列表和版本。每组在 docs/css/md3.css 的原位置有一个同名标记。通过 ./build-preview.sh --drafts 验证提示框、环绕、表格和脚注，再用普通构建检查站点。Wiki 继续负责字体、图片识别、链接标记、导航和选项卡交互。博客锁定同一提交并保留现有 Markdown 渲染器。

## 来源和改动

| ggame 源文件 | Lia Design | 保留和调整 |
| --- | --- | --- |
| docs/css/md3.css 的 :root 和 slate | tokens.css | 通过脚本提取 63 项变量。--gg- 改为 --lia-，亮暗值合并到 light-dark()。勾和箭头三个图标变量留给宿主 |
| docs/css/md3.css 的按钮、标签、搜索栏、状态层、分段列表 | components.css | 去掉 .md-typeset 前缀，限定在 .lia-design 下。分组用原生按钮，列表用真实链接 |
| docs/css/shapes/ 下的 works、control、sources | shapes/ | 原样保存 SVG，静态导出时内嵌。actors 使用 30% 圆角 |
| docs/css/md3.css 的提示框、脚注和选项卡 | prose.css | 同时支持 .footnote 与 .footnotes，保留原有引用、返回链接、标题与评论 ID |
| docs/js/ripple.js、docs/css/ripple.css | motion.js、motion.css | 指针按下扩散、触屏延迟、取消和释放，监听器可卸载 |
| docs/js/transition.js、docs/css/transition.css、md3.css 的波浪滑块 | motion.js、motion.css | 复用七种形状、四种颜色和弹簧节奏。波浪可独立使用。保留 loading-Apache-2.0.txt，随静态文件分发 |

导航、页面切换、搜索数据、阅读设置存储、Wiki 的涂黑转场与博客封面由各站负责。灯箱和播放器尚未提取。两站的 Markdown 解析器独立选择。

## 同步上游改动

先查看 ggame 自上述提交以来的目标文件差异。在本仓库根目录执行以下命令，路径按实际签出替换。只有手动比对时需要另一份签出。

```sh
mkdir -p dist
node scripts/extract-design.mjs ../ggame/docs/css/md3.css > dist/tokens.next.css
diff -u tokens.css dist/tokens.next.css
```

确认差异后再替换 tokens.css。脚本只读两组变量，组件选择器、动效、图形与许可需要按表单独检查。不要把整份 md3.css 覆盖到共享层。新增变量若依赖 Wiki 的类名、图标或 --md-*，先在宿主完成映射。更新来源提交号，运行 npm test 和 npm run build，再核对 320px、390px 和桌面宽度下的键盘焦点、明暗配色、减少动效、长标题、重复脚注和选项卡。

## 让 ggame 分步接入其余组件

1. 在本仓库运行 `npm run build`。把 dist/lia-design/ 下的静态文件作为同一版本保存在 ggame 的静态资源目录，记录来源版本。用本地文件加载，不需要让 Zensical 通过 npm 构建。首次只在组件示例区域启用。
2. 为示例容器添加 `lia-design`。ggame 默认根字号为 20px，将 `--lia-unit` 设为 `1rem`。将主题和减少动效设置同步到容器。下面的例子适用于主题属性在外层的情况。
3. 先迁移没有脚本的组件。连接按钮沿用原生 aria 状态。替换一个组件后删除它旧的样式和水波纹绑定，避免两次触发。保留旧版样式包便于回退。
4. ggame 使用 alternate_style=true，选项卡标签与正文分开。保留 Zensical 的切换逻辑，单独为 .tabbed-labels 适配视觉。博客采用相邻的 input、label、面板结构。不能用第几个子元素推测另一站的标签关系。

```css
/* 放在共享 CSS 后面 */
[data-md-color-scheme] .lia-design { --lia-unit: 1rem; color-scheme: light; }
[data-md-color-scheme=slate] .lia-design { color-scheme: dark; }
```

```js
// root 为组件容器。首次进入和阅读设置改变时调用。
function syncMotion(root) {
  root.toggleAttribute("data-reduce-motion", document.documentElement.hasAttribute("data-gg-reduce"));
}
```

回退时同时还原样式、动效脚本和对应标记。独立版本不需要重写 Markdown 或改网址。

## 哪些部分先独立维护

在 ggame 的组件示例页试用同一份导出物。第一组试用对象是按钮组、交互卡片和波纹。两边共用一个组件预览，至少验证普通点击、长按、触屏滚动取消、键盘焦点和减少动效。博客的分类、封面、文章路径、XHR 与 Wiki 的栏目、别名和导航继续由各站负责。

文章卡片可以用来判断边界。博客的 `.entry` 决定缩略图、标题和箭头的位置，`.lia-card` 统一处理按下时的表面颜色、收缩、圆角和波纹。ggame 试用时选一个整行都是链接的组件，先移除这行原来的波纹绑定。带多个独立链接的条目应只给各个操作目标反馈。

### 开源实现参考

- [M3E](https://github.com/matraic/m3e) 使用 MIT 许可。优先对照它的 Web Components，评估哪些交互能用原生元素与 CSS 实现。
- [Material Web Ripple](https://github.com/material-components/material-web/blob/main/docs/components/ripple.md) 使用 Apache-2.0 许可。参考交互目标与波纹的绑定方式，尤其是触屏取消和禁用状态。
- [Material Components Android Motion](https://github.com/material-components/material-components-android/blob/master/docs/theming/Motion.md) 可用来比较弹簧运动参数。浏览器实现仍需按输入设备和帧率验证。

引入第三方代码前记录原始仓库、版本、文件路径和修改范围。保留适用的许可、版权声明和 NOTICE，并确认静态导出物包含所需声明。此次卡片改动沿用现有 Lia Design，没有新增第三方组件依赖。
