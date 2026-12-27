// 檢查用：把每個人做每件事的樣子各拍一張，拼成一張總覽圖蓋在畫面上。姿勢有沒有折斷、手有沒有穿過桌子，
// 一眼就看得完，不必一個個等時間到。npm run dev 之後在瀏覽器主控台執行：
//   await (await import('/scripts/contact-sheet.js')).everything()
//   await (await import('/scripts/contact-sheet.js')).sheet([['mom', 0, 410], ['kid', 5, 520]])
//   await (await import('/scripts/contact-sheet.js')).together('goodnight')   一起做的事：把一輪從頭到尾拍成連環圖
//   ….together('goodnight', 6, -0.7)   只取 6 個時刻、換一個方向拍（0 是正面，1.57 是他的左邊，-1.57 是右邊）
import { WEEK } from '/src/family.js';
import { DAYS, timetable, toText } from '/src/schedule.js';
import { roomAt } from '/src/plan.js';
import { ACTS } from '/src/activities.js';
import { TOGETHER } from '/src/together.js';

// 從斜前方開始找一個跟他在同一間、沒有卡在家具裡的位置，鏡頭才不會拍到牆的另一面
function seen(p, from) {
  const here = roomAt(p.x, p.z), { nav, people } = window.home.life, clear = (x, z) => people.every((o) => o === p || o.away || Math.hypot(o.x - x, o.z - z) > 0.6);
  const k = Math.min(1, Math.max(0.4, p.h / 1.25)); // 貓、小機器人要靠近一點拍
  for (const d of [2.1 * k, 1.7 * k, 1.3 * k, k]) for (const turn of from === undefined ? [0.7, -0.7, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5] : [from, from + 0.2, from - 0.2, from + 0.4, from - 0.4]) { const x = p.x + Math.sin(p.ry + turn) * d, z = p.z + Math.cos(p.ry + turn) * d; if (roomAt(x, z) === here && nav.dist(x, z) > 0.1 && clear(x, z)) return [x, z]; }
  return from === undefined ? [p.x + 1, p.z + 1] : seen(p);
}
export function sheet(shots, { cols = 5, w = 300, h = 260 } = {}) {
  const H = window.home, { life, camera: C, renderer: R } = H, out = document.createElement('canvas'), g = out.getContext('2d');
  H.setPlay(false); H.setMode('walk', null, true); R.setAnimationLoop(null); // 自己一格一格推，背景分頁變慢也不影響
  out.width = cols * w; out.height = Math.ceil(shots.length / cols) * h;
  let t = performance.now(); // 整組照片共用一個時鐘；每張都從現在重算的話，時間會倒退
  shots.forEach(([id, day, min, secs = 2, from], i) => { // secs：跳到那個時刻之後，再過幾秒才拍；from：從哪個方向拍
    H.jump(day, (min + 720) % 1440); H.jump(day, min); // 先跳走再跳回來，一起做的事才會從頭開始數
    for (let k = 0; k < Math.max(10, secs * 20); k++) H.step((t += 50), false);
    const p = life.by[id], x = (i % cols) * w, y = Math.floor(i / cols) * h, lying = p.def.pose === 'sleep', [cx, cz] = seen(p, from), line = p.duo && [p, ...p.duo.others].map((o) => life.lineOf(o)).find(Boolean);
    C.position.set(cx, lying ? 2.4 : Math.max(0.7, Math.min(1.6, p.y + p.h * 1.28)), cz); C.lookAt(p.x, lying ? 0.5 : p.y + p.h * (life.seatOf(p) ? 0.5 : 0.62), p.z); C.aspect = w / h; C.fov = 56; C.updateProjectionMatrix();
    H.reg.ceiling.visible = false; R.setPixelRatio(1); R.setSize(w, h, false); R.shadowMap.needsUpdate = true; H.draw(); g.drawImage(R.domElement, x, y, w, h);
    g.fillStyle = '#fff8e9'; g.fillRect(x, y, w, 22); g.fillStyle = '#4b342b'; g.font = '700 14px sans-serif'; g.fillText(`${p.name} 週${DAYS[day]} ${toText(min)} ${life.textOf(p)}${p.duo ? ` ${p.duo.q.toFixed(1)}s ${line ?? ''}` : ''}`, x + 6, y + 16);
  });
  document.querySelector('#contact')?.remove(); out.id = 'contact'; out.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;z-index:99;background:#fff'; document.body.append(out);
  return `${shots.length} 張。看完重新整理頁面，畫面才會恢復`;
}
// 一起做的事：一輪平均取幾個時刻，看動作有沒有對上、手有沒有穿過對方
export function together(name, n = 10, from) {
  const { blocksOf } = timetable(WEEK), { long, rounds } = TOGETHER[name];
  for (let d = 0; d < 7; d++) for (const w of window.home.life.people) { const b = blocksOf(w.id, d).find((x) => ACTS[x.act].together === name); if (b) return sheet(Array.from({ length: n * rounds.length }, (_, i) => [w.id, d, (b.from + b.to) / 2, ((i + 0.5) * long) / n, from]), { cols: Math.min(5, n) }); }
  return `一週裡沒有人做「${name}」`;
}
// 每個人的每種活動各一張（取一週內第一次出現的中間時刻）
export function everything() {
  const { blocksOf } = timetable(WEEK), { life } = window.home, shots = [];
  for (const w of life.people) { const seen = new Set(); for (let d = 0; d < 7; d++) for (const b of blocksOf(w.id, d)) { if (seen.has(b.act)) continue; seen.add(b.act); life.seek(d, b.from + 1); const { kind, hidden } = w.def; if (kind !== 'out' && !hidden) shots.push([w.id, d, (b.from + b.to) / 2]); } }
  return sheet(shots, { cols: Math.ceil(Math.sqrt(shots.length * 1.3)) });
}
