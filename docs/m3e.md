# Lia Design 可以向 M3E 学什么

[Google Design 的研究](https://design.google/library/expressive-material-design-google-research)把颜色、形状、尺寸、运动和分组都视为传达功能的手段。对两个阅读站点，首先要让读者分清哪里能按、按中了哪项、松手后状态是否保留。阅读正文时，动效应该安静下来。

以下对照社区项目 [matraic/m3e 的固定版本](https://github.com/matraic/m3e/tree/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src) 与 Lia Design 0.1.0。文中的时长是该实现的选择。以下均为后续建议。

## 第一轮，解决按压反馈

### 卡片与列表

[CardElement][card] 把 actionable 和 filled、elevated、outlined 三种外观分开。它把焦点环、表面颜色、波纹和高度分别绑定到操作目标。[ListItemButtonElement][row] 也使用状态层和波纹。

博客的文章卡片已经有按压缩放、圆角、变色和指针波纹。但当前 [motion.js](../motion.js) 把短按延长标记放在波纹节点上。键盘和减少动效路径没有这个节点，只能依赖浏览器的瞬时状态。推荐把短按标记留在操作元素上，让波纹可以随时关闭。焦点环画在裁剪区域之外，波纹只在表面内部扩散。

- 单一目标继续用整张原生链接，保留中键、新标签和复制地址。静态信息卡不随鼠标抬升。
- ggame 条目若另有来源、别名或展开按钮，分别标出目标。不要把整行套进链接，也不要让辅助操作触发行级反馈。
- 预览并排放普通卡、链接卡和含两个操作的条目。使用 Tab 可辨认焦点，点击辅助操作只响应一次。

### 把瞬时、持续和选中三种状态分开

[PressedController][press] 管理键盘和指针输入。[StateLayerElement][state] 可选择开启按压效果，最短保持 225 ms。[RippleElement][ripple] 的控制器最短保持为 0，独立管理波纹的进入与消退。Lia 目前触摸等待 150 ms，卡片按下至少显示 100 ms，波纹在开始后至少 225 ms 才淡出。先保留 Lia 的节奏做对照，不要把三个时长相加，也不要推迟跳转。

| 事件 | 预期反馈 | 验收 |
| --- | --- | --- |
| 鼠标主键按下 | 从落点扩散，表面变色 | 拖出后松手、失焦均复原 |
| 手指轻点或滚动 | 轻点补一次短反馈，滚动取消等待 | pointercancel 后无迟到波纹 |
| 键盘 | 按钮 Space 或 Enter、链接 Enter 从中心反馈 | 不模拟第二次 click，链接 Space 仍可滚屏，长按忽略重复键 |
| 持续选中 | 用勾选标记和底色表示 | 松手后保留，焦点移动不改选择 |
| 减少动效、强制颜色 | 保留即时色差、轮廓或勾选 | 无缩放和扩散，系统设置优先 |
| 页面替换 | 清除待执行的计时器与旧节点 | XHR 往返后每次操作只产生一次反馈 |

禁用按钮使用原生 disabled。aria-disabled 只表达状态，宿主还需阻止操作。不要仅靠波纹消失来表达禁用。

## 第二轮，让相邻控件表达关系

[ButtonGroupElement][group] 对普通组和连接组采用两套处理。普通组按下时记录组宽，释放时检查是否已再次按下。连接组按尺寸分别定义两端和内部圆角。Lia 的配色切换适合连接组。先在固定宽度内改变内角，保持字和外框稳定。普通工具栏可单独试验相邻项让位。长中文标题、缩放 200% 或出现换行时取消宽度动效，避免按下后目标移出手指。

[FilterChipSetElement][chip] 的多选项使用 button 和 aria-pressed，单选项用 radio 和 aria-checked。Lia 可以直接用原生单选框配 label 做互斥选择。博客跳到另一分类页的标签仍是链接，当前页用 aria-current。ggame 同页叠加多个条件时用可切换按钮，并同时显示勾选和结果数。清空后焦点留在可用操作上。

## 第三轮，搜索与等待

[SearchViewElement][search] 分离查询事件和展示，打开时管理输入焦点，包含对话框和焦点约束。宽屏先试输入框下方的非模态结果区，允许 Tab 离开。窄屏需要全屏搜索时用原生 dialog，关闭后返回入口。让网站负责索引和取消旧请求。用中文输入法验证组词时 Enter 不提前打开结果，后到的旧结果不能覆盖新词。

[MotionToken][motion] 将空间变化分为 350、500、750 ms，将颜色和透明度变化分为 150、200、300 ms。Lia 已有 350 ms 形变与 150 ms 快速过渡。先用于按钮内角与表面，避免颜色也回弹。等搜索面板有原型后再决定是否增加中、慢两档。

[LoadingIndicatorElement][loader] 每 650 ms 切换一次形状，共七种，也可同步多个实例。Lia 已有同样的 4550 ms 形状周期。保留现有实现，优先改善出现时机。请求很快完成时不闪现加载器，慢请求只展示一个带文字状态的指示器。连续导航 A、B 时，A 的结束不得隐藏 B 的提示。未知进度不显示百分比。减少动效继续用静止图形。

## 集成成本与边界

[上游包][pkg] 使用 Lit，并声明 Floating UI 和 Material Color Utilities 等依赖。先用现有 HTML、CSS 和可选模块实现上述交互，避免为了单个波纹替换 Markdown 生成的 DOM。需要复杂浮层时再做按组件引入的原型，比较首屏脚本、无脚本回退和主题覆盖成本。正文标签页暂不共用控制器，两站的 Markdown 结构不同，详见[双站维护](design-sharing.md)。

本次只做源码对照。若以后移植实现，记录提交、路径和改动，保留 [MIT 版权和许可][license]，核对具体文件的第三方声明，并让静态导出和 npm 包同时携带。现有加载器的 Apache 声明独立保留。

[card]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/card/CardElement.ts
[row]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/list/ListItemButtonElement.ts
[press]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/core/shared/controllers/PressedController.ts
[state]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/core/shared/primitives/StateLayerElement.ts
[ripple]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/core/shared/primitives/RippleElement.ts
[group]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/button-group/ButtonGroupElement.ts
[chip]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/chips/FilterChipSetElement.ts
[search]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/search/SearchViewElement.ts
[motion]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/core/shared/tokens/MotionToken.ts
[loader]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/src/loading-indicator/LoadingIndicatorElement.ts
[pkg]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/packages/web/package.json
[license]: https://github.com/matraic/m3e/blob/f06e0fc140aec70794bf7a56718387a9c2dc9376/LICENSE
