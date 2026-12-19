import { state, addEntry, board, json, body, F, LEVELS } from './_lib.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const s = await state();
      const level = LEVELS.includes(req.query.level) ? req.query.level : null;
      const out = {};
      for (const l of level ? [level] : LEVELS) out[l] = board(s.entries, l, 10);
      return json(res, 200, {boards: out, hold: s.hold}, 'public, max-age=0, s-maxage=5, stale-while-revalidate=20');
    }
    if (req.method !== 'POST') return json(res, 405, {error: 'method'});
    const b = body(req);
    const name = F.shape(b.name);
    if (!name) return json(res, 400, {error: 'shape', message: 'Names are 2 to 12 letters or numbers.'});
    if (!LEVELS.includes(b.level)) return json(res, 400, {error: 'level'});
    const int = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(+v || 0)));
    const total = int(b.total, 1, 400), got = int(b.got, 0, total), bs = int(b.bs, 0, 20000), left = int(b.left, 0, 90), stars = int(b.stars, 0, 3);
    const score = got * 100 + bs + (got >= total ? left * 20 : 0);
    const hoover = ['tornado', 'bumble', 'buffy', 'sooky', 'picker', 'pickerm'].includes(b.hoover) ? b.hoover : 'tornado';
    const s = await state();
    if (!F.check(name, s.words)) return json(res, 400, {error: 'rude', message: "Let's pick a kinder name."});
    const e = {id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7), level: b.level, name, score, got, total, bs, stars, hoover, held: !!s.hold, hidden: false, t: Date.now()};
    for (let i = 0; ; i++) { try { await addEntry(e); break; } catch (err) { if (i >= 3) throw err; await new Promise(r => setTimeout(r, 300 * (i + 1))); } }
    const top = board(s.entries.concat([e]), b.level, 10), rank = top.findIndex(x => x.id === e.id);
    return json(res, 200, {entry: {id: e.id, name, score, held: e.held}, rank: rank + 1, top});
  } catch (e) { console.error(e); return json(res, 500, {error: 'server', message: 'The leaderboard is having a nap. Try again.'}); }
}
