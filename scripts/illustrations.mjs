#!/usr/bin/env node
/**
 * Génère toutes les illustrations originales (SVG vectoriels, aucune photographie)
 * + le registre data/illustrations.json (ALT et légendes) + favicons et images Open Graph (si rsvg-convert/ImageMagick sont présents).
 *   node scripts/illustrations.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'public/illustrations');
fs.mkdirSync(path.join(OUT, 'og'), { recursive: true });
fs.mkdirSync(path.join(ROOT, 'public/favicon'), { recursive: true });

const C = { bg: '#f6f1e4', bg2: '#ece3cb', ink: '#1d3b2b', g1: '#2c6a44', g2: '#4a8a55', g3: '#7fae6d', g4: '#b8d49c', red: '#a8322d', red2: '#c7463b', pink: '#e8a79b', brown: '#6b4f3a', peat: '#5a4330', peat2: '#7a5c43', tan: '#d9c7a0', white: '#fffdf6', water: '#7fbdd4', water2: '#c4e2ec', yellow: '#e0a100', grey: '#b9b7ad', plastic: '#3d5446', violet: '#8a58a6' };
let seed = 7;
const rnd = () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n) => Math.round(n * 10) / 10;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const T = (x, y, s, o = {}) => `<text x="${f(x)}" y="${f(y)}" font-family="${o.serif ? "Georgia,'Times New Roman',serif" : "system-ui,'Segoe UI',Arial,sans-serif"}" font-size="${o.size || 15}" font-weight="${o.bold ? 700 : 400}" ${o.italic ? 'font-style="italic"' : ''} fill="${o.fill || C.ink}" text-anchor="${o.anchor || 'middle'}">${esc(s)}</text>`;
const wrap = (s, n) => { const w = s.split(' '); const L = []; let c = ''; for (const x of w) { if ((c + ' ' + x).trim().length > n) { L.push(c.trim()); c = x; } else c += ' ' + x; } if (c.trim()) L.push(c.trim()); return L; };
const TL = (x, y, s, n, o = {}) => wrap(s, n).map((l, i) => T(x, y + i * (o.lh || (o.size || 14) * 1.3), l, o)).join('');
const svg = (w, h, body, defs = '') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img"><defs>${defs}<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf8ee"/><stop offset="1" stop-color="${C.bg2}"/></linearGradient><linearGradient id="trapin" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d95b4a"/><stop offset="1" stop-color="#8f2420"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#bg)"/>${body}</svg>`;
const G = (tr, inner) => `<g transform="${tr}">${inner}</g>`;
const line = (x1, y1, x2, y2, o = {}) => `<path d="M${f(x1)} ${f(y1)}L${f(x2)} ${f(y2)}" stroke="${o.c || C.ink}" stroke-width="${o.w || 1.3}" fill="none" stroke-linecap="round" ${o.dash ? 'stroke-dasharray="4 4"' : ''}/>`;
const label = (x, y, tx, ty, text, o = {}) => line(x, y, tx, ty, { c: C.brown, w: 1.2 }) + `<circle cx="${f(x)}" cy="${f(y)}" r="3" fill="${C.red}"/>` + T(tx + (o.dx ?? 0), ty + (o.dy ?? 4), text, { size: 14, anchor: o.anchor || 'middle', fill: o.fill || C.ink, bold: true });

/* ───── Plantes ───── */
function trapAt(open = true, rx = 30, ry = 17) {
  const g = 1.6; let s = '';
  const teeth = (sign) => { let t = ''; for (let a = 12; a <= 168; a += 12) { const r = a * Math.PI / 180; const px = rx * Math.cos(r), py = sign * (g + ry * Math.sin(r)); const nx = Math.cos(r) / rx, ny = sign * Math.sin(r) / ry; const n = Math.hypot(nx, ny); t += `M${f(px)} ${f(py)}l${f(nx / n * 7)} ${f(ny / n * 7)}`; } return `<path d="${t}" stroke="${C.g1}" stroke-width="1.5" stroke-linecap="round" fill="none"/>`; };
  if (!open) {
    return `<path d="M${-rx} 0A${rx} ${ry * .8} 0 0 1 ${rx} 0A${rx} ${ry * .8} 0 0 1 ${-rx} 0Z" fill="${C.g3}" stroke="${C.ink}" stroke-width="1.2"/>` + `<path d="M${-rx} 0q${rx / 4} -5 ${rx / 2} 0t${rx / 2} 0t${rx / 2} 0t${rx / 2} 0" stroke="${C.g1}" stroke-width="2" fill="none"/>` + `<path d="M${-rx + 6} 0A${rx} ${ry * .8} 0 0 0 ${rx - 6} 0" fill="none" stroke="${C.g1}" stroke-width=".8" opacity=".5"/>`;
  }
  s += `<path d="M${-rx} ${-g}A${rx} ${ry} 0 0 1 ${rx} ${-g}Z" fill="${C.g3}" stroke="${C.ink}" stroke-width="1.2"/><path d="M${-rx} ${g}A${rx} ${ry} 0 0 0 ${rx} ${g}Z" fill="${C.g3}" stroke="${C.ink}" stroke-width="1.2"/>`;
  s += `<path d="M${-rx * .8} ${-g}A${rx * .8} ${ry * .78} 0 0 1 ${rx * .8} ${-g}Z" fill="url(#trapin)"/><path d="M${-rx * .8} ${g}A${rx * .8} ${ry * .78} 0 0 0 ${rx * .8} ${g}Z" fill="url(#trapin)"/>`;
  s += teeth(-1) + teeth(1);
  s += `<path d="M${-rx} 0H${rx}" stroke="${C.ink}" stroke-width="1.3"/>` + [-8, 2, 12].map((x) => `<path d="M${x} ${-g - 3}v-6M${x} ${g + 3}v6" stroke="#f3d6ce" stroke-width="1.5" stroke-linecap="round"/>`).join('');
  return s;
}
function dionee(cx, cy, s = 1, n = 7, closedIdx = [2]) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const a = -168 + i * (156 / (n - 1)); const L = 52 + 28 * rnd(); const rxx = 28;
    const leaf = `<path d="M0 -2C${L * .3} -10 ${L * .7} -9 ${L} -4L${L} 4C${L * .7} 9 ${L * .3} 10 0 2Z" fill="${C.g2}" stroke="${C.ink}" stroke-width="1.1"/>` + G(`translate(${L + rxx - 2} 0) scale(.95)`, trapAt(!closedIdx.includes(i), rxx, 16));
    out += G(`rotate(${f(a)})`, leaf);
  }
  return G(`translate(${cx} ${cy}) scale(${s})`, out + `<ellipse cx="0" cy="3" rx="13" ry="7" fill="${C.g1}"/>`);
}
function pitcher(h, w, o = {}) {
  const top = -h, col = o.col || '#78a85f', hood = o.hood || '#8dbb70', ve = o.vein || C.red;
  let s = `<path d="M-6 0C-9 ${-h * .35} ${-w * .6} ${-h * .7} ${-w / 2} ${top}L${w / 2} ${top}C${w * .6} ${-h * .7} 9 ${-h * .35} 6 0Z" fill="${col}" stroke="${C.ink}" stroke-width="1.2"/>`;
  for (let i = -2; i <= 2; i++) s += `<path d="M${f(i * w / 6)} ${top + 4}C${f(i * w / 8)} ${-h * .6} ${f(i * 2)} ${-h * .3} ${f(i * 1.2)} -8" stroke="${ve}" stroke-width="1.1" fill="none" opacity=".75"/>`;
  s += `<ellipse cx="0" cy="${top}" rx="${w / 2}" ry="5.5" fill="#2b3f25" stroke="${C.ink}" stroke-width="1"/>`;
  s += `<path d="M${-w / 2} ${top}C${-w / 2 - 8} ${top - 34} ${w / 2 + 12} ${top - 44} ${w / 2 + 5} ${top - 4}C${w / 4} ${top - 18} ${-w / 4} ${top - 16} ${-w / 2} ${top}Z" fill="${hood}" stroke="${C.ink}" stroke-width="1.2"/>`;
  for (let i = -2; i <= 2; i++) s += `<path d="M${f(i * 4 + w * .1)} ${top - 5}q${f(i * 2)} -12 ${f(i * 3 + 6)} -20" stroke="${ve}" stroke-width=".9" fill="none" opacity=".7"/>`;
  return s;
}
function sarracenia(cx, cy, s = 1) {
  const items = [[-48, 140, 30, 'rotate(-6)', { col: '#79a95d' }], [-4, 190, 34, 'rotate(2)', { col: '#c9d99a', hood: '#e9efc9', vein: C.red }], [46, 120, 28, 'rotate(8)', { col: '#8cb56a' }], [-90, 90, 24, 'rotate(-12)', { col: '#86b068' }]];
  return G(`translate(${cx} ${cy}) scale(${s})`, items.map(([x, h, w, r, o]) => G(`translate(${x} 0) ${r}`, pitcher(h, w, o))).join('') + `<ellipse cx="0" cy="3" rx="70" ry="8" fill="${C.peat}"/>`);
}
function droseraLeaf(len) {
  let s = `<path d="M0 0C${len * .3} -5 ${len * .7} -5 ${len} 0C${len * .7} 5 ${len * .3} 5 0 0Z" fill="#89b873" stroke="${C.ink}" stroke-width="1"/>`;
  const N = Math.round(len / 7);
  for (let k = 1; k < N; k++) { const x = k / N * len * .96, w = 3.5 * Math.sin(Math.PI * k / N) + 1; for (const sg of [-1, 1]) { const y2 = sg * (w + 6); s += `<path d="M${f(x)} ${f(sg * w)}L${f(x + 1)} ${f(y2)}" stroke="#b05a4c" stroke-width=".9"/><circle cx="${f(x + 1)}" cy="${f(y2 + sg * 1)}" r="2" fill="${C.red2}"/><circle cx="${f(x + .4)}" cy="${f(y2 + sg * .2)}" r=".7" fill="#ffe3dc"/>`; } }
  return s;
}
function drosera(cx, cy, s = 1) {
  let o = ''; const angs = [-160, -138, -115, -92, -70, -48, -26];
  angs.forEach((a, i) => { const L = 85 + 25 * rnd(); o += G(`rotate(${a})`, G('rotate(' + (a < -90 ? 8 : -8) + ')', droseraLeaf(L))); });
  return G(`translate(${cx} ${cy}) scale(${s})`, o + `<ellipse cx="0" cy="3" rx="14" ry="7" fill="${C.g1}"/>`);
}
function nepenthes(cx, cy, s = 1, withLeaf = true) {
  let o = '';
  if (withLeaf) o += `<path d="M-40 -92C-80 -125 -150 -118 -200 -80C-150 -96 -90 -90 -40 -92Z" fill="${C.g2}" stroke="${C.ink}" stroke-width="1.2"/><path d="M-40 -92C-90 -100 -150 -98 -196 -82" stroke="${C.g1}" stroke-width="1.4" fill="none"/>`;
  o += `<path d="M6 -22C10 -52 -22 -70 -40 -92" stroke="${C.g1}" stroke-width="2.2" fill="none"/>`;
  o += `<path d="M-18 0C-34 20 -35 62 -21 85C-10 99 10 99 21 85C35 62 34 20 18 0Z" fill="#cbdc9d" stroke="${C.ink}" stroke-width="1.3"/>`;
  for (let i = 0; i < 26; i++) { const x = (rnd() - .5) * 46, y = 14 + rnd() * 75; if (Math.abs(x) < 33 - Math.abs(y - 50) * .25) o += `<circle cx="${f(x)}" cy="${f(y)}" r="${f(1 + rnd() * 1.6)}" fill="${C.red}" opacity=".6"/>`; }
  o += `<ellipse cx="0" cy="0" rx="20" ry="6.5" fill="${C.red}" stroke="${C.ink}" stroke-width="1.1"/><ellipse cx="0" cy="-.5" rx="15" ry="3.8" fill="#2b3f25"/>`;
  for (let a = 0; a < 360; a += 24) { const r = a * Math.PI / 180; o += `<path d="M${f(Math.cos(r) * 17)} ${f(Math.sin(r) * 5)}l${f(Math.cos(r) * 4)} ${f(Math.sin(r) * 1.4)}" stroke="#e7b2a8" stroke-width="1"/>`; }
  o += `<ellipse cx="9" cy="-16" rx="17" ry="9" transform="rotate(-24 9 -16)" fill="${C.g2}" stroke="${C.ink}" stroke-width="1.2"/>`;
  return G(`translate(${cx} ${cy}) scale(${s})`, o);
}
function pinguicula(cx, cy, s = 1, flower = true) {
  let o = '';
  if (flower) o += `<path d="M6 0C8 -40 14 -70 12 -100" stroke="${C.g1}" stroke-width="2" fill="none"/><g transform="translate(12 -104)">${[-70, -35, 0, 35, 70].map((a) => `<ellipse cx="0" cy="-9" rx="7" ry="11" transform="rotate(${a})" fill="${C.violet}" stroke="#5d3873" stroke-width=".8"/>`).join('')}<circle r="3.5" fill="#f3e6a4"/><path d="M0 4q-6 18 -16 22" stroke="${C.violet}" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
  for (let i = 0; i < 9; i++) { const a = i * 40 + 10; o += G(`rotate(${a}) scale(1 .38)`, `<ellipse cx="30" cy="0" rx="32" ry="13" fill="#b9d49a" stroke="${C.ink}" stroke-width="1.3"/>` + [0, 1, 2, 3, 4].map((k) => `<circle cx="${14 + k * 9}" cy="${(k % 2 ? 4 : -4)}" r="1.6" fill="#f0fbd8" opacity=".9"/>`).join('')); }
  return G(`translate(${cx} ${cy}) scale(${s})`, o);
}
function cephalotus(cx, cy, s = 1) {
  let o = '';
  [[-34, 0, 38], [8, 4, 46], [44, 0, 34]].forEach(([x, y, h]) => { o += G(`translate(${x} ${y})`, `<path d="M-14 0C-20 -${h * .5} -17 -${h * .9} -12 -${h}L12 -${h}C17 -${h * .9} 20 -${h * .5} 14 0Z" fill="#a7c284" stroke="${C.ink}" stroke-width="1.2"/>` + [-8, 0, 8].map((q) => `<path d="M${q} -${h - 4}V-4" stroke="${C.red}" stroke-width="2" opacity=".7"/>`).join('') + `<ellipse cx="0" cy="-${h}" rx="13" ry="4.5" fill="#2b3f25"/><path d="M-14 -${h}C-8 -${h + 20} 10 -${h + 22} 15 -${h + 2}Z" fill="${C.g2}" stroke="${C.ink}" stroke-width="1.2"/>`); });
  o += `<path d="M-60 2C-50 -14 -30 -12 -20 2M30 2C42 -16 60 -12 70 2" stroke="${C.g2}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  return G(`translate(${cx} ${cy}) scale(${s})`, o);
}
function heliamphora(cx, cy, s = 1) {
  let o = '';
  [[-40, 120, 'rotate(-5)'], [4, 150, 'rotate(2)'], [46, 105, 'rotate(8)']].forEach(([x, h, r]) => {
    o += G(`translate(${x} 0) ${r}`, `<path d="M-5 0C-8 -${h * .4} -26 -${h * .75} -28 -${h}L28 -${h}C26 -${h * .75} 8 -${h * .4} 5 0Z" fill="#9cc47c" stroke="${C.ink}" stroke-width="1.2"/><path d="M-20 -${h - 6}C-10 -${h * .6} -3 -${h * .3} 0 -6M18 -${h - 6}C10 -${h * .6} 4 -${h * .3} 1 -6" stroke="${C.red}" stroke-width="1.6" fill="none" opacity=".7"/><ellipse cx="0" cy="-${h}" rx="28" ry="6" fill="#2b3f25" stroke="${C.ink}" stroke-width="1"/><ellipse cx="2" cy="-${h + 8}" rx="9" ry="6" fill="${C.red2}" stroke="${C.ink}" stroke-width="1"/>`);
  });
  return G(`translate(${cx} ${cy}) scale(${s})`, o);
}
function darlingtonia(cx, cy, s = 1) {
  return G(`translate(${cx} ${cy}) scale(${s})`, `<path d="M-6 0C-12 -50 -2 -90 4 -118C16 -140 24 -116 8 -104C-4 -96 6 -70 8 0Z" fill="#a7c97f" stroke="${C.ink}" stroke-width="1.2"/><path d="M4 -118C-14 -134 -10 -158 8 -160C30 -160 36 -130 22 -112Z" fill="#c6dd9a" stroke="${C.ink}" stroke-width="1.2"/><path d="M14 -112C20 -102 26 -96 20 -86M10 -108C8 -98 8 -92 14 -84" stroke="${C.red}" stroke-width="2.2" fill="none"/>`);
}
function utricularia(cx, cy, s = 1) {
  let o = ''; [-20, 0, 22].forEach((x, i) => { o += `<path d="M${x} 0C${x + 2} -30 ${x - 2} -50 ${x + 3} ${-70 - i * 8}" stroke="${C.g1}" stroke-width="1.6" fill="none"/><g transform="translate(${x + 3} ${-74 - i * 8})"><ellipse cx="0" cy="-4" rx="9" ry="6" fill="${C.violet}" stroke="#5d3873" stroke-width=".8"/><ellipse cx="-3" cy="2" rx="6" ry="4.5" fill="#a77cc0"/><path d="M0 4q-6 8 -8 14" stroke="${C.violet}" stroke-width="2.2" fill="none"/></g>`; });
  o += [-30, -14, 4, 18, 32].map((x) => `<ellipse cx="${x}" cy="2" rx="9" ry="3" fill="${C.g3}" stroke="${C.ink}" stroke-width=".8" transform="rotate(${x * 1.2} ${x} 2)"/>`).join('');
  return G(`translate(${cx} ${cy}) scale(${s})`, o);
}
function drosophyllum(cx, cy, s = 1) {
  let o = ''; for (let i = 0; i < 9; i++) { const a = -150 + i * 15, L = 70 + rnd() * 20; o += G(`rotate(${a})`, `<path d="M0 0Q${L / 2} -6 ${L} -2" stroke="${C.g2}" stroke-width="3" fill="none" stroke-linecap="round"/>` + Array.from({ length: 9 }, (_, k) => `<circle cx="${f(8 + k * (L - 10) / 9)}" cy="${f(-3 - (k % 2) * 3)}" r="1.8" fill="${C.red2}"/>`).join('')); }
  return G(`translate(${cx} ${cy}) scale(${s})`, o + `<ellipse cx="0" cy="3" rx="10" ry="5" fill="${C.peat2}"/>`);
}
function potSection(x, y, w, h, o = {}) {
  const bw = w * .74; let s = '';
  s += `<path d="M${x} ${y}L${x + (w - bw) / 2} ${y + h}H${x + w - (w - bw) / 2}L${x + w} ${y}Z" fill="${o.col || C.plastic}" stroke="${C.ink}" stroke-width="1.5"/>`;
  const inset = 7; s += `<path d="M${x + inset} ${y + 9}L${x + (w - bw) / 2 + inset} ${y + h - inset}H${x + w - (w - bw) / 2 - inset}L${x + w - inset} ${y + 9}Z" fill="${C.peat}"/>`;
  for (let i = 0; i < 60; i++) { const px = x + 12 + rnd() * (w - 24), py = y + 12 + rnd() * (h - 26); const edge = (w - bw) / 2 * ((py - y) / h) + inset; if (px > x + edge + 2 && px < x + w - edge - 2) s += `<circle cx="${f(px)}" cy="${f(py)}" r="${f(1.3 + rnd() * 2)}" fill="${rnd() > .45 ? '#f4efe0' : '#8a6b4d'}"/>`; }
  s += `<rect x="${x - 6}" y="${y - 8}" width="${w + 12}" height="11" rx="4" fill="${o.col || C.plastic}" stroke="${C.ink}" stroke-width="1.5"/>`;
  for (const d of [.3, .5, .7]) s += `<rect x="${f(x + w * d - 3)}" y="${y + h - 3}" width="6" height="3" fill="${C.bg}"/>`;
  if (o.roots) for (let i = 0; i < 7; i++) { const rx = x + w * (.3 + i * .07); s += `<path d="M${f(rx)} ${y + 12}C${f(rx + (i % 2 ? 9 : -9))} ${y + h * .4} ${f(rx - (i % 2 ? 7 : -7))} ${y + h * .7} ${f(rx + (i - 3) * 3)} ${y + h - 8}" stroke="#efe6cc" stroke-width="2" fill="none" stroke-linecap="round"/>`; }
  return s;
}
function pot(x, y, w, h, col = C.plastic) { const bw = w * .76; return `<path d="M${x} ${y}L${x + (w - bw) / 2} ${y + h}H${x + w - (w - bw) / 2}L${x + w} ${y}Z" fill="${col}" stroke="${C.ink}" stroke-width="1.5"/><rect x="${x - 5}" y="${y - 8}" width="${w + 10}" height="11" rx="4" fill="${col}" stroke="${C.ink}" stroke-width="1.5"/><ellipse cx="${x + w / 2}" cy="${y - 2}" rx="${w / 2 - 3}" ry="4" fill="${C.peat}"/>`; }
function saucer(x, y, w, water = 0) { return `<path d="M${x} ${y}L${x + 10} ${y + 22}H${x + w - 10}L${x + w} ${y}Z" fill="${C.grey}" stroke="${C.ink}" stroke-width="1.5"/>` + (water ? `<path d="M${x + 4} ${y + 22 - water}L${x + 12} ${y + 20}H${x + w - 12}L${x + w - 4} ${y + 22 - water}Z" fill="${C.water}" opacity=".85"/>` : ''); }
function drop(x, y, s = 1, c = C.water) { return `<path d="M${x} ${y}C${x - 7 * s} ${y + 10 * s} ${x - 7 * s} ${y + 18 * s} ${x} ${y + 18 * s}C${x + 7 * s} ${y + 18 * s} ${x + 7 * s} ${y + 10 * s} ${x} ${y}Z" fill="${c}" stroke="#4a8fa8" stroke-width="1"/>`; }
function bog(w, y, h) { let s = `<rect x="0" y="${y}" width="${w}" height="${h}" fill="${C.peat}"/>`; for (let x = 0; x < w; x += 22) s += `<ellipse cx="${x + rnd() * 10}" cy="${y + 1}" rx="${14 + rnd() * 8}" ry="${5 + rnd() * 3}" fill="${rnd() > .5 ? '#9db55f' : '#7da255'}"/>`; for (let i = 0; i < 70; i++) s += `<circle cx="${f(rnd() * w)}" cy="${f(y + 12 + rnd() * (h - 14))}" r="${f(1 + rnd() * 1.8)}" fill="${rnd() > .5 ? C.peat2 : '#46341f'}"/>`; return s; }
const sun = (x, y, r = 34) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#f2cf63" opacity=".9"/>` + Array.from({ length: 12 }, (_, i) => { const a = i * 30 * Math.PI / 180; return `<path d="M${f(x + Math.cos(a) * (r + 6))} ${f(y + Math.sin(a) * (r + 6))}L${f(x + Math.cos(a) * (r + 15))} ${f(y + Math.sin(a) * (r + 15))}" stroke="#e0a100" stroke-width="3" stroke-linecap="round"/>`; }).join('');
const check = (x, y, c = '#2e8b57') => `<circle cx="${x}" cy="${y}" r="13" fill="${c}"/><path d="M${x - 6} ${y}l4 5l8 -10" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const cross = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="${C.red}"/><path d="M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
const qmark = (x, y) => `<circle cx="${x}" cy="${y}" r="13" fill="#d99a00"/>` + T(x, y + 6, '?', { size: 18, bold: true, fill: '#fff' });
const panelBox = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#fffdf6" stroke="#d9d2bd" stroke-width="1.5"/>`;
const arrow = (x1, y1, x2, y2, c = C.brown) => { const a = Math.atan2(y2 - y1, x2 - x1), l = 9; return line(x1, y1, x2, y2, { c, w: 2 }) + `<path d="M${f(x2)} ${f(y2)}L${f(x2 - l * Math.cos(a - .5))} ${f(y2 - l * Math.sin(a - .5))}M${f(x2)} ${f(y2)}L${f(x2 - l * Math.cos(a + .5))} ${f(y2 - l * Math.sin(a + .5))}" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`; };
const chip = (x, y, w, text) => `<rect x="${x}" y="${y}" width="${w}" height="30" rx="15" fill="#e6f0e4" stroke="#a9cdb0"/>` + T(x + w / 2, y + 20, text, { size: 13, bold: true, fill: C.g1 });

