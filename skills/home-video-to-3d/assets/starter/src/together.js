// 幾個人一起做的事：一輪幾秒、誰在第幾秒說什麼。只有資料，不碰 three.js，所以 node 也能檢查。
// 活動（activities.js）寫 together: '組名' 之後，有兩個人到了就開始計時，組裡每個人看的是同一個時鐘，
// 動作（people.js 用 w.duo.q）和台詞才對得上。各算各的話，一個人伸手時另一個人還在發呆。
// 台詞寫的是「角色」，誰演哪個角色寫在活動的 role，換人的時候台詞不用動。
// rounds 有幾輪就輪流演，每天從不同的一輪開始，才不會天天說一樣的話。
// sounds: [[第幾秒, 'page']] 在那一刻響一次（名字見 sfx.js 的 HIT），整組只響一聲，不是每個人各響一聲
// once: true 只演一輪，演完就停在最後的樣子：遞杯子、開禮物這種事重演一次會很怪
// long 是真實的秒數：1 倍速的 1 分鐘＝1 秒，活動的分鐘數要比 long 多，再加上走過去的時間，不然永遠看不到結尾
export const TOGETHER = {
  goodnight: {
    long: 8,
    rounds: [ // 每一句：[第幾秒開始, 到第幾秒, 角色, 說什麼]。一句不要超過八個字，同一時間只有一個人說話
      [[0.4, 1.9, 'big', '今天開心嗎？'], [2.3, 3.4, 'small', '嗯！'], [5.6, 7.4, 'small', '晚安～']],
      [[0.4, 1.9, 'small', '我畫了一隻貓'], [2.3, 3.6, 'big', '明天給我看'], [5.6, 7.4, 'big', '晚安']],
    ],
  },
};
// 開始之後過了 secs 秒：第幾輪 n、演的是 rounds 的第幾個 round（每天起點不同，道具或動作要配合台詞時看它，不要看 n）、
// 這一輪的第幾秒 q、這一輪的台詞
export function roundAt(name, secs, day = 0) {
  const { long, rounds, once } = TOGETHER[name]; if (once && secs >= long) return { n: 0, round: day % rounds.length, q: long, done: true, lines: [] };
  const n = Math.floor(secs / long), round = (n + day) % rounds.length; return { n, round, q: secs - n * long, done: false, lines: rounds[round] ?? [] };
}
