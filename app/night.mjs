/* Night look ("Notte blu", 31 Dec 2026): made from style.css, never written by hand. Every colour rule gets a night twin
   under html[data-theme="dark"], with the light colours moved to deep blue. Small corrections live in src/night-fix.css. */
import fs from 'node:fs'; import postcss from 'postcss';
const N = { page: [16, 20, 29], card: [28, 35, 50], raise: [39, 48, 68], ink: [242, 243, 246], soft: [150, 159, 178], trip: [44, 56, 84], home: [32, 40, 58] };
const hsl = (r, g, b) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; return [h * 60, d, l]; };
const NAMED = { white: [255, 255, 255, 1], black: [0, 0, 0, 1] };
const parse = (c) => { let m; c = c.toLowerCase(); if (NAMED[c]) return NAMED[c]; if (c[0] === '#') { let h = c.slice(1); if (h.length < 6) h = [...h].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).concat(h.length > 6 ? parseInt(h.slice(6, 8), 16) / 255 : 1); } m = c.match(/[\d.]+%?/g); if (!m || m.length < 3) return null; const v = m.map((x) => x.endsWith('%') ? parseFloat(x) / 100 : +x); return [v[0], v[1], v[2], v[3] ?? 1]; };
const out = (c, a) => a >= 1 ? '#' + c.map((x) => Math.round(x).toString(16).padStart(2, '0')).join('') : `rgba(${c.map(Math.round).join(',')},${+a.toFixed(3)})`;
/* role: b = background, t = text or line drawing, l = border, s = shadow */
export function night(col, role, onDark) {
  const p = parse(col); if (!p) return col; const [r, g, b, a] = p, [h, s, l] = hsl(r, g, b); const yellow = h >= 25 && h <= 65, pink = h > 300 || h < 25;
  if (role === 's') return l > .6 ? out([0, 0, 0], a * .25) : out([0, 0, 0], Math.min(Math.max(a, .62), a * 1.6));
  if (role === 'b') {
    if (yellow && s > .12 && l > .5) return col;                        // yellow stays yellow, the only bright thing
    if (l < .3 && s < .16) return a < .9 ? out([4, 6, 12], a) : out(N.ink, a); // black buttons turn white; veils stay dark
    if (l > .97 && s < .06) return out(N.card, a);
    if (l > .9 && s < .035) return out(l > .955 ? N.page : N.raise, a);
    if (l > .78 && pink) return out(l > .945 ? N.home : N.trip, a);
    if (l > .78) return out(N.raise, a);
    if (s < .1 && l > .4) return out([64, 74, 97], a);
    return col;
  }
  if (role === 'l') { if (l > .8 && s < .2) return `rgba(255,255,255,${+(a * .1).toFixed(3)})`; if (l < .3) return out(N.ink, a); return col; }
  if (yellow && s > .12) return col;
  if (l > .93 && s < .1) return onDark ? out(N.page, a) : col;
  if (l < .36) return s > .35 ? out([246, 160, 185], a) : out(N.ink, a);
  if (s < .2 && l <= .75) return out(N.soft, a);
  if (s < .2) return out([84, 94, 116], a);
  if (pink && l < .6) return out([246, 146, 172], a);
  return col;
}
const COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|\bwhite\b|\bblack\b/gi;
const PROP = (p) => /shadow/.test(p) ? 's' : /^border|^outline/.test(p) ? 'l' : /^background|^background-(color|image)/.test(p) ? 'b' : /^(color|fill|stroke|caret-color|-webkit-text-fill-color|text-decoration|text-decoration-color)$/.test(p) ? 't' : null;
const VARS = { '--ink': out(N.ink, 1), '--soft': out(N.soft, 1), '--card': out(N.card, 1), '--bg': out(N.page, 1), '--onink': out(N.page, 1), '--trip': out(N.trip, 1), '--homec': out(N.home, 1), '--tripink': '#B4C1E0', '--tripn': out(N.ink, 1), '--pill': out(N.raise, 1), '--pink': '#8FA9DC', '--ovy': '#FFD54A' };
const D = '[data-theme="dark"]';
const sel = (x) => { x = x.trim(); if (/^:root/.test(x)) return ':root' + D + x.slice(5); if (/^html\b/.test(x)) return 'html' + D + x.slice(4); return D + ' ' + x; };
export function build(css) {
  const root = postcss.parse(css);
  root.walkComments((c) => c.remove());
  root.walkAtRules((a) => { if (/keyframes|font-face|import|charset/.test(a.name)) a.remove(); });
  root.walkRules((r) => {
    const kids = r.nodes.filter((n) => n.type === 'decl'); const bg = kids.find((d) => /^background(-color)?$/.test(d.prop)); let onDark = false;
    if (bg) { const c = bg.value.match(COLOR); if (/var\(--ink\)/.test(bg.value)) onDark = true; else if (c) { const p = parse(c[0]); const [, s, l] = hsl(...p); onDark = l < .3 && s < .16 && p[3] > .9; } }
    let keep = false;
    kids.forEach((d) => {
      if (d.prop.startsWith('--')) { if (/^--(on|mint|mintink|butter|brand|brand2|brand3|face)$/.test(d.prop)) { d.remove(); return; } if (VARS[d.prop]) { d.value = VARS[d.prop]; keep = true; return; } if (COLOR.test(d.value)) { COLOR.lastIndex = 0; d.value = d.value.replace(COLOR, (c) => night(c, 'b')); keep = true; } else if (/var\(|color-mix/.test(d.value)) keep = true; else d.remove(); return; }
      const role = /radius|width|style|spacing|collapse|offset/.test(d.prop) ? null : PROP(d.prop); if (!role) { d.remove(); return; }
      if (role === 'l' && !COLOR.test(d.value) && !/var\(|none|^0|transparent|currentColor/i.test(d.value)) { d.remove(); return; } COLOR.lastIndex = 0;
      if (/^background-(size|position|repeat|clip|origin|attachment|blend-mode)/.test(d.prop)) { d.remove(); return; }
      if (!/url\(/.test(d.value)) d.value = d.value.replace(COLOR, (c) => night(c, role, onDark)); keep = true;
    });
    if (!keep || !r.nodes.length) { r.remove(); return; }
    r.selectors = r.selectors.map(sel);
  });
  root.walkAtRules((a) => { if (a.nodes && !a.nodes.length) a.remove(); });
  return root.toString().replace(/\n\s*\n/g, '\n');
}
const here = new URL('./src/', import.meta.url);
fs.writeFileSync(new URL('night.css', here), '/* made by night.mjs from style.css: do not edit, see night-fix.css */\n' + build(fs.readFileSync(new URL('style.css', here), 'utf8')));