/* ───── Illustrations ───── */
const ILL = [];
const add = (id, w, h, alt, caption, body) => ILL.push({ id, w, h, alt, caption, svg: svg(w, h, body) });

add('hero-plantes-carnivores', 1200, 600,
  'Illustration botanique de cinq plantes carnivores sur une tourbière : Sarracenia, Dionée, Pinguicula, Nepenthes et Drosera',
  '',
  `<circle cx="1010" cy="110" r="150" fill="#f4e3a8" opacity=".35"/>` + sun(1040, 100, 36) +
  `<path d="M0 400C150 360 300 380 450 392C640 408 800 372 1000 388C1100 396 1160 380 1200 372V600H0Z" fill="#dfe6c2"/><path d="M0 440C200 410 380 430 560 442C760 456 960 420 1200 436V600H0Z" fill="#c9d8a5"/>` +
  bog(1200, 478, 122) + sarracenia(190, 486, 1.15) + dionee(430, 482, 1.3, 7, [1, 5]) + pinguicula(620, 480, .9) + nepenthes(840, 190, 1.15, true) + drosera(1040, 482, 1.1) +
  [['Sarracenia', 190], ['Dionée', 430], ['Pinguicula', 620], ['Nepenthes', 850], ['Drosera', 1040]].map(([n, x]) => T(x, 550, n, { serif: true, italic: true, size: 22, fill: '#efe5c7' })).join(''));

