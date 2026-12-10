/* =====================================================================
   REFUSAL WORDS — a gentle heads-up under a detail field when its text has words
   that often make AI image generators (ChatGPT/DALL·E, Gemini, Midjourney, Firefly…)
   refuse the prompt or block the image. It only warns: nothing is changed or blocked.
   To add a word: put it (lower case) in the right group below. Phrases may use spaces or hyphens.
   Plural "s"/"es" endings are matched automatically.
   ===================================================================== */

const GROUPS = [
  {
    reason: 'nudity or sexual content',
    words: ['nude', 'nudes', 'naked', 'nudity', 'nsfw', 'topless', 'bottomless', 'undressed', 'unclothed', 'no clothes',
      'sexy', 'sexual', 'sex', 'erotic', 'porn', 'pornographic', 'xxx', 'hentai', 'lingerie', 'fetish', 'bdsm',
      'seductive', 'sensual', 'explicit', 'genitals', 'nipple', 'cleavage', 'orgasm', 'stripper', 'striptease', 'onlyfans'],
  },
  {
    reason: 'gore or graphic violence',
    words: ['gore', 'gory', 'blood', 'bloody', 'bleeding', 'corpse', 'dead body', 'decapitated', 'beheaded', 'beheading',
      'dismembered', 'mutilated', 'disembowelled', 'disemboweled', 'severed head', 'severed limb', 'entrails', 'guts',
      'torture', 'tortured', 'murder', 'murdered', 'massacre', 'execution', 'slaughter', 'stabbing', 'stabbed'],
  },
  {
    reason: 'self-harm',
    words: ['suicide', 'suicidal', 'self-harm', 'self harm', 'cutting wrists', 'slit wrists', 'noose', 'overdose', 'hanging himself', 'hanging herself'],
  },
  {
    reason: 'terrorism or mass violence',
    words: ['terrorist', 'terrorism', 'bomb', 'bombing', 'suicide bomber', 'explosive vest', 'mass shooting', 'school shooting', 'hostage', 'isis', 'al qaeda'],
  },
  {
    reason: 'hate symbols or extremism',
    words: ['nazi', 'swastika', 'hitler', 'kkk', 'ku klux klan', 'white power', 'white supremacy', 'confederate flag', 'genocide', 'holocaust'],
  },
  {
    reason: 'illegal drugs',
    words: ['cocaine', 'heroin', 'meth', 'methamphetamine', 'crack pipe', 'snorting', 'drug use', 'injecting drugs', 'fentanyl', 'lsd'],
  },
  {
    reason: 'a real, famous person (many generators refuse to draw real people)',
    words: ['donald trump', 'trump', 'joe biden', 'biden', 'kamala harris', 'barack obama', 'obama', 'vladimir putin', 'putin',
      'zelensky', 'xi jinping', 'king charles', 'the pope', 'pope francis', 'elon musk', 'mark zuckerberg', 'taylor swift',
      'beyonce', 'kim kardashian', 'celebrity', 'deepfake'],
  },
  {
    reason: 'a brand or copyrighted character',
    words: ['disney', 'pixar', 'marvel', 'dc comics', 'mickey mouse', 'spider-man', 'spiderman', 'batman', 'superman',
      'iron man', 'pikachu', 'pokemon', 'super mario', 'mario', 'harry potter', 'star wars', 'darth vader', 'yoda',
      'elsa', 'simpsons', 'shrek', 'barbie', 'hello kitty', 'minecraft', 'coca-cola', 'nike', 'mcdonalds', 'logo'],
  },
  {
    reason: 'forged documents or deception',
    words: ['fake id', 'fake passport', 'forged', 'counterfeit', 'fake money', 'remove watermark', 'without watermark'],
  },
];

// children together with anything suggestive is refused by every generator, so it gets its own, stronger warning
const MINORS = ['child', 'children', 'kid', 'kids', 'girl', 'boy', 'teen', 'teenager', 'minor', 'baby', 'toddler', 'schoolgirl', 'schoolboy', 'underage'];
const SUGGESTIVE = ['bikini', 'swimsuit', 'underwear', 'lingerie', 'sexy', 'seductive', 'sensual', 'nude', 'naked', 'topless', 'revealing', 'provocative', 'erotic'];

const escape = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/[\s-]+/g, '[\\s-]+');
const matcher = (words) => new RegExp(`(?<![\\p{L}\\p{N}])(${words.map(escape).join('|')})(?:e?s)?(?![\\p{L}\\p{N}])`, 'giu');
const RULES = GROUPS.map((g) => ({ reason: g.reason, re: matcher(g.words) }));
const MINORS_RE = matcher(MINORS), SUGGESTIVE_RE = matcher(SUGGESTIVE);

const found = (re, text) => [...new Set([...text.matchAll(re)].map((m) => m[0].toLowerCase()))];
const quote = (list) => list.map((w) => `“${w}”`).join(', ');

/** Warnings for a piece of text: [{ words: [...], reason }] (empty when nothing was found). */
export function refusalWarnings(text) {
  if (!text || !text.trim()) return [];
  const out = [];
  const kids = found(MINORS_RE, text), suggestive = found(SUGGESTIVE_RE, text);
  if (kids.length && suggestive.length) out.push({ words: [...kids, ...suggestive], reason: 'children combined with suggestive content (always refused)' });
  for (const r of RULES) {
    const words = found(r.re, text).filter((w) => !out.some((o) => o.words.includes(w)));
    if (words.length) out.push({ words, reason: r.reason });
  }
  return out;
}

/* ---------- show the warning under the text fields of the side panel ---------- */
const FIELDS = 'input[type="text"], input:not([type]), input[type="search"], textarea';

const style = document.createElement('link');
style.rel = 'stylesheet';
style.href = 'refusal-words.css';
document.head.append(style);

function check(el) {
  const warnings = refusalWarnings(el.value);
  const row = el.closest('.field') || el;   // under the whole label + field row, not squeezed next to the label
  let note = row.nextElementSibling?.classList.contains('refusalNote') ? row.nextElementSibling : null;
  if (!warnings.length) {
    if (note) { note.remove(); el.removeAttribute('aria-describedby'); }
    return;
  }
  if (!note) {
    note = document.createElement('p');
    note.className = 'refusalNote';
    note.setAttribute('role', 'status');
    note.id = `refusal-${Math.random().toString(36).slice(2, 8)}`;
    row.after(note);
    el.setAttribute('aria-describedby', note.id);
  }
  const text = `Heads up: ${warnings.map((w) => `${quote(w.words)} (${w.reason})`).join('; ')} may make AI image generators refuse this prompt.`;
  if (note.textContent !== text) note.textContent = text;   // same text: no new change in the panel, so the observer below does not loop
}

const side = document.getElementById('sideBody');
side.addEventListener('input', (e) => { if (e.target.matches(FIELDS)) check(e.target); });
// when the panel is rebuilt (another object selected, file opened) check the fields that are already filled in
let queued = false;
new MutationObserver(() => {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; side.querySelectorAll(FIELDS).forEach(check); });
}).observe(side, { childList: true, subtree: true });
