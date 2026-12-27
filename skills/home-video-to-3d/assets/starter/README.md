# 我們家的一天

卡通風的 3D 房子，家人照一週作息過日子。

- 開發：`npm install`、`npm run dev`（http://localhost:5188）
- 檢查：`npm run check`（資料、走得到走不到、整週模擬、聲音）
- 打包：`npm run build`，產生 `dist/index.html`，單一檔案，雙擊就能開
- 截圖：先 `npm run dev`，再 `node scripts/shoot.mjs shots/day.png "home.jump(0, 600)"`，不必打開瀏覽器
- 公開版：`npm run public`，寫到 `public-repo/`

| 想改的 | 檔案 |
|---|---|
| 牆、門窗、房間、家具擺放、窗簾 | `src/plan.js` |
| 家具長什麼樣子 | `src/house.js` 的 `MAKE` |
| 家人的樣子、每天幾點做什麼 | `src/family.js` |
| 每個活動在哪裡做、什麼姿勢 | `src/activities.js`；姿勢本身在 `src/people.js` 的 `POSE` |
| 幾個人一起做的事：一輪幾秒、誰說什麼 | `src/together.js` |
| 整體風格：材質、描邊；天色與燈光；按鈕 | `src/kit.js` 的 `material()`；`src/daylight.js` 的 `LOOK`；`src/style.css` 最上面 |
| 標題、分頁名稱、按鈕上的字 | `index.html` |
| 一打開是幾點、從哪個角度看；後製 | `src/main.js`（`jump(...)`、`view(...)`、`home.draw`） |
| 屋外（小島、樹） | `src/house.js` 的 `outside()` |
| 家人交代過、不能改掉的習慣 | `scripts/habits.mjs`（不進公開版；換掉家人時要一起改） |
| 配樂、音效 | `src/music.js`、`src/sfx.js` |
| 公開版要換掉什麼 | `public-edition/` |

## 哪些是真的、哪些是估的

- 照影片或照片做的：（列出來）
- 家人說明過的：（列出來）
- 先填的合理值、自由創作的：（列出來，等家人確認）
