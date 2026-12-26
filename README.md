<p align="center">
  <a href="https://evenstar-tools.github.io/bubble-relay/"><img src="docs/cover.png" width="100%" alt="借我一口气，点击封面在线试玩"></a>
</p>

<p align="center"><strong>A Breath Between Us</strong> &nbsp; · &nbsp; <a href="https://evenstar-tools.github.io/bubble-relay/?lang=en">Play in English</a> &nbsp; · &nbsp; <a href="README.en.md">English guide</a></p>

<p align="center"><strong>我们要往下，气泡却只往上。</strong></p>

<p align="center">
  <a href="https://evenstar-tools.github.io/bubble-relay/"><strong>▶ 在线开玩</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Evenstar-tools/bubble-relay/archive/refs/heads/main.zip">下载离线包</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Evenstar-tools/toast-replay">另一款游戏《别碰昨天的我》</a>
</p>

## 谁先潜下去？

《借我一口气》是一款可以独自玩，也可以两个人共用一块键盘的深海接力游戏。红、蓝两名潜水员需要完成 **6 次交接**，一起游到 **90 米** 深处亮着灯的避难所。

1. **送气。** 游到同伴下方，送出金色气泡。留意金色小点画出的上浮路线。
2. **迎上去。** 上面的人可以左右游动。气泡只管往上飘，接它的人不必原地等。
3. **换你救我。** 接到气泡的人会自动下潜。游向金色气泉，补足氧气，再送给刚刚救了你的人。

| 先看水流 | 再找空隙 |
| :--- | :--- |
| ![22 米处向右流动的海水推弯了气泡的预计路线](docs/current.jpg) | ![78 米处，金色气泡正在两只水母之间上浮](docs/crossing.jpg) |
| 横流会带偏气泡。偏一点出手，反而能借上水流。 | 水母的伞盖会碰破气泡。等它游开，或换个位置送气。 |

## 一个人玩，还是两个人玩？

| 模式 | 游动 | 送气 |
| --- | --- | --- |
| 单人 · 键盘 | `←` `→` 或 `A` `D` | `空格` |
| 单人 · 触屏 | 横屏左右拖动 | 点「送气」 |
| 双人 · 红方 | `A` `D` | `空格` |
| 双人 · 蓝方 | `←` `→` | `回车` |

单人送气后会自动换人，跟着头顶的小三角走。双人同屏时，两个人可以同时动。按 `Esc` 或 `P` 暂停。

**想再快一点？** 开局试试原地送气，立刻换到上方迎着气泡游。中途失手可以从本段重试，水流和水母的节奏会保留。通关后再潜一次，后半程要重新找空隙。

## 离线游玩与构建

下载 ZIP，解压后用浏览器打开 `docs/index.html`。点标题画面上的语言按钮可切换中英文。游戏的画面和声音都在这个文件里，单独拷走也能玩。

单人和双人的最快用时分别保存在当前浏览器。中途重试仍然能通关，只有一口气游完全程才会刷新纪录。

修改 [源码](src) 或 [素材](assets) 后，在项目根目录用 Node.js 运行下方命令，无需安装依赖。

```sh
node build.cjs
```

构建会同时生成本地单文件 `借我一口气.html` 和 GitHub Pages 使用的 `docs/index.html`。
