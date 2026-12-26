<p align="center">
  <a href="https://evenstar-tools.github.io/bubble-relay/?lang=en"><img src="docs/cover-en.png" width="100%" alt="A Breath Between Us · Play in English"></a>
</p>

<p align="center"><strong>We dive. Bubbles rise.</strong></p>

<p align="center">
  <a href="https://evenstar-tools.github.io/bubble-relay/?lang=en"><strong>▶ Play in English</strong></a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Evenstar-tools/bubble-relay/archive/refs/heads/main.zip">Offline ZIP</a>
  &nbsp; · &nbsp;
  <a href="README.md">中文介绍</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/Evenstar-tools/toast-replay/blob/main/README.en.md">Toast Replay</a>
</p>

## A Breath Between Us

Two divers. Six passes. One shelter glowing on the seafloor, **90 metres down**. Steer both divers on your own or share a keyboard with a friend.

1. **Pass air.** Swim below your partner and release a golden bubble. The dots trace where it will drift.
2. **Meet it halfway.** The upper diver can swim left or right to intercept the bubble.
3. **Return the favour.** The diver who caught the bubble sinks past the other one. Steer towards a golden vent to refill, then send a breath back up.

| Read the current | Time your pass |
| :--- | :--- |
| ![At 22 metres, the current bends the projected path to the right](docs/current-en.jpg) | ![A bubble rising between two jellyfish at 78 metres](docs/crossing-en.jpg) |
| The current pushes right. Try releasing the bubble a little to the left. | A jellyfish’s bell can pop the bubble. Wait for a gap or move before you pass. |

## Controls

| Mode | Swim | Pass air |
| --- | --- | --- |
| Solo · keyboard | `←` `→` or `A` `D` | `Space` |
| Solo · touch | Turn your device sideways and drag | Tap **Pass air** |
| Local co-op · Red | `A` `D` | `Space` |
| Local co-op · Blue | `←` `→` | `Enter` |

In **Solo**, you switch divers as soon as you send a bubble. Follow the little triangle above your helmet. In **Local Co-op**, both divers can move at once. Press `Esc` or `P` to pause.

**Going for a faster dive?** Try passing straight away, then swim the upper diver towards the bubble. If you run out of air, **Retry this leg** keeps the current and the jellyfish on the same schedule. After a successful dive, the next run changes the timing deeper down.

## Play offline

Unzip the download, open `docs/index.html` in a browser and select **EN** on the title screen. You can take that one HTML file with you. It includes both languages, the artwork and the sound.

Your browser keeps separate solo and co-op records. You can pause at any time. Only dives completed without retrying a leg can set a new record.

## Build from source

If you change the [code](src) or [background art](assets), run this from the project folder with Node.js. No packages to install.

```sh
node build.cjs
```

This writes `借我一口气.html` for local play and `docs/index.html` for GitHub Pages. Append `?lang=en` to the game URL to start in English or `?lang=zh` to start in Chinese.
