import '../filter.js';
export const F = globalThis.HooverFilter;
export const LEVELS = ['c1', 'c2', 'c3', 'c4', 'hall', 'playground'];

// Leaderboard data lives in Upstash Redis (free plan, via the Vercel Marketplace), not the Blob file store,
// whose free plan allows only 2,000 uploads/listings a month (Craig 2026-12-19).
//   lb:e     list of JSON entries {id, level, score, got, total, bs, stars, hoover, held, name, t}
//   lb:hide  lb:ok  lb:del   sets of entry ids        lb:w  set of extra blocked words        lb:hold  "1" when holding new names
const R_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const R_TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
export async function redis(cmds) {   // pipeline: [[cmd, ...args], ...] -> results
  if (!R_URL || !R_TOK) throw new Error('No Redis database connected');
  const r = await fetch(R_URL.replace(/\/$/, '') + '/pipeline', {method: 'POST', headers: {Authorization: 'Bearer ' + R_TOK, 'content-type': 'application/json'}, body: JSON.stringify(cmds)});
  if (!r.ok) throw new Error('Redis HTTP ' + r.status);
  const out = await r.json(); for (const o of out) if (o.error) throw new Error(o.error);
  return out.map(o => o.result);
}
let cache = null;
export async function state(fresh) {
  if (!fresh && cache && Date.now() - cache.t < 3000) return cache.s;
  const [raw, hideA, okA, delA, words, hold] = await redis([['LRANGE', 'lb:e', '0', '-1'], ['SMEMBERS', 'lb:hide'], ['SMEMBERS', 'lb:ok'], ['SMEMBERS', 'lb:del'], ['SMEMBERS', 'lb:w'], ['GET', 'lb:hold']]);
  const hide = new Set(hideA), ok = new Set(okA), del = new Set(delA), entries = [];
  for (const j of raw || []) { try { const e = JSON.parse(j); if (del.has(e.id)) continue; e.heldAtPost = !!e.held; e.url = e.id; entries.push(e); } catch (err) {} }
  for (const e of entries) { e.hidden = hide.has(e.id); e.held = e.heldAtPost && !ok.has(e.id); }
  const s = {entries, words: words || [], hold: hold === '1', hide, ok};
  cache = {t: Date.now(), s}; return s;
}
export async function addEntry(e) {
  const {id, level, score, got, total, bs, stars, hoover, held, name, t} = e;
  await redis([['RPUSH', 'lb:e', JSON.stringify({id, level, score, got, total, bs, stars, hoover, held: !!held, name, t})]]); cache = null;
}
export async function mark(kind, id, on) {   // kind: hide | ok | hold | w
  if (kind === 'hold') await redis([on ? ['SET', 'lb:hold', '1'] : ['DEL', 'lb:hold']]);
  else await redis([[on ? 'SADD' : 'SREM', 'lb:' + kind, String(id)]]);
  cache = null;
}
export async function remove(id) { await redis([['SADD', 'lb:del', String(id)]]); cache = null; }

export function isAdmin(req) {
  const k = req.headers['x-admin-key'] || '';
  return !!process.env.ADMIN_KEY && k.length === process.env.ADMIN_KEY.length && k === process.env.ADMIN_KEY;
}
export function json(res, code, body, cache) { res.status(code).setHeader('Cache-Control', cache || 'no-store'); res.json(body); }
export function body(req) { return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); }
// one line per name per room, best score, visible only
export function board(entries, level, n = 10) {
  const best = new Map();
  for (const e of entries) {
    if (e.level !== level || e.hidden || e.held) continue;
    const k = e.name.toLowerCase(); const b = best.get(k);
    if (!b || e.score > b.score) best.set(k, e);
  }
  return [...best.values()].sort((a, b) => b.score - a.score || a.t - b.t).slice(0, n)
    .map(e => ({id: e.id, name: e.name, score: e.score, stars: e.stars, hoover: e.hoover}));
}
