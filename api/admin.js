import { state, mark, remove, json, body, isAdmin, F, redis } from './_lib.js';
export default async function handler(req, res) {
  if (!isAdmin(req)) return json(res, 401, {error: 'key'});
  try {
    if (req.method === 'GET') {
      const s = await state(true);
      return json(res, 200, {entries: s.entries.map(({url, heldAtPost, ...e}) => e).sort((a, b) => b.t - a.t), words: s.words, hold: s.hold});
    }
    const b = body(req), s = await state(true), e = b.id && s.entries.find(x => x.id === b.id);
    switch (b.action) {
      case 'hide': if (e) await mark('hide', e.id, true); break;
      case 'show': if (e) { await mark('hide', e.id, false); if (e.heldAtPost) await mark('ok', e.id, true); } break;
      case 'approve': if (e) await mark('ok', e.id, true); break;
      case 'approveAll': await Promise.all(s.entries.filter(x => x.held).map(x => mark('ok', x.id, true))); break;
      case 'delete': if (e) { await remove(e.id); await mark('hide', e.id, false); await mark('ok', e.id, false); } break;
      case 'hold': await mark('hold', '', !!b.on); break;
      case 'addWord': { const w = String(b.word || '').toLowerCase().replace(/[^a-z0-9@$!]/g, '').slice(0, 30);
        if (w) { await mark('w', w, true); await Promise.all(s.entries.filter(x => !x.hidden && !F.check(x.name, [w])).map(x => mark('hide', x.id, true))); } break; }
      case 'import': {   // one-off: copy the old Blob-store scores in (body.entries from the old /api/admin GET)
        const have = new Set(s.entries.map(x => x.id)), add = (b.entries || []).filter(x => x && x.id && !have.has(x.id));
        if (add.length) await redis([['RPUSH', 'lb:e', ...add.map(x => JSON.stringify({id: x.id, level: x.level, score: +x.score, got: +x.got, total: +x.total, bs: +x.bs, stars: +x.stars, hoover: x.hoover, held: false, name: x.name, t: +x.t}))], ...add.filter(x => x.hidden).map(x => ['SADD', 'lb:hide', x.id])]);
        return json(res, 200, {ok: true, added: add.length}); }
      case 'removeWord': await mark('w', String(b.word || ''), false); break;
      default: return json(res, 400, {error: 'action'});
    }
    return json(res, 200, {ok: true});
  } catch (err) { console.error(err); return json(res, 500, {error: 'server', message: String(err.message || err)}); }
}
