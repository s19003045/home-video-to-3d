#!/usr/bin/env node
// 不開瀏覽器就能做的檢查：資料有沒有寫錯、門口通不通、每個位置走不走得到，再把一整週真的走一遍。
// 用法：node scripts/check.mjs          全部
//       node scripts/check.mjs --quick  不走整週，改資料時快速看
//       node scripts/check.mjs --house  只看房子（剛換平面圖、活動位置還沒搬過來時用）
// ✗ 是會壞掉，或看起來像不小心寫錯；⚠ 只是提醒，不會擋下來。
// 本來就想這樣的話，不要刪檢查，在資料裡標明是故意的：兩個人靠很近 → 活動加 together 與 near；窗簾一天開關很多次 → CURTAINS 加 times
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { FAMILY, WEEK } from '../src/family.js';
import { DAYS, timetable, toText } from '../src/schedule.js';
import { ACTS, spotsOf } from '../src/activities.js';
import { TOGETHER } from '../src/together.js';
import { DOORS, ROOMS, CURTAINS, FURNITURE, FRONT, WALLS, roomAt, solids, BOUNDS } from '../src/plan.js';
import { makeNav } from '../src/nav.js';
import { makeLife } from '../src/life.js';

const table = timetable(WEEK), { blocksOf, actAt } = table, NAME = Object.fromEntries(FAMILY.map((f) => [f.id, f.name]));
const bad = new Set(), hints = new Set(), warn = new Set(), need = (ok, msg, hint) => { if (!ok) { bad.add(msg); if (hint) hints.add(hint); } }, CLOSE = 0.4; // 兩個人站得比這個近（公尺），多半是不小心疊在一起
const stop = () => { if (bad.size) { console.error([...bad].slice(0, 40).map((m) => `✗ ${m}`).join('\n')); if (bad.size > 40) console.error(`…還有 ${bad.size - 40} 項`); for (const h of hints) console.error(`→ ${h}`); process.exit(1); } };

