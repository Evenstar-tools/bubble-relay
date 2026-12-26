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

一个人轮流操控两名潜水员，或找个朋友共用键盘、触屏。完成 **6 次交接**，一起游到 **90 米** 深处亮着灯的避难所。

1. **送气。** 下方的潜水员送出金色气泡。金色小点画出它的上浮路线。
2. **迎上去。** 试试开局原地送气，立刻让上方的同伴向左游。迎上去接住，脚蹼会划出金色气泡，下一段潜得更快。
3. **换你救我。** 接到气泡的人会自动下潜。游向金色气泉，补足氧气，再送给刚刚救了你的人。

| 先看水流 | 再找空隙 |
| :--- | :--- |
| ![22 米处向右流动的海水推弯了气泡的预计路线](docs/current.jpg) | ![78 米处，金色气泡正在两只水母之间上浮](docs/crossing.jpg) |
| 横流会带偏气泡。偏一点出手，反而能借上水流。 | 路线上出现粉色叉号，说明现在出手会撞上水母。等一拍，或换个位置。 |

## 一个人玩，还是两个人玩？

| 模式 | 游动 | 送气 |
| --- | --- | --- |
| 单人 · 键盘 | `←` `→` 或 `A` `D` | `空格` |
| 单人 · 触屏 | 横屏左右拖动 | 点「送气」 |
| 双人 · 红方 | `A` `D` | `空格` |
| 双人 · 蓝方 | `←` `→` | `回车` |
| 双人 · 触屏 | 每人拖动自己的潜水员 | 下方的人点「送气」 |

单人送气后会自动换人，跟着头顶的小三角走。双人同屏时，两个人可以同时动。按 `Esc` 或 `P` 暂停，按 `M` 开关声音。

**再潜一次。** 新一局的气泉、分岔和潮汐都会变。中途缺氧，选 **从这段再试**，就能按原来的水流和水母节奏重来。有了完整的分段纪录，每次交接后，深度旁会短暂显示你比最快那局快了还是慢了。

**听一听。** 气泡被水流带走时，水声也会跟着它左右移动。钢琴起句，大提琴回应。[《两盏灯》](assets/two-lights.mp3) 会跟着交接进度换段。氧气快用完时，音乐退下去，心跳越来越近。

## 离线游玩与构建

下载 ZIP，解压后用浏览器打开 `docs/index.html`。点标题画面上的语言按钮可切换中英文。游戏的画面和声音都在这个文件里，单独拷走也能玩。

单人和双人的最快用时分别保存在当前浏览器。中途重试仍然能通关，只有一口气游完全程才会刷新纪录。

修改 [源码](src) 或 [素材](assets) 后，在项目根目录用 Node.js 运行下方命令，无需安装依赖。

```sh
node build.cjs
```

构建会同时生成本地单文件 `借我一口气.html` 和 GitHub Pages 使用的 `docs/index.html`。
