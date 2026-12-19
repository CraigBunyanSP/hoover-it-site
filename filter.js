// Rude-name filter, shared by the server (api/_lib.js) and the game page (instant feedback).
// It is deliberately strict: a false alarm only means "pick another name".
(function (root) {
  const LEET = {'0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g', '2': 'z', '6': 'g', '+': 't', '€': 'e', '£': 'l'};
  // anywhere inside the name, even with spaces, dots or repeated letters removed
  const SUB = ['fuck', 'fuk', 'fck', 'fcuk', 'phuck', 'phuk', 'fook', 'shit', 'shite', 'sht', 'cunt', 'kunt', 'bitch', 'biatch', 'bastard', 'wank', 'twat', 'nigg', 'nigga', 'niga', 'negro', 'fagot', 'faggot', 'slut', 'whore', 'dick', 'cock', 'penis', 'vagina', 'pussy', 'bollock', 'bolock', 'arse', 'asshole', 'piss', 'prick', 'tosser', 'bellend', 'minge', 'minger', 'bawbag', 'jobby', 'jobbie', 'boaby', 'fanny', 'dildo', 'porn', 'sexy', 'boob', 'titties', 'tits', 'nazi', 'hitler', 'retard', 'spastic', 'spaz', 'paki', 'chink', 'lesbo', 'poop', 'fart', 'turd', 'knob', 'suck', 'stupid', 'idiot', 'loser', 'stinky', 'smelly', 'ugly', 'hate', 'kill', 'scrotum', 'testicle', 'nipple', 'anus', 'anal', 'semen', 'sperm', 'orgasm', 'horny', 'naked', 'nude', 'bugger', 'bloody', 'wtf', 'stfu', 'kys', 'jizz', 'cum', 'skank', 'thot', 'pedo', 'paedo', 'nonce', 'isis', 'terror', 'bomb'];
  // only as a whole word (so Bumble, Cassie, Class and Hello are fine)
  const WORD = ['ass', 'bum', 'bums', 'butt', 'butts', 'poo', 'poos', 'pooh', 'pee', 'wee', 'willy', 'willie', 'crap', 'damn', 'hell', 'gay', 'homo', 'hoe', 'ho', 'nob', 'fat', 'dumb', 'rape', 'sex', 'tit', 'fag', 'fud', 'die', 'dead', 'puke', 'vomit', 'sick', 'kys', 'cum', 'jew', 'muslim', 'god'];
  const stretch = w => new RegExp(w.split('').map(c => c + '+').join(''));   // fuuuck, poooop, asssss
  function clean(raw) {
    let s = String(raw || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return s.split('').map(c => LEET[c] || c).join('');
  }
  function check(raw, extra) {
    const words = (extra || []).map(w => clean(w).replace(/[^a-z]/g, '')).filter(Boolean);
    const s = clean(raw), flat = s.replace(/[^a-z]/g, '');
    const toks = s.split(/[^a-z]+/).filter(Boolean);
    for (const w of SUB.concat(words)) if (stretch(w).test(flat)) return false;
    for (const w of WORD) { const re = new RegExp('^' + stretch(w).source + '$'); if (re.test(flat) || toks.some(t => re.test(t))) return false; }
    return true;
  }
  function shape(raw) {   // tidy spacing; null if the name breaks the simple rules
    const n = String(raw || '').replace(/\s+/g, ' ').trim();
    if (n.length < 2 || n.length > 12) return null;
    if (!/^[A-Za-z0-9 '\-]+$/.test(n)) return null;
    if (/\d{4,}/.test(n)) return null;   // no phone numbers
    if (!/[A-Za-z]/.test(n)) return null;
    return n;
  }
  const api = {check, shape};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.HooverFilter = api;
})(typeof window !== 'undefined' ? window : globalThis);