add('types-plantes-carnivores', 800, 500, 'Illustration comparative de cinq plantes carnivores : Dionée, Sarracenia, Drosera, Nepenthes et Pinguicula, avec leur type de piège', 'Cinq plantes, cinq stratégies de capture : leurs besoins de culture sont tous différents.',
  T(400, 38, 'Cinq façons de capturer une proie', { serif: true, size: 24, bold: true }) +
  `<rect x="0" y="352" width="800" height="148" fill="${C.peat}"/>` +
  dionee(80, 330, .62, 6, [2]) + sarracenia(240, 346, .6) + drosera(400, 342, .62) + nepenthes(560, 140, .7, false).replace('translate(560 140)', 'translate(560 100)') + pinguicula(722, 340, .72) +
  [['Dionée', 'piège à mâchoires', 80], ['Sarracenia', 'piège à fosse (urne)', 240], ['Drosera', 'piège collant', 400], ['Nepenthes', 'urne suspendue', 560], ['Pinguicula', 'feuilles gluantes', 722]].map(([n, t, x]) => T(x, 398, n, { serif: true, size: 19, bold: true, fill: '#f3ead0' }) + T(x, 421, t, { size: 13, fill: '#e1d6b6' })).join('') +
  T(400, 470, 'Chaque genre a ses propres besoins en eau, en lumière, en substrat et en température.', { size: 14, fill: '#e1d6b6' }));

