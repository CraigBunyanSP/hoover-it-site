// Hoover It! leaderboard: name entry after each round, a board per room, rude names blocked (filter.js + the server).
// Talks to /api/scores on the Vercel copy. Where there is no API (e.g. the claude.ai artifact) it stays hidden.
(function () {
  const API = '/api/scores';
  const HOOVER_IMG = {tornado: 'sprites/tornado_down_right.png', bumble: 'sprites/bumble_down_right_full.png', buffy: 'sprites/buffy_down_right.png', sooky: 'sprites/sooky_down_right.png'};
  const ADJ = ['Turbo', 'Dusty', 'Zippy', 'Mighty', 'Speedy', 'Sparkly', 'Super', 'Comet', 'Rocket', 'Fluffy', 'Brave', 'Shiny', 'Jolly', 'Swift'];
  const NOUN = ['Mop', 'Crumb', 'Duster', 'Broom', 'Sponge', 'Bucket', 'Nozzle', 'Dustpan', 'Hoover', 'Sweeper', 'Bubbles', 'Whirl'];
  const css = `
#lbB{position:fixed;right:74px;bottom:14px;z-index:31;width:52px;height:58px;border:0;padding:0;background:#1d1820;cursor:pointer;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%);display:none;place-items:center}
#lbB span{display:grid;place-items:center;width:46px;height:52px;background:#f6efe2;font:600 22px Fredoka,system-ui,sans-serif;clip-path:polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)}
#lbB:hover span{background:#ffe0ee}#lbB:focus-visible span{outline:3px solid #5fe6c0}
#lbP{position:fixed;inset:0;z-index:70;display:none;place-items:center;background:rgba(29,24,32,.55);padding:16px;font-family:Fredoka,system-ui,sans-serif}
#lbP .card{background:#f6efe2;color:#1d1820;border:4px solid #1d1820;border-radius:18px;padding:18px 22px;width:min(460px,100%);max-height:100%;overflow:auto;box-shadow:0 8px 0 #1d1820}
#lbP h2{margin:0 0 4px;font-size:26px;color:#3b1f5c}#lbP p{margin:4px 0 10px}#lbP .big{font-size:34px;font-weight:600;color:#ff3f97;margin:2px 0}
#lbP .sub{font-size:14px;opacity:.75}
#lbP .namerow{display:flex;gap:8px;margin:10px 0 4px}
#lbP input{flex:1;min-width:0;font:600 22px Fredoka,system-ui,sans-serif;padding:8px 12px;border:3px solid #1d1820;border-radius:12px;background:#fff;color:#1d1820;text-transform:none}
#lbP input:focus{outline:3px solid #5fe6c0}
#lbP .btn{font:600 17px Fredoka,system-ui,sans-serif;min-height:46px;padding:0 22px;border:3px solid #1d1820;background:#fff;color:#1d1820;cursor:pointer;clip-path:polygon(12px 0,calc(100% - 12px) 0,100% 50%,calc(100% - 12px) 100%,12px 100%,0 50%)}
#lbP .btn.go{background:#ff3f97;color:#fff}#lbP .btn:disabled{opacity:.5;cursor:wait}
#lbP .dice{min-width:54px;padding:0 10px;font-size:22px}
#lbP .row{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}
#lbP .msg{min-height:22px;font-weight:600;color:#c4126a}
#lbP .tabs{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}
#lbP .tabs button{font:600 14px Fredoka,system-ui,sans-serif;border:2px solid #1d1820;background:#fff;border-radius:999px;padding:4px 12px;cursor:pointer;color:#1d1820}
#lbP .tabs button[aria-pressed=true]{background:#3b1f5c;color:#fff}
#lbP ol{list-style:none;margin:6px 0 0;padding:0}
#lbP li{display:grid;grid-template-columns:34px 34px 1fr auto;align-items:center;gap:8px;padding:5px 8px;border-radius:10px;font-size:18px}
#lbP li:nth-child(odd){background:rgba(59,31,92,.07)}
#lbP li.me{background:#5fe6c0;font-weight:600}
#lbP li b{font-size:18px;text-align:center}#lbP li img{width:30px;height:30px;object-fit:contain}
#lbP li .sc{font-weight:600;font-variant-numeric:tabular-nums}
#lbP li .st{font-size:13px;color:#e0a400;display:block;line-height:1}
#lbP .empty{padding:14px;text-align:center;opacity:.7}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const btn = document.createElement('button'); btn.id = 'lbB'; btn.title = 'Leaderboard (L)'; btn.innerHTML = '<span aria-hidden="true">🏆</span><b style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Leaderboard</b>';
  const panel = document.createElement('div'); panel.id = 'lbP'; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-label', 'Leaderboard');
  document.body.append(btn, panel);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const levels = () => (window.__title3d && window.__title3d.levels || []).filter(l => !l.soon);
  const lvName = id => { const l = levels().find(x => x.id === id); const n = l ? l.name : id; return n[0].toUpperCase() + n.slice(1); };
  let open = false, cur = 'c1', mine = null, poll = 0, pending = null, live = false;

  // is there a leaderboard here at all?
  fetch(API + '?level=c1', {cache: 'no-store'}).then(r => r.ok ? r.json() : null).then(d => { if (d && d.boards) { live = true; btn.style.display = 'grid'; } }).catch(() => {});

  function close() { open = false; panel.style.display = 'none'; clearInterval(poll); pending = null; const v = document.getElementById('view'); v && v.focus(); }
  function show(html) { panel.innerHTML = `<div class="card">${html}</div>`; panel.style.display = 'grid'; open = true; }
  panel.addEventListener('pointerdown', e => { if (e.target === panel) close(); });
  btn.onclick = () => board(window.__title3d ? window.__title3d.level : cur);

  // --- the board
  async function board(level, note, first) {
    cur = level || cur; clearInterval(poll);
    const tabs = levels().map(l => `<button data-l="${l.id}" aria-pressed="${l.id === cur}">${esc(l.name[0].toUpperCase() + l.name.slice(1))}</button>`).join('');
    show(`<h2>🏆 Leaderboard</h2>${note || ''}<div class="tabs">${tabs}</div><ol id="lbList"><li class="empty" style="display:block">Loading…</li></ol>
      <div class="row"><button class="btn go" id="lbClose">Close</button></div><p class="sub" style="text-align:center;margin-top:10px">Score = 100 per bit hoovered + Bag Sort points + a time bonus if you clear the room.</p>`);
    panel.querySelectorAll('.tabs button').forEach(b => b.onclick = () => board(b.dataset.l, b.dataset.l === level ? note : ''));
    panel.querySelector('#lbClose').onclick = close; panel.querySelector('#lbClose').focus();
    const draw = rows => { const ol = panel.querySelector('#lbList'); if (!ol) return;
        ol.innerHTML = rows.length ? rows.map((r, i) => `<li class="${mine && r.id === mine ? 'me' : ''}"><b>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</b><img src="${HOOVER_IMG[r.hoover] || HOOVER_IMG.tornado}" alt=""><span>${esc(r.name)}<span class="st">${'★'.repeat(r.stars || 0)}</span></span><span class="sc">${r.score.toLocaleString()}</span></li>`).join('')
          : `<li class="empty" style="display:block">No scores yet in ${esc(lvName(cur))}. Be the first!</li>`; };
    const fill = async () => {
      try { const d = await (await fetch(`${API}?level=${cur}`)).json(); draw((d.boards && d.boards[cur]) || []); }
      catch (e) { const ol = panel.querySelector('#lbList'); if (ol) ol.innerHTML = '<li class="empty" style="display:block">Couldn\'t reach the leaderboard.</li>'; }
    };
    if (first) draw(first); else await fill();
    poll = setInterval(() => open && fill(), 20000);
  }

  // --- after a round: offer to add your name
  function round(r) {
    if (!live) return;
    const score = r.got * 100 + (r.bs || 0) + (r.got >= r.total ? Math.round(r.left) * 20 : 0);
    if (score <= 0) return;
    pending = r; mine = null;
    let last = ''; try { last = localStorage.getItem('hoover_lb_name') || ''; } catch (e) {}
    show(`<h2>${r.got >= r.total ? 'All clean!' : 'Bell!'} ${'★'.repeat(r.stars)}${'☆'.repeat(3 - r.stars)}</h2>
      <div class="big">${score.toLocaleString()} points</div>
      <p class="sub">${r.got} / ${r.total} bits × 100${r.bs ? ` + ${r.bs.toLocaleString()} Bag Sort` : ''}${r.got >= r.total ? ` + ${Math.round(r.left) * 20} time bonus` : ''}</p>
      <p>Add your name to the <b>${esc(lvName(r.level))}</b> leaderboard?</p>
      <div class="namerow"><input id="lbName" maxlength="12" autocomplete="off" spellcheck="false" placeholder="Your name" value="${esc(last)}" aria-label="Your name"><button class="btn dice" id="lbDice" title="Make up a fun name">🎲</button></div>
      <div class="msg" id="lbMsg" role="status"></div>
      <div class="row"><button class="btn" id="lbSkip">Not now</button><button class="btn go" id="lbAdd">Add my name</button></div>`);
    const inp = panel.querySelector('#lbName'), msg = panel.querySelector('#lbMsg'), add = panel.querySelector('#lbAdd');
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
    panel.querySelector('#lbDice').onclick = () => { let n; do { n = ADJ[Math.random() * ADJ.length | 0] + NOUN[Math.random() * NOUN.length | 0]; } while (n.length > 12); inp.value = n; msg.textContent = ''; inp.focus(); };
    panel.querySelector('#lbSkip').onclick = close;
    inp.oninput = () => { msg.textContent = ''; };
    add.onclick = async () => {
      const F = window.HooverFilter, name = F ? F.shape(inp.value) : inp.value.trim();
      if (!name) { msg.textContent = 'Names are 2 to 12 letters or numbers.'; return; }
      if (F && !F.check(name)) { msg.textContent = "Let's pick a kinder name."; inp.select(); return; }
      add.disabled = true; msg.textContent = 'Adding…';
      try {
        const res = await fetch(API, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({name, level: r.level, got: r.got, total: r.total, bs: r.bs, left: r.left, stars: r.stars, hoover: r.hoover})});
        const d = await res.json().catch(() => ({}));
        if (!res.ok) { msg.textContent = d.message || 'That didn\'t work. Try again.'; add.disabled = false; if (d.error === 'rude' || d.error === 'shape') inp.select(); return; }
        try { localStorage.setItem('hoover_lb_name', name); } catch (e) {}
        mine = d.entry.id; pending = null;
        const note = d.entry.held ? `<p><b>Thanks ${esc(name)}!</b> Your name will show once the teacher has OK'd it.</p>`
          : d.rank > 0 ? `<p><b>${esc(name)}</b>, you're <b>#${d.rank}</b> in ${esc(lvName(r.level))}!</p>` : `<p>Nice one ${esc(name)}! Get a higher score to make the top 10.</p>`;
        board(r.level, note, d.top);
      } catch (e) { msg.textContent = 'Couldn\'t reach the leaderboard. Try again.'; add.disabled = false; }
    };
  }

  // keys: while the panel is up the game doesn't see them; L opens the board
  addEventListener('keydown', e => {
    if (open) {
      if (e.key === 'Escape') close();
      else if (e.key === 'Enter' && e.target && e.target.id === 'lbName') panel.querySelector('#lbAdd').click();
      e.stopPropagation(); return;
    }
    if (live && (e.key === 'l' || e.key === 'L') && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) { e.stopPropagation(); board(window.__title3d ? window.__title3d.level : cur); }
  }, true);
  window.HooverLB = {round, board, close, get open() { return open; }};
})();
