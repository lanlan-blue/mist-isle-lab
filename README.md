# 雾岛研究所 · Mist Isle Lab

**[▶ 登岛试玩](https://lanlan-blue.github.io/mist-isle-lab/)**　·　中文剧情　·　手机和电脑均可游玩　·　无需登录

[![雾岛研究所的灯塔与猫](art/title.webp)](https://lanlan-blue.github.io/mist-isle-lab/)

> 岛上听音仪录到三短一长。导师回信说「先排除自己的闹钟。」

距离封航还有 12 周。你得修仪器、找经费、保住信誉，还要争取在下一次组会前睡上一觉。一只叫饭团的猫也盯上了你的论文。

## 第一次驻站

- 每周选择一件事。行动前可以看到体力、经费、数据、信誉的实际变化。体力耗尽会提前返航。
- 从观测簿中找线索。第 11 周选出声源，第 12 周决定如何发表。可靠的结论需要正确的判断、至少 70 数据和 60 信誉。
- 游戏有 3 个可能的声源、9 种结局。选「重玩本次航程」可对比不同决策，开启新航程会更换谜底。结局图鉴里的提示可以逐条展开。
- 点击右上角喇叭收听手写的合成配乐。键盘支持 **1 / 2 / 3** 选择行动、**M** 开关声音、**L** 翻阅观测簿、**Esc** 关闭弹窗。

![第一周的游戏画面](art/play.webp)

游戏自动在当前浏览器保存一份进度和结局图鉴。每局结束前可撤回一次上周的选择。清除站点数据会丢失进度，可随时下载纯文本航行日志留念。日志不能用于还原存档。

## 本地运行与修改

静态网页，无构建步骤或运行时依赖。在仓库目录运行以下命令，访问 [本机游戏](http://127.0.0.1:8000/)。

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

- [engine.js](engine.js) 定义剧情、资源变化和结局。相同种子和行动序列总会得到相同结果。
- [game.js](game.js) 负责界面、存档校验、图鉴与日志导出。[sound.js](sound.js) 用 Web Audio 合成音乐和提示音。
- [tests/engine.test.cjs](tests/engine.test.cjs) 验证结局可达性、数值边界、存档与重放。使用 Node.js 20 或更新版本运行 `node --test tests/engine.test.cjs`。

欢迎提交复现步骤或新剧情。请使用虚构人物和素材，避免提交真实科研数据或个人信息。

## English

[Play in the browser](https://lanlan-blue.github.io/mist-isle-lab/). A Chinese-language pixel art survival game about twelve weeks at a fictional island research station. Trace a mysterious signal, balance four resources and collect nine endings. The island cat wants first authorship. No accounts, analytics or remote asset dependencies. Serve this directory with any static HTTP server.

## 署名与许可

本作中的人物、事件与机构均属虚构。项目代码、故事、配乐与插图按 [MIT](LICENSE) 提供。场景插图由 OpenAI 图像生成工具为本项目生成。游戏使用 [缝合像素字体 Fusion Pixel Font](https://github.com/TakWolf/fusion-pixel-font) 2026.11.10 的简体中文 12px 比例字体，按 [SIL OFL 1.1](fonts/OFL.txt) 分发，保留了[上游许可](fonts/LICENSES)。