add('anatomie-dionee', 800, 500, 'Schéma de l\'anatomie d\'une Dionée : piège à deux lobes avec cils et poils sensitifs, pétiole, rosette, rhizome et racines', 'Anatomie d\'une Dionée : une rosette de feuilles-pièges, un petit rhizome et des racines peu développées.',
  T(400, 36, 'Anatomie d\'une Dionée', { serif: true, size: 24, bold: true }) +
  `<rect x="30" y="300" width="400" height="170" rx="10" fill="${C.peat}"/><path d="M30 300H430" stroke="#3b2a1a" stroke-width="3"/>` +
  Array.from({ length: 40 }, () => `<circle cx="${f(40 + rnd() * 380)}" cy="${f(310 + rnd() * 150)}" r="${f(1 + rnd() * 2)}" fill="${rnd() > .5 ? '#f4efe0' : C.peat2}"/>`).join('') +
  [-60, -35, -10, 15, 40, 65].map((d, i) => `<path d="M230 330C${230 + d} 365 ${230 + d * 1.5} 400 ${230 + d * 1.8} ${440 + (i % 2) * 14}" stroke="#efe6cc" stroke-width="2.2" fill="none" stroke-linecap="round"/>`).join('') +
  `<ellipse cx="230" cy="326" rx="22" ry="17" fill="#f1e8cc" stroke="${C.ink}" stroke-width="1.3"/>` + dionee(230, 308, 1.05, 6, [1]) +
  G('translate(610 180) scale(2.35)', trapAt(true, 30, 17)) +
  label(560, 150, 560, 96, 'Cils (« dents »)', {}) + label(612, 160, 700, 100, 'Poils sensitifs', { anchor: 'start', dx: -34 }) + label(660, 190, 735, 150, 'Deux lobes', { anchor: 'start', dx: -22 }) +
  label(150, 262, 60, 224, 'Pétiole (feuille aplatie)', { anchor: 'start', dx: -30 }) + label(310, 258, 365, 226, 'Piège', { anchor: 'start', dx: -6 }) + label(230, 326, 330, 340, '', {}) +
  T(262, 345, 'Rhizome (bulbe)', { size: 14, anchor: 'start', bold: true, fill: '#f6f1e4' }) + label(170, 400, 70, 440, 'Racines', { anchor: 'start', dx: -10, fill: '#f6f1e4' }) +
  T(400, 488, 'La rosette repart du rhizome chaque printemps.', { size: 13, fill: C.brown }));

add('arrosage-dionee-soucoupe', 800, 500, 'Illustration montrant comment arroser une Dionée par capillarité : pot en coupe dans une soucoupe contenant un à deux centimètres d\'eau pure', 'Arrosage par le bas : la soucoupe garde 1 à 2 cm d\'eau pure en saison de croissance.',
  T(400, 36, 'Arroser une Dionée par capillarité', { serif: true, size: 24, bold: true }) +
  sun(700, 90, 26) + dionee(270, 190, 1.0, 6, [1]) + potSection(170, 200, 200, 175, { roots: true }) + saucer(150, 372, 240, 14) +
  [250, 270, 290].map((x) => `<path d="M${x} 372V300" stroke="${C.water}" stroke-width="2.5" fill="none" stroke-dasharray="3 5"/>` + `<path d="M${x - 5} 306l5 -9l5 9" stroke="${C.water}" stroke-width="2.5" fill="none"/>`).join('') +
  drop(600, 150, 1.5) + drop(630, 125, 1) + drop(575, 125, .9) + T(610, 205, 'Eau de pluie, osmosée', { size: 14, bold: true }) + T(610, 223, 'ou distillée', { size: 14, bold: true }) +
  label(370, 380, 480, 396, '1 à 2 cm d\'eau pure', { anchor: 'start', dx: 10 }) + label(215, 290, 100, 270, 'Tourbe + perlite', { anchor: 'start', dx: -50, dy: 4 }) + label(270, 330, 450, 330, 'Racines qui absorbent par le bas', { anchor: 'start', dx: 12 }) + label(250, 372, 100, 440, 'L\'eau remonte par capillarité', { anchor: 'start', dx: -6 }) +
  T(400, 480, 'Jamais d\'eau du robinet dure ni d\'eau minérale : les sels s\'accumulent.', { size: 13, fill: C.brown }));