// ---- 房子：門口要通，每個位置都要能從大門走到 ----
const walls = solids(), nav = makeNav(walls, BOUNDS), front = FRONT.in, houseOnly = process.argv.includes('--house');
for (const d of DOORS) need(nav.dist(d.x, d.z) > nav.r, `${d.name ?? '沒有門扇的開口'}（${d.x.toFixed(2)}, ${d.z.toFixed(2)}）被擋住了`);
for (const r of ROOMS) { need(nav.path(...front, r.eye[0], r.eye[1]), `從大門走不到${r.name}的站位`); need(roomAt(r.eye[0], r.eye[1]) === r.id, `${r.name}的站位不在${r.name}裡`); }
// 畫面的程式要用到 three.js，node 不能直接載入，所以從原始碼讀出有哪些名字。姿勢寫錯時打包會過，一開網頁才整個壞掉
const names = (file, from, to, line) => { const s = readFileSync(new URL(file, import.meta.url), 'utf8'), i = s.indexOf(from), found = i < 0 ? [] : [...s.slice(i, s.indexOf(to, i)).matchAll(line)].map((m) => m[1]); need(found.length, `${file} 裡讀不到「${from}」的內容，寫法改過了？`); return new Set(found); };
const kinds = names('../src/house.js', 'const MAKE = {', '\n};', /^ {2}(\w+): /gm);
// 姿勢從 src 裡每一個有「const POSE = {」的檔案收集，所以貓、機器人可以寫在自己的檔案裡
const poses = new Set(readdirSync(new URL('../src/', import.meta.url)).filter((f) => f.endsWith('.js') && readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8').includes('const POSE = {')).flatMap((f) => [...names(`../src/${f}`, 'const POSE = {', '\n  };', /^ {4}(\w+): /gm)]));
for (const kind of new Set(FURNITURE.map((f) => f.kind))) if (!kinds.has(kind)) houseOnly ? warn.add(`家具「${kind}」還沒有樣子，先畫成方塊。之後在 house.js 的 MAKE 加上`) : need(false, `家具「${kind}」在 house.js 的 MAKE 裡沒有。現有：${[...kinds].join('、')}`);
for (const c of CURTAINS) {
  need(ROOMS.some((r) => r.id === c.room), `窗簾的房間「${c.room}」不存在`);
  const side = Math.abs(c.ry) === 90, [along, across] = side ? [c.z, c.x] : [c.x, c.z];
  need(WALLS.some((w) => (w.axis === 'z') === side && Math.abs(w.at - across) < 0.35 && w.open.some((o) => o.kind === 'window' && along > o.from && along < o.to)), `${c.room} 的窗簾（${c.x}, ${c.z}）旁邊沒有窗戶，換過平面圖後忘了搬？`);
}
if (houseOnly) { stop(); for (const w of warn) console.log(`⚠ ${w}`); console.log(`✓ 房子檢查通過：${ROOMS.length} 個房間、${DOORS.length} 個門口都走得到。活動位置還沒檢查`); process.exit(0); }
for (const [act, def] of Object.entries(ACTS)) {
  need(poses.has(def.pose), `「${act}」的姿勢「${def.pose}」在 people.js 的 POSE 裡沒有（貓、機器人自己的檔案也找過了）。現有：${[...poses].join('、')}`);
  if (def.curtain) need(CURTAINS.some((c) => c.room === def.curtain[0]), `「${act}」要拉的窗簾（${def.curtain[0]}）在 plan.js 的 CURTAINS 裡沒有`);
  if (def.pose === 'sleep') for (const s of def.by ? Object.values(def.by) : def.spots) { const bed = FURNITURE.find((f) => f.kind === 'bed' && Math.hypot(f.x - s[0], f.z - s[1]) < 0.9); need(!bed || (bed.ry - s[4]) % 360 === 0, `「${act}」（${s[0]}, ${s[1]}）面向 ${s[4]} 度，床是 ${bed?.ry} 度，會頭腳顛倒`); }
}
for (const [act, def] of Object.entries(ACTS)) for (const s of def.by ? Object.values(def.by) : def.spots) {
  if (def.kind === 'out') continue;
  need(nav.dist(s[2], s[3]) > nav.r, `「${act}」的出入點（${s[2]}, ${s[3]}）卡在牆或家具裡`);
  need(nav.path(...front, s[2], s[3]), `從大門走不到「${act}」（${s[2]}, ${s[3]}）`);
}

// ---- 作息：活動名稱、順序、位置夠不夠、有沒有人疊在一起 ----
for (const { id, name } of FAMILY) {
  need(WEEK[id]?.length === 7, `${name}的作息不是 7 天`);
  WEEK[id]?.forEach((day, d) => { need(day[0][0] === '00:00', `週${DAYS[d]} ${name}：第一行不是 00:00`); for (const [t, act] of day) { need(ACTS[act], `週${DAYS[d]} ${t} ${name}：沒有「${act}」這個活動`); if (ACTS[act]) need(spotsOf(ACTS[act], id).length, `週${DAYS[d]} ${t}：「${act}」沒有替${name}設定位置`); } });
}
// 一起做的事：組名、角色、台詞的時間要對得起來，而且真的有人一起
for (const [act, def] of Object.entries(ACTS)) {
  need(!def.together || TOGETHER[def.together], `「${act}」的 together「${def.together}」在 together.js 裡沒有。現有：${Object.keys(TOGETHER).join('、')}`);
  need(def.near === undefined || def.together, `「${act}」寫了 near 卻沒有 together，看不出是故意跟誰靠近`);
}
stop();
for (const [name, { long, rounds }] of Object.entries(TOGETHER)) {
  const cast = new Set(FAMILY.flatMap((f) => WEEK[f.id].flat().map(([, act]) => ACTS[act]).filter((def) => def.together === name).map((def) => def.role?.[f.id] ?? f.id))); if (!cast.size) continue;
  rounds.forEach((lines, i) => lines.forEach(([from, to, who, text]) => { need(from < to && to <= long, `${name} 第 ${i + 1} 輪「${text}」的時間（${from}–${to} 秒）超出一輪的 ${long} 秒`); need(cast.has(who), `${name} 第 ${i + 1} 輪「${text}」是「${who}」說的，可是沒有人演這個角色`); }));
}
for (let d = 0; d < 7; d++) for (const { id, name } of FAMILY) for (const b of blocksOf(id, d)) {
  const group = ACTS[b.act].together; if (!group) continue;
  need(FAMILY.some((o) => o.id !== id && blocksOf(o.id, d).some((x) => ACTS[x.act].together === group && x.from < b.to && x.to > b.from)), `週${DAYS[d]} ${toText(b.from)} ${name}「${b.act}」：那時候沒有別人一起，會對著空氣做`);
}
stop();
for (let d = 0; d < 7; d++) {
  const told = new Set(); // 同一件事一天只報一次，不要每分鐘報一行
  for (const { id, name } of FAMILY) for (const b of blocksOf(id, d)) need(b.to > b.from, `週${DAYS[d]} ${name}「${b.act}」${toText(b.from)} 的時間順序有誤`);
  for (let m = 0; m < 1440; m++) {
    const now = FAMILY.map(({ id }) => ({ id, act: actAt(id, d, m).act })).filter((w) => ACTS[w.act].kind !== 'out'), when = `週${DAYS[d]} ${toText(m)}`;
    for (const w of now) if (ACTS[w.act].spots) { const n = now.filter((o) => ACTS[o.act] === ACTS[w.act]).length; if (n > ACTS[w.act].spots.length && !told.has(w.act)) { told.add(w.act); need(false, `${when} 起：「${w.act}」有 ${n} 個人，只有 ${ACTS[w.act].spots.length} 個位置`); } }
  }
}
stop();

// ---- 使用者特別交代過的習慣（scripts/habits.mjs，不進公開版）----
if (FAMILY.length && existsSync(new URL('./habits.mjs', import.meta.url))) {
  const known = (id) => { if (!WEEK[id]) throw new Error(`沒有「${id}」這個人。換過家人的話，這個檔案也要一起改；沒有要守的習慣就寫 export default []`); return id; };
  const start = (id, d, act) => blocksOf(known(id), d).find((b) => b.act === act)?.from, tool = { start, at: (id, d, min) => actAt(known(id), d, min).act, weekdays: [0, 1, 2, 3, 4], week: [0, 1, 2, 3, 4, 5, 6] };
  for (const [what, ok] of (await import('./habits.mjs')).default) { let fine; try { fine = ok(tool); } catch (e) { need(false, `scripts/habits.mjs「${what}」：${e.message}`); continue; } need(fine, `交代過的習慣不成立了：${what}`); }
  stop();
}

// 躺著的人佔的是一整個身長，不是一個點。只量中心的話，坐在別人腿上也會通過
const body = (w) => (w.def.pose === 'sleep' ? [-0.5, -0.25, 0, 0.25, 0.5].map((k) => [w.x + Math.sin((w.spot[4] * Math.PI) / 180) * w.h * k, w.z + Math.cos((w.spot[4] * Math.PI) / 180) * w.h * k]) : [[w.x, w.z]]);
const apart = (a, b) => Math.min(...body(a).flatMap(([x, z]) => body(b).map(([p, q]) => Math.hypot(x - p, z - q))));

// 標明故意靠近的同一組人，用他們自己寫的距離；兩邊都要標
const limit = (a, b) => (a.def.together && a.def.together === b.def.together ? Math.max(a.def.near ?? CLOSE, b.def.near ?? CLOSE) : CLOSE);

// ---- 把一整週走一遍 ----
export function walkDay(day, rate = 1) {
  const life = makeLife(FAMILY, table), c = life.clock, dt = rate > 1 ? 0.02 : 0.1, got = new Set(), out = { stuck: new Set(), stray: new Set(), late: [], near: new Map(), curtains: {}, duo: new Map(), longest: 0 }, was = {};
  c.rate = rate; life.seek(day, 0.05);
  while (c.day === day && c.min < 1439.6) {
    life.update(dt);
    for (const w of life.people) {
      const b = actAt(w.id, day, c.min), key = `${toText(b.from)} ${w.name}「${b.act}」`, took = c.min - b.from;
      if (w.walking && w.stuck) out.stuck.add(key);
      if (!w.away && !w.walking && w.def.kind === 'out') out.stray.add(key); // 該不見的人站在門外
      if (w.duo) out.duo.set(key, Math.max(out.duo.get(key) ?? 0, w.duo.secs));
      if (w.act === b.act && !w.walking && !got.has(key)) { got.add(key); if (b.from) { out.longest = Math.max(out.longest, took); if (took / (b.to - b.from) > 0.8) out.late.push(`${key} 走了 ${took.toFixed(1)} 分，只有 ${b.to - b.from} 分`); } }
    }
    const here = life.people.filter((w) => !w.away && !w.walking);
    here.forEach((a, i) => here.slice(i + 1).forEach((b) => { const m = apart(a, b), k = `${a.name}「${a.act}」和${b.name}「${b.act}」`; if (m < limit(a, b) && !out.near.has(k)) out.near.set(k, `${toText(c.min)} ${k}只差 ${m.toFixed(2)} 公尺`); }));
    for (const { room } of CURTAINS) { const on = life.curtainOpen(room); if (room in was && on !== was[room]) (out.curtains[room] ??= []).push([c.min, on]); was[room] = on; }
  }
  out.missed = FAMILY.flatMap((f) => blocksOf(f.id, day).map((b) => `${toText(b.from)} ${f.name}「${b.act}」`)).filter((k) => !got.has(k));
  return out;
}
if (!process.argv.includes('--quick')) {
  let longest = 0;
  for (const rate of [1, 4]) for (let d = 0; d < 7; d++) {
    const r = walkDay(d, rate), at = `${rate} 倍速 週${DAYS[d]}`; longest = Math.max(longest, rate === 1 ? r.longest : 0);
    for (const k of r.stuck) need(false, `${at} ${k}：走不到`);
    for (const k of r.stray) need(false, `${at} ${k}：應該已經出門，卻站在門外`);
    for (const k of r.missed) need(false, `${at} ${k}：整段時間都沒有走到位置`);
    for (const k of r.late) need(false, `${at} ${k}：來不及做`);
    for (const k of r.near.values()) need(false, `${at} ${k}`, '不小心疊到就把位置拉開；本來就要靠近（擁抱、並肩坐）的話，兩個人的活動都加上 together 與 near');
    for (const [room, l] of Object.entries(r.curtains)) {
      const often = CURTAINS.find((c) => c.room === room).times ?? 2, text = l.map(([m, on]) => `${toText(m)} ${on ? '開' : '關'}`).join('、');
      need(l.every(([m], i) => !i || m - l[i - 1][0] >= 3), `${at} ${room} 的窗簾才開就關：${text}`, '窗簾才開就關，多半是兩件事交接時的狀態沒有接好');
      need(l.length <= often, `${at} ${room} 的窗簾開關了 ${l.length} 次：${text}`, '一天本來就要開關很多次（店面、舞台）的話，在 plan.js 那一個窗簾加上 times: 次數');
    }
    if (rate === 1) for (const { id, name } of FAMILY) for (const b of blocksOf(id, d)) { const g = TOGETHER[ACTS[b.act].together], got = r.duo.get(`${toText(b.from)} ${name}「${b.act}」`) ?? 0; if (g && got < g.long) warn.add(`週${DAYS[d]} ${toText(b.from)} ${name}「${b.act}」一起的時間只有 ${got.toFixed(1)} 秒，演完一輪要 ${g.long} 秒，1 倍速看不到結尾`); }
  }
  stop();
  console.log(`✓ 一整週走完：1 倍與 4 倍速都沒有人卡住、錯過或疊在一起；走最久的一段 ${longest.toFixed(1)} 分鐘（1 倍速的 1 分鐘＝真實 1 秒）`);
}
for (const w of [...warn].slice(0, 12)) console.log(`⚠ ${w}`); if (warn.size > 12) console.log(`⚠ …還有 ${warn.size - 12} 項類似的`);
console.log(`✓ 資料檢查通過：${FAMILY.length} 人 × 7 天、${ROOMS.length} 個房間、${DOORS.length} 個門口`);
