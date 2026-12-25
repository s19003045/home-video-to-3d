# home-video-to-3d

把家裡走一圈的影片，做成網頁上的**卡通風 3D 房子**，家人照一週七天的作息在裡面生活。

這是給 AI 寫程式工具（Claude Code、Codex 等）用的 skill：裝好之後把影片交給它，它會照著流程一步一步做，每一步都先給你確認。

*An agent skill (in Traditional Chinese) that turns a home walkthrough video into a cartoon-style 3D house on the web, with a family living in it on a weekly schedule. Includes a runnable three.js starter.*

![早上的客廳，全家在吃早餐](docs/morning.jpg)

| 走進去看 | 晚上只有有人的房間亮燈 |
|---|---|
| ![走進客廳，全家在吃晚餐](docs/walk-in.jpg) | ![晚上的房子](docs/evening.jpg) |

圖中的房子和家人都是範例，全部是虛構的。

## 會做出什麼

- **一個 HTML 檔**，雙擊就能開，不用安裝、不用網路。
- 三種看法：模型、平面圖、走進去。
- 家人照作息走動、吃飯、看書、睡覺；早中晚的光線會變。
- 程式合成的配樂與生活音效，沒有音檔，也沒有授權問題。
- 想公開時，另外產生一份**去掉私人資料**的版本。

適合留作紀念、當禮物，或替自己的 three.js 作品加上人物與聲音。辦公室、店面也可以。
不適合要照片般的實景、精準丈量或施工圖的情況：尺寸大多是從畫面推估的。

## 安裝

### Claude Code

在對話框裡輸入（這是 Claude Code 的指令，不是終端機指令）：

```text
/plugin marketplace add s19003045/home-video-to-3d
/plugin install home-video-to-3d@home-video-to-3d
```

### Codex

```bash
git clone https://github.com/s19003045/home-video-to-3d.git
```

```bash
mkdir -p ~/.codex/skills && cp -r home-video-to-3d/skills/home-video-to-3d ~/.codex/skills/
```

### 其他支援 SKILL.md 的工具

把 `skills/home-video-to-3d/` 整個資料夾複製到該工具放 skill 的位置。

### 需要的軟體

Node.js 18 以上、ffmpeg（拆影片用；只有照片的話不需要）。

## 怎麼用

1. 建一個新資料夾，裡面開一個 `media/`，把影片或照片放進去。不需要上傳到雲端硬碟。
2. 跟 AI 說：「我拍了一段家裡走一圈的影片 media/home.mp4，想做成卡通風的 3D 房子。」
3. 它會先給你平面圖確認房間名稱與左右，再往下做家具、家人與聲音。

還沒拍的話，先問它「要怎麼拍」，裡面有一份可以直接轉給家人的拍攝說明。

**拍之前請先收好證件、帳單、藥袋。** AI 看影片時，畫面截圖會送到你使用的 AI 服務。

## 不用 AI，直接玩範例

```bash
cp -r skills/home-video-to-3d/assets/starter my-home
```

```bash
cd my-home && npm install && npm run dev
```

打開 http://localhost:5188 就能看。要改哪個檔案，看 `my-home/README.md`。

## 裡面有什麼

| 位置 | 內容 |
|---|---|
| [`SKILL.md`](skills/home-video-to-3d/SKILL.md) | 七個步驟的流程，以及最容易出錯的十件事 |
| [`references/`](skills/home-video-to-3d/references) | 每一步的細節：讀影片、蓋房子、作息、聲音、公開版 |
| [`assets/starter/`](skills/home-video-to-3d/assets/starter) | 可以直接跑的 three.js 骨架 |
| [`scripts/`](skills/home-video-to-3d/scripts) | 影片拆圖工具，以及整套自動測試 |

內容來自一個實際做完並上線的專案。每一種踩過的錯都寫成測試，`npm test` 會故意把錯放回去，確認檢查真的抓得到。

## 授權

[MIT](LICENSE)。可以自由使用、修改、散布，保留授權聲明即可。