add('substrat-plante-carnivore', 800, 500, 'Illustration des composants d\'un substrat pour plantes carnivores : tourbe blonde, perlite, sable de quartz et sphaigne', 'Les composants d\'un substrat de plante carnivore : tous pauvres en éléments nutritifs.',
  T(400, 36, 'Les composants d\'un substrat pour plantes carnivores', { serif: true, size: 22, bold: true }) +
  (() => {
    const bowl = (x, y) => `<path d="M${x - 70} ${y}H${x + 70}C${x + 66} ${y + 52} ${x + 30} ${y + 70} ${x} ${y + 70}C${x - 30} ${y + 70} ${x - 66} ${y + 52} ${x - 70} ${y}Z" fill="#cdbd99" stroke="${C.ink}" stroke-width="1.4"/>`;
    let s = '';
    const pile = (x, y, fn, w = 62, h = 52) => `<path d="M${x - w} ${y}C${x - w * .6} ${y - h} ${x + w * .6} ${y - h} ${x + w} ${y}Z" fill="${fn}" stroke="${C.ink}" stroke-width="1.2"/>`;
    const xs = [110, 300, 490, 680], y = 190;
    s += xs.map((x) => bowl(x, y)).join('');
    s += pile(xs[0], y, '#6b4f36') + Array.from({ length: 60 }, () => `<path d="M${f(xs[0] - 55 + rnd() * 110)} ${f(y - 4 - rnd() * 34)}l${f(4 + rnd() * 5)} ${f(rnd() * 3 - 1.5)}" stroke="#8d6c4b" stroke-width="1.4"/>`).join('');
    s += pile(xs[1], y, '#ece9df') + Array.from({ length: 70 }, () => `<circle cx="${f(xs[1] - 52 + rnd() * 104)}" cy="${f(y - 3 - rnd() * 32)}" r="${f(2 + rnd() * 3)}" fill="#fffdf4" stroke="#c9c6b8" stroke-width=".8"/>`).join('');
    s += pile(xs[2], y, '#d8c69a') + Array.from({ length: 90 }, () => `<circle cx="${f(xs[2] - 52 + rnd() * 104)}" cy="${f(y - 3 - rnd() * 30)}" r="${f(1 + rnd() * 1.6)}" fill="${rnd() > .5 ? '#eadcb4' : '#bda770'}"/>`).join('');
    s += pile(xs[3], y, '#a9c46b') + Array.from({ length: 40 }, () => `<path d="M${f(xs[3] - 50 + rnd() * 100)} ${f(y - 2 - rnd() * 34)}q${f(rnd() * 6 - 3)} -8 ${f(rnd() * 10 - 5)} -12" stroke="#7d9a42" stroke-width="2" fill="none" stroke-linecap="round"/>`).join('');
    s += [['Tourbe blonde', 'acide, retient l\'eau', xs[0]], ['Perlite', 'allège, aère', xs[1]], ['Sable siliceux lavé', 'lest, drainage', xs[2]], ['Sphaigne', 'rétention, aération', xs[3]]].map(([n, r, x]) => T(x, 290, n, { serif: true, size: 17, bold: true }) + T(x, 311, r, { size: 13, fill: C.brown })).join('');
    s += `<rect x="40" y="345" width="720" height="115" rx="14" fill="#fffdf6" stroke="#d9d2bd"/>` + T(400, 372, 'Points de départ courants (à adapter à chaque genre)', { size: 15, bold: true, fill: C.g1 }) +
      T(200, 405, 'Dionée, Drosera', { size: 14, bold: true }) + T(200, 425, 'tourbe + perlite ou sable', { size: 13 }) + T(400, 405, 'Sarracenia', { size: 14, bold: true }) + T(400, 425, 'tourbe + sable (ou perlite)', { size: 13 }) + T(600, 405, 'Nepenthes', { size: 14, bold: true }) + T(600, 425, 'sphaigne + perlite + écorce', { size: 13 }) +
      T(400, 450, 'Jamais de terreau, de compost ni d\'engrais.', { size: 13, fill: C.red, bold: true });
    return s;
  })());

add('hivernage-dionee-cycle', 800, 500, 'Illustration du cycle saisonnier d\'une Dionée : croissance au printemps, plein soleil l\'été, ralentissement à l\'automne et repos hivernal frais', 'Le cycle de la Dionée : une période de repos frais en hiver fait partie de sa culture.',
  T(400, 34, 'Le cycle annuel de la Dionée', { serif: true, size: 24, bold: true }) +
  [['Printemps', 60, 70, 'Reprise de croissance, floraison possible, rempotage', '#e3efd0'], ['Été', 410, 70, 'Plein soleil, pièges actifs, soucoupe d\'eau pure', '#f7e7b2'], ['Automne', 410, 270, 'Les jours raccourcissent, la croissance ralentit', '#f2dcc0'], ['Hiver', 60, 270, 'Repos frais, substrat humide mais pas détrempé, de la lumière', '#dbe8ef']].map(([n, x, y, t, bgc]) => `<rect x="${x}" y="${y}" width="330" height="180" rx="16" fill="${bgc}" stroke="#cfc7aa"/>` + T(x + 24, y + 34, n, { serif: true, size: 22, bold: true, anchor: 'start' }) + TL(x + 24, y + 62, t, 24, { size: 13.5, anchor: 'start' })).join('') +
  dionee(280, 205, .42, 5, [1]) + dionee(630, 205, .5, 7, [2]) + dionee(630, 405, .34, 4, [0]) +
  G('translate(280 410)', `<path d="M-40 0C-36 -14 -20 -16 -14 -2M0 2C2 -14 14 -18 22 -4M-22 4C-24 -8 -14 -12 -8 -2" stroke="#6a8a5a" stroke-width="4" fill="none" stroke-linecap="round"/>`) +
  `<g transform="translate(110 130)" stroke="${C.g1}" stroke-width="2.2" fill="none" stroke-linecap="round"><path d="M0 -12V12M-10 -6L10 6M-10 6L10 -6"/></g>`.replace('translate(110 130)', 'translate(110 380)') + sun(445, 150, 14) +
  `<circle cx="400" cy="250" r="30" fill="#fffdf6" stroke="#cfc7aa"/>` + T(400, 246, 'cycle', { size: 11, bold: true }) + T(400, 260, 'annuel', { size: 11, bold: true }) +
  T(400, 478, 'Les avis divergent sur la dormance en intérieur : voir le guide complet de l\'hivernage.', { size: 12.5, fill: C.brown }));

const facts = {
  dionee: ['Soleil direct', 'Eau pure', 'Hiver frais'], sarracenia: ['Plein soleil', 'Pieds dans l\'eau pure', 'Hiver dehors'], drosera: ['Lumière vive', 'Eau pure', 'Selon l\'espèce'], nepenthes: ['Lumière vive filtrée', 'Air humide', 'Hors gel'], pinguicula: ['Lumière vive', 'Eau pure', 'Repos hivernal'], cephalotus: ['Lumière vive', 'Racines fraîches', 'Eau pure'], heliamphora: ['Nuits fraîches', 'Air humide', 'Eau très pure'],
};
const genusIll = (id, name, latin, plantFn, alt) => add(id, 800, 500, alt, `${name} (${latin}) — illustration originale`,
  sun(710, 78, 24) + T(40, 54, name, { serif: true, size: 30, bold: true, anchor: 'start' }) + T(40, 80, latin, { serif: true, italic: true, size: 17, anchor: 'start', fill: C.brown }) +
  `<path d="M0 392C160 372 330 384 470 388C620 392 700 376 800 380V500H0Z" fill="#d6dfb6"/>` + `<rect x="0" y="430" width="800" height="70" fill="${C.peat}"/>` + plantFn() +
  facts[id].map((t, i) => chip(60 + i * 232, 452, 210, t)).join(''));
genusIll('dionee', 'Dionée', 'Dionaea muscipula', () => dionee(400, 392, 1.7, 8, [2, 6]) + pot(340, 392, 120, 36), 'Illustration d\'une Dionée en pot avec ses pièges à deux lobes dentés');
genusIll('sarracenia', 'Sarracenia', 'Sarracenia spp.', () => sarracenia(400, 400, 1.55), 'Illustration de Sarracenia aux longues urnes dressées veinées de rouge');
genusIll('drosera', 'Drosera', 'Drosera capensis', () => drosera(400, 392, 1.5) + pot(350, 392, 100, 34), 'Illustration d\'un Drosera aux feuilles garnies de tentacules brillants');
genusIll('nepenthes', 'Nepenthes', 'Nepenthes × ventrata', () => nepenthes(540, 190, 1.45, true), 'Illustration d\'un Nepenthes avec une urne suspendue à une vrille');
genusIll('pinguicula', 'Pinguicula', 'Pinguicula moranensis', () => pinguicula(400, 395, 1.7), 'Illustration d\'une Pinguicula en rosette avec une fleur violette');
genusIll('cephalotus', 'Cephalotus', 'Cephalotus follicularis', () => cephalotus(400, 395, 2.4), 'Illustration de petites urnes côtelées de Cephalotus');
genusIll('heliamphora', 'Heliamphora', 'Heliamphora spp.', () => heliamphora(400, 400, 1.7), 'Illustration d\'Heliamphora, urnes en entonnoir surmontées d\'un petit couvercle');

add('autres-plantes-carnivores', 800, 500, 'Illustration de cinq autres plantes carnivores : Utricularia, Cephalotus, Heliamphora, Darlingtonia et Drosophyllum', 'Plantes carnivores moins courantes : plus exigeantes ou plus spécialisées.',
  T(400, 38, 'Autres plantes carnivores', { serif: true, size: 24, bold: true }) + `<rect x="0" y="352" width="800" height="148" fill="${C.peat}"/>` +
  utricularia(80, 340, 1.05) + cephalotus(235, 340, .85) + heliamphora(400, 340, .78) + darlingtonia(560, 340, .85) + drosophyllum(715, 340, .78) +
  [['Utricularia', 'pièges à vessies', 80], ['Cephalotus', 'urnes côtelées', 235], ['Heliamphora', 'urnes des tepuis', 400], ['Darlingtonia', 'plante-cobra', 560], ['Drosophyllum', 'rossolis du Portugal', 715]].map(([n, t, x]) => T(x, 392, n, { serif: true, size: 17, bold: true, fill: '#f3ead0' }) + T(x, 413, t, { size: 12.5, fill: '#e1d6b6' })).join('') +
  T(400, 462, 'Culture souvent avancée : lisez la fiche du genre avant d\'acheter.', { size: 14, fill: '#e1d6b6' }));

add('lumiere-lampe-led-distance', 800, 500, 'Illustration d\'une lampe LED suspendue au-dessus de plantes carnivores avec sa distance réglable et une durée d\'éclairage quotidienne', 'Sous LED : une lampe à spectre complet, une hauteur à ajuster et une durée régulière.',
  T(400, 36, 'Éclairer ses plantes carnivores avec une LED', { serif: true, size: 22, bold: true }) +
  `<path d="M180 118L110 370H690L620 118Z" fill="#fbe9a6" opacity=".45"/><path d="M210 118L190 370M400 118V370M590 118L610 370" stroke="#f1d46f" stroke-width="2" stroke-dasharray="6 8"/>` +
  `<line x1="260" y1="60" x2="260" y2="96" stroke="${C.grey}" stroke-width="3"/><line x1="540" y1="60" x2="540" y2="96" stroke="${C.grey}" stroke-width="3"/><rect x="170" y="94" width="460" height="26" rx="8" fill="#e9e6da" stroke="${C.ink}" stroke-width="1.6"/>` + Array.from({ length: 11 }, (_, i) => `<circle cx="${200 + i * 40}" cy="107" r="6" fill="#fff6c4" stroke="#b79a2c"/>`).join('') +
  `<rect x="0" y="400" width="800" height="100" fill="${C.peat}"/>` + dionee(230, 372, .72, 6, [1]) + pot(190, 372, 80, 28) + drosera(400, 372, .75) + pot(362, 372, 76, 28) + dionee(570, 372, .72, 6, [3]) + pot(530, 372, 80, 28) +
  `<path d="M70 120V372" stroke="${C.red}" stroke-width="2"/><path d="M62 126l8 -10l8 10M62 366l8 10l8 -10" stroke="${C.red}" stroke-width="2" fill="none"/>` + TL(70, 232, 'distance à régler', 10, { anchor: 'middle', size: 12.5, bold: true, fill: C.red }).replace(/x="70"/g, 'x="46"') +
  `<g transform="translate(715 200)"><circle r="34" fill="#fffdf6" stroke="${C.ink}" stroke-width="2"/><path d="M0 -22V0L14 10" stroke="${C.ink}" stroke-width="3" fill="none" stroke-linecap="round"/></g>` + T(715, 256, '12 à 14 h', { size: 15, bold: true }) + T(715, 275, 'par jour', { size: 13 }) + T(715, 294, '(minuterie)', { size: 13, fill: C.brown }) +
  T(400, 468, 'Réglez la hauteur selon la réaction des plantes : feuilles brûlées = trop près, étiolées = trop loin.', { size: 13, fill: '#efe5c7' }));

(() => {
  const panels = [
    ['1', 'Sortir la plante', (x) => dionee(x + 100, 205, .55, 5, [1]) + `<path d="M${x + 75} 215C${x + 70} 245 ${x + 85} 260 ${x + 90} 275M${x + 100} 215C${x + 100} 250 ${x + 105} 265 ${x + 112} 280M${x + 122} 215C${x + 128} 245 ${x + 118} 262 ${x + 126} 272" stroke="#efe6cc" stroke-width="2.5" fill="none" stroke-linecap="round"/>` + pot(x + 52, 300, 96, 56)],
    ['2', 'Rincer les racines à l\'eau pure', (x) => `<path d="M${x + 75} 150C${x + 68} 190 ${x + 82} 220 ${x + 90} 250M${x + 100} 150C${x + 100} 195 ${x + 106} 225 ${x + 112} 255M${x + 124} 150C${x + 132} 190 ${x + 118} 218 ${x + 126} 245" stroke="#efe6cc" stroke-width="3" fill="none" stroke-linecap="round"/>` + dionee(x + 100, 150, .42, 5, [1]) + drop(x + 68, 235, 1.1) + drop(x + 132, 245, 1.1) + drop(x + 100, 275, 1) + `<path d="M${x + 40} 330C${x + 60} 318 ${x + 140} 318 ${x + 160} 330C${x + 150} 352 ${x + 50} 352 ${x + 40} 330Z" fill="${C.water2}" stroke="#4a8fa8" stroke-width="1.5"/>`],
    ['3', 'Préparer le pot et le substrat neuf', (x) => potSection(x + 52, 240, 96, 100) + `<path d="M${x + 150} 215l22 -26l8 14l-30 22Z" fill="${C.tan}" stroke="${C.ink}" stroke-width="1.2"/>`],
    ['4', 'Installer et arroser par le bas', (x) => dionee(x + 100, 240, .5, 5, [1]) + potSection(x + 52, 248, 96, 82, { roots: true }) + saucer(x + 42, 328, 116, 11) + drop(x + 100, 186, .9)],
  ];
  const body = T(400, 36, 'Rempoter une plante carnivore en quatre étapes', { serif: true, size: 22, bold: true }) +
    panels.map(([n, t, fn], i) => { const x = 14 + i * 195; return panelBox(x, 60, 185, 340) + `<circle cx="${x + 28}" cy="92" r="16" fill="${C.g1}"/>` + T(x + 28, 98, n, { size: 17, bold: true, fill: '#fff' }) + fn(x - 8) + TL(x + 92, 372, t, 22, { size: 13.5, bold: true }); }).join('') +
    T(400, 440, 'Période habituelle : fin d\'hiver ou début de printemps, avant la reprise de croissance.', { size: 14, fill: C.brown }) + T(400, 462, 'Substrat neuf, pauvre, sans engrais : adapté au genre de la plante.', { size: 14, fill: C.brown });
  add('rempotage-etapes', 800, 500, 'Illustration en quatre étapes du rempotage d\'une plante carnivore : sortir la plante, rincer les racines, préparer un substrat neuf, installer et arroser', 'Les quatre étapes d\'un rempotage réussi.', body);
})();

(() => {
  const tiles = [
    ['Eau de pluie', 'à privilégier', 'ok', (x, y) => `<path d="M${x - 34} ${y + 6}a16 16 0 0 1 4 -30a22 22 0 0 1 42 -6a15 15 0 0 1 8 36Z" fill="#dfe8ee" stroke="${C.ink}" stroke-width="1.5"/>` + drop(x - 16, y + 14, .8) + drop(x + 4, y + 18, .8) + drop(x + 22, y + 12, .8)],
    ['Eau osmosée', 'très adaptée', 'ok', (x, y) => `<rect x="${x - 14}" y="${y - 30}" width="28" height="56" rx="8" fill="#e8f1f4" stroke="${C.ink}" stroke-width="1.5"/>` + [-16, -6, 4, 14].map((d) => `<path d="M${x - 14} ${y + d}H${x + 14}" stroke="#4a8fa8" stroke-width="2"/>`).join('') + `<rect x="${x - 6}" y="${y - 38}" width="12" height="8" fill="${C.grey}" stroke="${C.ink}"/>`],
    ['Eau distillée', 'adaptée', 'ok', (x, y) => `<path d="M${x - 14} ${y - 20}h28v-14h-28Z" fill="${C.grey}" stroke="${C.ink}"/><path d="M${x - 16} ${y - 20}h32l4 14v32h-40v-32Z" fill="#e8f1f4" stroke="${C.ink}" stroke-width="1.5"/><path d="M${x - 18} ${y + 4}h36v22h-36Z" fill="${C.water2}" opacity=".7"/>`],
    ['Eau du robinet', 'à mesurer (TDS)', 'q', (x, y) => `<path d="M${x - 30} ${y - 12}h40a10 10 0 0 1 10 10v8" stroke="${C.ink}" stroke-width="8" fill="none" stroke-linecap="round"/><rect x="${x - 38}" y="${y - 22}" width="12" height="20" rx="3" fill="${C.grey}" stroke="${C.ink}"/>` + drop(x + 20, y + 10, .9)],
    ['Eau minérale', 'rarement adaptée', 'no', (x, y) => `<path d="M${x - 14} ${y - 20}h28v-14h-28Z" fill="#c4d9a8" stroke="${C.ink}"/><path d="M${x - 16} ${y - 20}h32l4 14v32h-40v-32Z" fill="#e8f1f4" stroke="${C.ink}" stroke-width="1.5"/>` + Array.from({ length: 9 }, (_, i) => `<circle cx="${x - 12 + (i % 3) * 12}" cy="${y + (Math.floor(i / 3)) * 8 - 4}" r="2" fill="${C.brown}"/>`).join('')],
    ['Eau d\'adoucisseur', 'à éviter', 'no', (x, y) => `<rect x="${x - 22}" y="${y - 30}" width="44" height="58" rx="8" fill="#e9e6da" stroke="${C.ink}" stroke-width="1.5"/>` + T(x, y + 4, 'Na⁺', { size: 18, bold: true })],
  ];
  const body = T(400, 36, 'Quelle eau pour une plante carnivore ?', { serif: true, size: 24, bold: true }) +
    tiles.map(([n, t, k, fn], i) => { const x = 30 + (i % 3) * 252, y = 62 + Math.floor(i / 3) * 190; return panelBox(x, y, 236, 175) + fn(x + 118, y + 70) + (k === 'ok' ? check(x + 205, y + 28) : k === 'no' ? cross(x + 205, y + 28) : qmark(x + 205, y + 28)) + TL(x + 118, y + 132, n, 24, { size: 15, bold: true, serif: true }) + T(x + 118, y + 160 + (n.length > 24 ? 8 : 0), t, { size: 13, fill: C.brown }); }).join('') +
    T(400, 462, 'Le but : une eau très peu minéralisée. La mesure se fait avec un testeur TDS.', { size: 14, fill: C.brown });
  add('eau-plantes-carnivores', 800, 500, 'Illustration comparant les types d\'eau pour plantes carnivores : pluie, osmosée et distillée adaptées, robinet à mesurer, minérale et adoucisseur déconseillées', 'Types d\'eau : pluie, osmose et distillée sont adaptées ; robinet à mesurer ; minérale et adoucisseur à éviter.', body);
})();

(() => {
  const P = [
    ['Division', 'Dionée, Sarracenia', (x) => `<path d="M${x - 40} 190C${x - 30} 160 ${x - 10} 160 ${x} 190C${x + 10} 160 ${x + 30} 160 ${x + 40} 190Z" fill="#f1e8cc" stroke="${C.ink}" stroke-width="1.3"/><path d="M${x} 150V215" stroke="${C.red}" stroke-width="2" stroke-dasharray="5 4"/><path d="M${x - 40} 190C${x - 55} 215 ${x - 60} 235 ${x - 54} 250M${x + 40} 190C${x + 55} 215 ${x + 60} 235 ${x + 54} 250M${x - 10} 190V250M${x + 10} 190V250" stroke="#efe6cc" stroke-width="2.5" fill="none"/>` + drosera(x - 22, 165, .3).replace(/.*/, '') + `<path d="M${x - 28} 165l-6 -30M${x + 28} 165l6 -30" stroke="${C.g2}" stroke-width="4" stroke-linecap="round"/>`],
    ['Semis', 'Drosera, Sarracenia, Pinguicula', (x) => `<path d="M${x - 8} 230C${x - 4} 190 ${x + 6} 170 ${x} 140" stroke="${C.g1}" stroke-width="2.5" fill="none"/><ellipse cx="${x}" cy="130" rx="9" ry="13" fill="${C.violet}"/>` + `<path d="M${x - 52} 232h104v22h-104Z" fill="${C.peat}" stroke="${C.ink}"/>` + Array.from({ length: 14 }, (_, i) => `<circle cx="${x - 46 + i * 7.2}" cy="${236 + (i % 3) * 5}" r="1.2" fill="#d9c7a0"/>`).join('') + [-30, 0, 30].map((d) => `<path d="M${x + d} 232v-12M${x + d - 5} 224l5 -4l5 4" stroke="${C.g2}" stroke-width="2" fill="none"/>`).join('')],
    ['Bouture de feuille', 'Drosera, Pinguicula, Cephalotus', (x) => `<path d="M${x - 52} 232h104v22h-104Z" fill="${C.peat}" stroke="${C.ink}"/>` + `<ellipse cx="${x - 10}" cy="226" rx="26" ry="9" fill="#b9d49a" stroke="${C.ink}" stroke-width="1.2" transform="rotate(-8 ${x - 10} 226)"/>` + `<path d="M${x + 14} 226c6 -6 16 -18 24 -26" stroke="${C.g1}" stroke-width="2" fill="none"/><circle cx="${x + 44}" cy="196" r="3" fill="#e9f2cf" stroke="${C.g1}"/>` + `<path d="M${x - 4} 150l16 30" stroke="${C.ink}" stroke-width="2"/><path d="M${x - 14} 142l10 -4" stroke="${C.ink}" stroke-width="5" stroke-linecap="round"/>`],
    ['Bouture de tige', 'Nepenthes', (x) => `<path d="M${x} 250V150" stroke="${C.g1}" stroke-width="4" stroke-linecap="round"/>` + `<path d="M${x} 190C${x - 34} 170 ${x - 50} 176 ${x - 62} 196C${x - 40} 190 ${x - 20} 192 ${x} 196ZM${x} 160C${x + 30} 140 ${x + 52} 146 ${x + 64} 166C${x + 40} 160 ${x + 20} 162 ${x} 166Z" fill="${C.g2}" stroke="${C.ink}" stroke-width="1.2"/>` + `<path d="M${x - 40} 250h80v14h-80Z" fill="#a9c46b" stroke="${C.ink}"/><path d="M${x - 16} 222l32 -10" stroke="${C.red}" stroke-width="2" stroke-dasharray="4 3"/>`],
  ];
  const body = T(400, 36, 'Multiplier les plantes carnivores', { serif: true, size: 24, bold: true }) + P.map(([n, sp, fn], i) => { const x = 14 + i * 195; return panelBox(x, 60, 185, 330) + fn(x + 92) + T(x + 92, 300, n, { serif: true, size: 17, bold: true }) + TL(x + 92, 324, sp, 22, { size: 13, fill: C.brown }); }).join('') +
    T(400, 430, 'Chaque méthode convient à certains genres seulement.', { size: 14, fill: C.brown }) + T(400, 452, 'Les semis de la plupart des espèces demandent de la patience : plusieurs mois à plusieurs années.', { size: 13, fill: C.brown });
  add('reproduction-plantes-carnivores', 800, 500, 'Illustration de quatre méthodes de reproduction des plantes carnivores : division, semis, bouture de feuille et bouture de tige', 'Division, semis, boutures de feuille et de tige : quelle méthode pour quel genre.', body);
})();

add('diagnostic-plante-carnivore', 800, 500, 'Illustration d\'une loupe au-dessus d\'une Dionée avec la liste des points à vérifier : eau, lumière, substrat, température, arrosage et saison', 'Avant de conclure : recoupez eau, lumière, substrat, température, arrosage et saison.',
  T(400, 36, 'Diagnostic : recouper plusieurs indices', { serif: true, size: 24, bold: true }) + `<rect x="0" y="400" width="800" height="100" fill="${C.peat}"/>` + dionee(250, 380, 1.15, 6, [1]).replace(new RegExp(C.g3, 'g'), '#7fae6d') + pot(195, 380, 110, 44) +
  `<circle cx="300" cy="215" r="82" fill="#fffdf6" fill-opacity=".35" stroke="#7a5c43" stroke-width="7"/><path d="M358 273l52 52" stroke="#7a5c43" stroke-width="12" stroke-linecap="round"/>` +
  ['Eau : pure ou minérale ?', 'Lumière : forte ou faible ?', 'Substrat : humide, tassé ?', 'Température : chaude, froide ?', 'Arrosage : régulier ?', 'Saison : repos hivernal ?'].map((t, i) => `<rect x="${470}" y="${72 + i * 52}" width="20" height="20" rx="4" fill="#fff" stroke="${C.g1}" stroke-width="2"/><path d="M${474} ${83 + i * 52}l4 5l8 -10" stroke="${C.g1}" stroke-width="2.4" fill="none"/>` + T(500, 88 + i * 52, t, { size: 15, anchor: 'start', bold: true })).join('') +
  T(400, 470, 'Un même symptôme peut avoir plusieurs causes : changez une chose à la fois.', { size: 14, fill: '#efe5c7' }));

add('materiel-plantes-carnivores', 800, 500, 'Illustration du matériel utile pour cultiver des plantes carnivores : pot et soucoupe, lampe LED, testeur TDS, thermo-hygromètre, pulvérisateur et bidon d\'eau', 'Le matériel de base : pot, éclairage, mesure de l\'eau et du climat, eau pure.',
  T(400, 36, 'Le matériel utile', { serif: true, size: 24, bold: true }) +
  [['Pot + soucoupe', (x, y) => pot(x - 40, y - 30, 80, 48) + saucer(x - 52, y + 18, 104, 8)], ['Lampe LED', (x, y) => `<rect x="${x - 42}" y="${y - 30}" width="84" height="16" rx="6" fill="#e9e6da" stroke="${C.ink}" stroke-width="1.5"/>` + [-30, -10, 10, 30].map((d) => `<circle cx="${x + d}" cy="${y - 22}" r="4" fill="#fff6c4" stroke="#b79a2c"/>`).join('') + `<path d="M${x - 36} ${y - 14}L${x - 60} ${y + 34}H${x + 60}L${x + 36} ${y - 14}Z" fill="#fbe9a6" opacity=".6"/>`], ['Testeur TDS', (x, y) => `<rect x="${x - 12}" y="${y - 40}" width="24" height="72" rx="8" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/><rect x="${x - 8}" y="${y - 30}" width="16" height="12" fill="#cfe4c2" stroke="${C.ink}"/>` + T(x, y - 21, '12', { size: 9, bold: true }) + `<path d="M${x - 2} ${y + 32}v14M${x + 2} ${y + 32}v14" stroke="${C.ink}" stroke-width="2"/>`],
    ['Thermo-hygromètre', (x, y) => `<rect x="${x - 34}" y="${y - 28}" width="68" height="50" rx="10" fill="#fff" stroke="${C.ink}" stroke-width="1.5"/>` + T(x, y - 4, '22,5°', { size: 17, bold: true }) + T(x, y + 14, '55 %', { size: 13 })], ['Pulvérisateur', (x, y) => `<rect x="${x - 18}" y="${y - 12}" width="36" height="46" rx="8" fill="${C.water2}" stroke="${C.ink}" stroke-width="1.5"/><path d="M${x - 8} ${y - 12}V${y - 30}h24" stroke="${C.ink}" stroke-width="5" fill="none" stroke-linecap="round"/>`], ['Bidon d\'eau pure', (x, y) => `<path d="M${x - 24} ${y - 26}h48v56a6 6 0 0 1 -6 6h-36a6 6 0 0 1 -6 -6Z" fill="#e8f1f4" stroke="${C.ink}" stroke-width="1.5"/><rect x="${x - 10}" y="${y - 36}" width="20" height="10" fill="${C.grey}" stroke="${C.ink}"/>` + `<path d="M${x - 22} ${y - 2}h44v32h-44Z" fill="${C.water}" opacity=".6"/>`]]
    .map(([n, fn, ], i) => { const x = 30 + (i % 3) * 252, y = 62 + Math.floor(i / 3) * 190; return panelBox(x, y, 236, 175) + fn(x + 118, y + 80) + T(x + 118, y + 156, n, { size: 16, bold: true, serif: true }); }).join(''));

add('nourrir-dionee-insecte', 800, 500, 'Illustration montrant la taille d\'une proie adaptée dans un piège de Dionée, environ un tiers de la taille du piège', 'Une proie d\'environ un tiers de la taille du piège : pas de viande, pas de gros insectes.',
  T(400, 36, 'Nourrir une Dionée : la bonne taille de proie', { serif: true, size: 22, bold: true }) +
  G('translate(250 230) scale(3)', trapAt(true, 30, 17)) + `<g transform="translate(250 232)"><ellipse cx="0" cy="0" rx="17" ry="8" fill="#3b3b36" stroke="#111" stroke-width="1.2"/><ellipse cx="-12" cy="-8" rx="12" ry="6" fill="#dfe8ee" opacity=".85" transform="rotate(-30 -12 -8)" stroke="#8aa" stroke-width=".8"/><ellipse cx="10" cy="-8" rx="12" ry="6" fill="#dfe8ee" opacity=".85" transform="rotate(30 10 -8)" stroke="#8aa" stroke-width=".8"/><circle cx="17" cy="0" r="5" fill="#555"/></g>` +
  `<path d="M160 165V150h180v15" stroke="${C.red}" stroke-width="2" fill="none"/>` + T(250, 142, 'piège ouvert ≈ 3 cm', { size: 13, bold: true, fill: C.red }).replace('piège ouvert ≈ 3 cm', 'taille du piège') +
  `<path d="M233 262v10h34v-10" stroke="${C.red}" stroke-width="2" fill="none"/>` + T(250, 292, 'proie ≈ 1/3', { size: 13, bold: true, fill: C.red }) +
  G('translate(620 230) scale(2.2)', trapAt(false, 30, 17)) + T(620, 310, 'piège refermé : digestion', { size: 14, bold: true }) + T(620, 328, 'de plusieurs jours', { size: 13, fill: C.brown }) +
  panelBox(60, 350, 680, 110) + check(98, 385) + T(122, 390, 'Petit insecte vivant ou frais (mouche, moucheron)', { size: 14, anchor: 'start' }) + cross(98, 425) + T(122, 430, 'Viande, fromage, gros insectes, engrais : le piège noircit et pourrit', { size: 14, anchor: 'start' }));

/* ───── Écriture ───── */
const registry = {};
for (const il of ILL) {
  fs.writeFileSync(path.join(OUT, il.id + '.svg'), '<?xml version="1.0" encoding="UTF-8"?>\n' + il.svg.replace(/\n\s*/g, ''));
  registry[il.id] = { w: il.w, h: il.h, alt: il.alt, caption: il.caption };
}
fs.writeFileSync(path.join(ROOT, 'data/illustrations.json'), JSON.stringify(registry, null, 2) + '\n');

/* Favicons et logo */
const mark = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#1f4d3a"/><path d="M20 33V17" stroke="#f6f1e4" stroke-width="2.4" stroke-linecap="round"/><path d="M20 19c-7-1-10-6-9-12 6 0 10 4 9 12z" fill="#7bb38a"/><path d="M20 19c7-1 10-6 9-12-6 0-10 4-9 12z" fill="#a8322d"/><path d="M13 7l2 3M17 7l.5 3.5M27 7l-2 3M23 7l-.5 3.5" stroke="#f6f1e4" stroke-width="1.2" stroke-linecap="round"/></svg>`;
fs.writeFileSync(path.join(ROOT, 'public/favicon/favicon.svg'), mark);

/* PNG (favicons, logo, Open Graph) si les outils sont disponibles */
const have = (cmd) => { try { execFileSync('which', [cmd], { stdio: 'ignore' }); return true; } catch { return false; } };
if (have('rsvg-convert')) {
  const tmp = path.join(ROOT, 'public/favicon/favicon.svg');
  execFileSync('rsvg-convert', ['-w', '32', '-h', '32', tmp, '-o', path.join(ROOT, 'public/favicon/favicon-32.png')]);
  execFileSync('rsvg-convert', ['-w', '180', '-h', '180', tmp, '-o', path.join(ROOT, 'public/favicon/apple-touch-icon.png')]);
  execFileSync('rsvg-convert', ['-w', '512', '-h', '512', tmp, '-o', path.join(ROOT, 'public/favicon/logo-512.png')]);
  const conv = have('magick') ? ['magick'] : have('convert') ? ['convert'] : null;
  for (const il of ILL) {
    const png = path.join(OUT, 'og', il.id + '.png');
    execFileSync('rsvg-convert', ['-h', '630', path.join(OUT, il.id + '.svg'), '-o', png]);
    if (conv) execFileSync(conv[0], [png, '-background', '#f6f1e4', '-gravity', 'center', '-extent', '1200x630', '-strip', '-define', 'png:compression-level=9', png]);
  }
  console.log('PNG OG + favicons générés');
} else console.log('rsvg-convert absent : PNG non générés (les SVG sont prêts)');
console.log(`✔ ${ILL.length} illustrations SVG générées`);
