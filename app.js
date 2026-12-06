/* Plantera! — jord, frö, vatten och sol i rätt ordning.
   Barnet drar (eller trycker) de fyra stegen till krukan. Varje steg syns direkt:
   jorden fyller krukan, fröet lägger sig i jorden, vattnet rinner ner och solen
   får det att växa. När blomman slagit ut flyttar den upp på hyllan och en ny
   kruka väntar. Tre blommor → fest där varandra blomma kan höras igen.
   Tränar: orsak–verkan över tid och ordningsföljd (sekvens), växters delar.
   Lgr22: naturvetenskap (året och naturen) och språk (ord för företeelser).
   Ingen förlust, ingen tidspress, ingen text att läsa — bilden och rösten bär. */
'use strict';

const cv = document.getElementById('c');
// Skolappar's snippet (kotten.js from skolappar.org): anonymous counts of rounds for class mode
const report = (name, value) => window.skolappar?.event(name, value);
const ctx = cv.getContext('2d');

const COL = {
  ink: '#3f3a34', dim: '#7d766c', cream: '#fffaf3', paper: '#fffdf7',
  sky1: '#cfe9f2', sky2: '#eef6e2', grass: '#a8cf8e', grassD: '#8bbb74', moss: '#c8e2b0',
  trunk: '#9a7038', trunkD: '#75532a', wood: '#d8a866', woodD: '#a87b3f', woodL: '#f0d5aa',
  mint: '#7bcbb6', mintD: '#4fae94', coral: '#ef8064', coralD: '#c9553f',
  star: '#f7c948', starD: '#dfa616', sun: '#ffd75e', sunD: '#f0b93c',
  soil: '#a97f52', soilD: '#83603a', soilW: '#6d4c2c', soilL: '#c39a6b',
  pot: '#d98a5e', potD: '#b56a45', potL: '#ebaa80',
  water: '#7cc0dd', waterD: '#4f97b6', leaf: '#6fb35c', leafD: '#4f8f43',
  dark: '#3b2f2a'
};

/* ---------------- de fyra stegen ---------------- */
const STEG = [
  { id: 'jord', namn: 'Jord', line: 'Jord! Nu kan fröet bo här.' },
  { id: 'fro', namn: 'Frö', line: 'Fröet ligger i jorden.' },
  { id: 'vatten', namn: 'Vatten', line: 'Vatten! Nu vaknar fröet.' },
  { id: 'sol', namn: 'Sol', line: 'Sol! Nu växer det!' }
];

/* ---------------- tre blommor ---------------- */
const BLOM = [
  { typ: 'solros', namn: 'solros', hogd: 1.00 },
  { typ: 'tulpan', namn: 'tulpan', hogd: 0.80 },
  { typ: 'prastkrage', namn: 'prästkrage', hogd: 0.90 }
];

const ROST = {
  intro: 'Plantera!',
  hjalp: 'Dra stegen till krukan.',
  fraga: 'Vad behöver fröet nu?',
  fel: 'Inte än. Prova igen!',
  fest: 'Tre blommor! Bra jobbat!',
  fest2: 'Tryck på blommorna!'
};

/* ---------------- tillstånd ---------------- */
let W = 0, H = 0, DPR = 1, T0 = performance.now();
const L = {};
const G = {
  screen: 'intro', step: 0, runda: 0, ord: [], blommor: [], t: 0, hits: [], conf: [],
  drag: null, misses: 0, hint: false, wrongT: 0, grow: 0, fardigT: 0, vattna: 0,
  solT: 0, till: 0, klarNu: false, wiggle: -9, wigIdx: -1, wigT: -9, pulse: 0
};
window.__errs = [];

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/* ---------------- canvas och layout ---------------- */
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2.5);
  W = Math.max(300, window.innerWidth || 300);
  H = Math.max(300, window.innerHeight || 300);
  cv.width = Math.round(W * DPR);
  cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px';
  cv.style.height = H + 'px';
  ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  layout();
}

function layout() {
  L.portrait = H >= W;
  L.titleY = H * 0.055;
  L.titleFs = clamp(Math.min(W * 0.034, H * 0.028), 13, 21);

  // hyllan med färdiga blommor
  L.slotR = clamp(Math.min(W, H) * 0.042, 16, 32);
  L.shelfY = H * (L.portrait ? 0.145 : 0.135);
  L.slotX = (i) => W / 2 + (i - 1) * L.slotR * 2.9;

  // krukan
  L.bedW = clamp(Math.min(W * 0.60, H * 0.38), 150, 330);
  L.bedH = L.bedW * 0.74;
  L.bedX = W / 2;
  L.bedY = H * (L.portrait ? 0.53 : 0.50);

  // stegkorten
  L.gap = Math.min(14, W * 0.022);
  L.cardW = clamp(Math.min((W * 0.94 - 3 * L.gap) / 4, 168), 60, 172);
  L.cardH = clamp(Math.min(L.cardW * 0.94, H * 0.30), 56, 128);
  L.cardY = H - L.cardH - Math.max(12, H * 0.022);
  L.cardX = (i) => W / 2 + (i - 1.5) * (L.cardW + L.gap);
  L.labelFs = clamp(L.cardW * 0.116, 10, 16);

  L.kW = clamp(Math.min(W * 0.13, H * 0.17), 60, 170);
}

/* ---------------- små hjälpare ---------------- */
function rr(x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function el(x, y, rx, ry, fill) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.4, rx), Math.max(0.4, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill; ctx.fill();
}
function tri(a, b, c, fill) {
  ctx.beginPath();
  ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
  ctx.closePath(); ctx.fillStyle = fill; ctx.fill();
}
function setFont(fs) { ctx.font = 'bold ' + fs.toFixed(1) + 'px ui-rounded, "Trebuchet MS", system-ui, sans-serif'; }
function mw(str, fs) { setFont(fs); return ctx.measureText(str).width; }
function text(str, x, y, fs, col, align) {
  setFont(fs);
  ctx.textAlign = align || 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = col || COL.ink;
  ctx.fillText(str, x, y);
}
function fitFont(str, fs, maxW, min) {
  let f = fs;
  while (mw(str, f) > maxW && f > min) f -= 0.5;
  return f;
}
function starPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const rad = i % 2 ? r * 0.45 : r;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/* ---------------- ljud ---------------- */
let actx = null;
function audio() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
  if (actx && actx.state === 'suspended') actx.resume().catch(() => {});
  return actx;
}
function tone(freq, dur, type, vol, delay, slideTo) {
  const a = actx; if (!a) return;
  const t0 = a.currentTime + (delay || 0);
  const o = a.createOscillator(), g = a.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.05, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(a.destination);
  o.start(t0); o.stop(t0 + dur + 0.03);
}
const SND = {
  tryck: () => tone(520, 0.06, 'sine', 0.026),
  lyft: () => tone(620, 0.07, 'triangle', 0.03),
  jord: () => { tone(180, 0.16, 'sine', 0.045, 0, 140); tone(240, 0.10, 'triangle', 0.02, 0.05); },
  fro: () => { tone(880, 0.07, 'triangle', 0.03); tone(660, 0.09, 'triangle', 0.024, 0.07); },
  vatten: () => { for (let i = 0; i < 5; i++) tone(900 + i * 90, 0.12, 'sine', 0.018, i * 0.07, 700); },
  sol: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.04, i * 0.08)); },
  blom: () => { [659, 784, 988, 1319].forEach((f, i) => tone(f, 0.26, 'triangle', 0.045, i * 0.09)); },
  fel: () => { tone(400, 0.12, 'sine', 0.03, 0, 300); tone(300, 0.13, 'sine', 0.022, 0.11, 230); },
  win: () => { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.05, i * 0.1)); }
};

/* ---------------- röst ---------------- */

function speak(str, now) {
  /* rösten är en inspelad mp3-fil (Shipholm TTS) – saknas den är appen tyst */
  if (!str) return;
  if (window.__rost && window.__rost(str)) return;
}

/* ---------------- bakgrund ---------------- */
function drawBakgrund() {
  const g = ctx.createLinearGradient(0, 0, 0, H * 0.72);
  g.addColorStop(0, COL.sky1); g.addColorStop(1, COL.sky2);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // sol uppe till vänster (dekoration, blir starkare när solsteget är taget)
  const sr = clamp(Math.min(W, H) * 0.052, 16, 42), sy = H * 0.145;
  // Kottens hörn (80 × 80 uppe till vänster) ska vara tomt: når solen upp i det flyttas den åt höger
  const sx = sy - sr * 1.7 < 84 ? Math.max(W * 0.10, 84 + sr * 1.7) : W * 0.10;
  const lyser = G.step >= 4 ? 1 : 0.55;
  ctx.globalAlpha = 0.35 + 0.4 * lyser;
  el(sx, sy, sr * 1.7, sr * 1.7, 'rgba(255,236,160,.45)');
  ctx.globalAlpha = 1;
  el(sx, sy, sr, sr, COL.sun);
  el(sx - sr * 0.28, sy - sr * 0.28, sr * 0.42, sr * 0.42, 'rgba(255,255,255,.45)');
  ctx.strokeStyle = 'rgba(240,185,60,.75)'; ctx.lineWidth = Math.max(2, sr * 0.10); ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.sin(G.t * 0.6) * 0.05;
    ctx.beginPath();
    ctx.moveTo(sx + Math.cos(a) * sr * 1.22, sy + Math.sin(a) * sr * 1.22);
    ctx.lineTo(sx + Math.cos(a) * sr * (1.52 + 0.08 * lyser), sy + Math.sin(a) * sr * (1.52 + 0.08 * lyser));
    ctx.stroke();
  }

  // kullar och gräs
  ctx.fillStyle = '#b9d9a3';
  ctx.beginPath();
  ctx.moveTo(0, H * 0.62);
  ctx.quadraticCurveTo(W * 0.30, H * 0.54, W * 0.58, H * 0.62);
  ctx.quadraticCurveTo(W * 0.82, H * 0.68, W, H * 0.60);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  ctx.fillStyle = COL.grass;
  ctx.beginPath();
  ctx.moveTo(0, H * 0.70);
  ctx.quadraticCurveTo(W * 0.36, H * 0.64, W * 0.68, H * 0.71);
  ctx.quadraticCurveTo(W * 0.88, H * 0.75, W, H * 0.70);
  ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

  // några grässtrån
  ctx.strokeStyle = COL.grassD; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const x = (i * 97.3) % W, y = H * (0.74 + 0.20 * ((i * 37) % 10) / 10);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 3, y - 8, x + 7, y - 13);
    ctx.stroke();
  }
}

/* ---------------- krukan ---------------- */
function drawKruka() {
  const cx = L.bedX, w = L.bedW, h = L.bedH;
  const top = L.bedY - h * 0.5;

  // skugga
  el(cx, top + h * 1.02, w * 0.52, h * 0.09, 'rgba(60,80,50,.18)');

  // kruppkropp (smalnar nedåt)
  const bw = w * 0.40, tw = w * 0.47;
  ctx.beginPath();
  ctx.moveTo(cx - tw, top + h * 0.14);
  ctx.lineTo(cx + tw, top + h * 0.14);
  ctx.lineTo(cx + bw, top + h * 0.98);
  ctx.quadraticCurveTo(cx, top + h * 1.06, cx - bw, top + h * 0.98);
  ctx.closePath();
  const pg = ctx.createLinearGradient(cx - tw, 0, cx + tw, 0);
  pg.addColorStop(0, COL.potD); pg.addColorStop(0.35, COL.pot); pg.addColorStop(0.62, COL.potL); pg.addColorStop(1, COL.potD);
  ctx.fillStyle = pg; ctx.fill();

  // kant
  rr(cx - tw * 1.06, top + h * 0.03, tw * 2.12, h * 0.15, h * 0.05);
  const rg = ctx.createLinearGradient(0, top, 0, top + h * 0.18);
  rg.addColorStop(0, COL.potL); rg.addColorStop(1, COL.potD);
  ctx.fillStyle = rg; ctx.fill();

  // öppningen (mörk insida) + jord
  ctx.beginPath();
  ctx.ellipse(cx, top + h * 0.10, tw * 0.94, h * 0.075, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8d5a3c'; ctx.fill();

  if (G.step >= 1) {
    const soilY = top + h * 0.10;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx, soilY, tw * 0.94, h * 0.075, 0, 0, Math.PI * 2);
    ctx.clip();
    el(cx, soilY, tw * 0.94, h * 0.075, G.step >= 3 ? COL.soilW : COL.soil);
    // smulor
    for (let i = 0; i < 9; i++) {
      const a = i * 1.7, rx2 = tw * 0.72 * Math.cos(a), ry2 = h * 0.05 * Math.sin(a + 1);
      el(cx + rx2, soilY + ry2, 2.6, 1.8, G.step >= 3 ? 'rgba(50,34,20,.55)' : 'rgba(120,88,54,.55)');
    }
    ctx.restore();
    // ljus bakkant
    ctx.strokeStyle = 'rgba(255,240,210,.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(cx, soilY, tw * 0.94, h * 0.075, 0, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  }

  // fröet
  if (G.step >= 2 && G.step < 4) {
    const sy = top + h * 0.105;
    el(cx + w * 0.04, sy, w * 0.035, w * 0.025, '#7b5230');
    el(cx + w * 0.028, sy - w * 0.008, w * 0.012, w * 0.008, 'rgba(255,235,200,.65)');
  }
}

/* ---------------- växten ---------------- */
function drawBlomma(typ, x, y, r, t, vinkel) {
  // kronans mitt i (x, y), r = kronans radie
  if (typ === 'solros') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(vinkel || 0);
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.78, r * 0.24, r * 0.48, 0, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? '#f7c948' : '#f0b93c'; ctx.fill();
      ctx.restore();
    }
    el(0, 0, r * 0.52, r * 0.52, '#8a5a2b');
    el(0, 0, r * 0.40, r * 0.40, '#6d4520');
    for (let i = 0; i < 12; i++) el(Math.cos(i * 1.9) * r * 0.24, Math.sin(i * 2.3) * r * 0.24, r * 0.05, r * 0.05, '#c99a5c');
    ctx.restore();
  } else if (typ === 'tulpan') {
    ctx.save(); ctx.translate(x, y); ctx.rotate(vinkel || 0);
    el(0, r * 0.15, r * 0.85, r * 0.62, '#e8607a');
    tri([-r * 0.82, r * 0.05], [-r * 0.34, -r * 0.95], [-r * 0.02, r * 0.05], '#f07f95');
    tri([-r * 0.06, r * 0.02], [r * 0.30, -r * 1.0], [r * 0.80, r * 0.05], '#e8607a');
    el(0, r * 0.55, r * 0.62, r * 0.34, '#d94a66');
    ctx.restore();
  } else {
    ctx.save(); ctx.translate(x, y); ctx.rotate(vinkel || 0);
    for (let i = 0; i < 10; i++) {
      const a = i * Math.PI / 5;
      ctx.save(); ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -r * 0.62, r * 0.20, r * 0.42, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#fdfbef'; ctx.fill();
      ctx.strokeStyle = 'rgba(200,195,180,.5)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.restore();
    }
    el(0, 0, r * 0.40, r * 0.40, '#f7c948');
    el(-r * 0.10, -r * 0.10, r * 0.14, r * 0.14, 'rgba(255,255,255,.55)');
    ctx.restore();
  }
}

function drawVaxande() {
  if (G.step < 4 && G.grow <= 0) return;
  const top = L.bedY - L.bedH * 0.5;
  const basY = top + L.bedH * 0.12;
  const blom = G.blommor.length < 3 ? G.ord[G.runda] : G.ord[2];
  const maxH = L.bedH * 0.86 * (blom ? blom.hogd : 1);
  const gr = clamp(G.grow, 0, 1);
  const hojd = maxH * (0.10 + 0.90 * gr);
  const toppY = basY - hojd;
  const svaj = Math.sin(G.t * 1.6) * hojd * 0.02;

  // stjälk
  ctx.strokeStyle = COL.leafD; ctx.lineWidth = Math.max(3, L.bedW * 0.018); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(L.bedX, basY);
  ctx.quadraticCurveTo(L.bedX + svaj * 1.5, basY - hojd * 0.55, L.bedX + svaj, toppY);
  ctx.stroke();
  ctx.strokeStyle = COL.leaf; ctx.lineWidth = Math.max(1.6, L.bedW * 0.008);
  ctx.beginPath();
  ctx.moveTo(L.bedX - L.bedW * 0.006, basY);
  ctx.quadraticCurveTo(L.bedX + svaj * 1.5 + L.bedW * 0.004, basY - hojd * 0.55, L.bedX + svaj, toppY);
  ctx.stroke();

  // blad
  const bladP = clamp((gr - 0.22) / 0.5, 0, 1);
  if (bladP > 0) {
    const ls = L.bedW * 0.15 * bladP;
    [[-1, 0.42], [1, 0.62]].forEach(([dir, del], i) => {
      const lx = L.bedX + svaj * del + dir * ls * 0.9;
      const ly = basY - hojd * del;
      ctx.save(); ctx.translate(lx, ly); ctx.rotate(dir * (0.5 - 0.12 * Math.sin(G.t + i)));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(dir * ls * 0.8, -ls * 0.55, dir * ls * 1.35, -ls * 0.10);
      ctx.quadraticCurveTo(dir * ls * 0.7, ls * 0.42, 0, 0);
      ctx.fillStyle = i ? COL.leafD : COL.leaf; ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(dir * ls * 0.7, -ls * 0.3, dir * ls * 1.25, -ls * 0.10); ctx.stroke();
      ctx.restore();
    });
  }

  // knopp och krona
  if (gr > 0.72) {
    const bp = clamp((gr - 0.72) / 0.2, 0, 1);
    const r = L.bedW * 0.20 * (0.55 + 0.45 * bp);
    if (bp < 1) {
      el(L.bedX + svaj, toppY + r * 0.35, r * 0.42, r * 0.55, COL.leafD);
    } else {
      drawBlomma(blom ? blom.typ : 'solros', L.bedX + svaj, toppY + r * 0.15, r, G.t, Math.sin(G.t * 0.9) * 0.06);
    }
  }

  // vatten som rinner (efter vattensteget)
  if (G.vattna > 0) {
    for (let i = 0; i < 7; i++) {
      const p = (G.vattna * 1.6 + i * 0.17) % 1;
      const x = L.bedX - L.bedW * 0.18 + (i * 0.07) * L.bedW;
      const y = top - L.bedH * 0.35 + p * L.bedH * 0.5;
      el(x, y, 3.4, 5.4, 'rgba(110,185,225,' + (0.75 - p * 0.5).toFixed(2) + ')');
    }
  }
}

/* ---------------- hyllan ---------------- */
function drawHyllan() {
  const y = L.shelfY, r = L.slotR;
  for (let i = 0; i < 3; i++) {
    const x = L.slotX(i);
    el(x, y, r * 1.16, r * 1.16, 'rgba(255,255,255,.42)');
    ctx.beginPath(); ctx.arc(x, y, r * 1.12, 0, Math.PI * 2);
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(120,110,95,.35)';
    if (!G.blommor[i]) ctx.setLineDash([4, 4]);
    ctx.stroke(); ctx.setLineDash([]);
    if (G.blommor[i]) {
      const b = G.blommor[i];
      const pop = (i === G.blommor.length - 1 && G.t - G.wiggle < 1.2) ? 1 + 0.10 * Math.sin(G.t * 12) : 1;
      drawBlomma(b.typ, x, y + r * 0.06, r * 0.72 * pop, G.t, Math.sin(G.t * 1.3 + i) * 0.1);
    } else {
      text('?', x, y + 1, r * 1.0, 'rgba(120,110,95,.40)', 'center');
    }
  }
}

/* ---------------- stegkorten ---------------- */
function ikon(id, x, y, s) {
  // ritas i en ruta s×s med mitten (x, y)
  ctx.save();
  ctx.translate(x, y);
  const u = s / 100;
  if (id === 'jord') {
    // jordhög med spade
    ctx.beginPath();
    ctx.moveTo(-40 * u, 22 * u);
    ctx.quadraticCurveTo(-18 * u, -26 * u, 10 * u, -6 * u);
    ctx.quadraticCurveTo(32 * u, 12 * u, 40 * u, 22 * u);
    ctx.closePath();
    ctx.fillStyle = COL.soil; ctx.fill();
    el(-12 * u, 14 * u, 12 * u, 5 * u, COL.soilL);
    el(14 * u, 18 * u, 8 * u, 3.4 * u, COL.soilD);
    ctx.strokeStyle = COL.woodD; ctx.lineWidth = 5 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(24 * u, -34 * u); ctx.lineTo(8 * u, 4 * u); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 6 * u); ctx.quadraticCurveTo(12 * u, 12 * u, 16 * u, 24 * u);
    ctx.quadraticCurveTo(4 * u, 20 * u, 0, 6 * u);
    ctx.fillStyle = '#b8bec4'; ctx.fill();
  } else if (id === 'fro') {
    el(0, 4 * u, 26 * u, 34 * u, '#8a5a2b');
    el(0, 4 * u, 26 * u, 34 * u, '#8a5a2b');
    ctx.save(); ctx.translate(0, 4 * u); ctx.rotate(-0.35);
    el(0, 0, 25 * u, 33 * u, '#9a6533');
    el(-9 * u, -10 * u, 8 * u, 12 * u, 'rgba(255,235,200,.55)');
    ctx.restore();
    ctx.strokeStyle = 'rgba(90,60,30,.5)'; ctx.lineWidth = 2 * u;
    ctx.beginPath(); ctx.arc(0, 4 * u, 18 * u, 0.4, 2.4); ctx.stroke();
  } else if (id === 'vatten') {
    // vattenkanna
    ctx.fillStyle = COL.water;
    rr(-26 * u, -12 * u, 44 * u, 36 * u, 8 * u); ctx.fill();
    ctx.strokeStyle = COL.waterD; ctx.lineWidth = 7 * u; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(18 * u, -2 * u); ctx.lineTo(36 * u, -22 * u); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(36 * u, -22 * u); ctx.lineTo(44 * u, -14 * u); ctx.stroke();
    ctx.beginPath(); ctx.arc(-6 * u, -12 * u, 13 * u, Math.PI, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = COL.waterD;
    rr(-34 * u, 2 * u, 10 * u, 18 * u, 4 * u); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.45)';
    rr(-20 * u, -6 * u, 10 * u, 22 * u, 4 * u); ctx.fill();
    [12, 26, 6].forEach((dx, i) => {
      const dy = 26 * u + i * 7 * u;
      ctx.beginPath();
      ctx.moveTo(dx * u, dy);
      ctx.quadraticCurveTo(dx * u + 5 * u, dy + 8 * u, dx * u, dy + 12 * u);
      ctx.quadraticCurveTo(dx * u - 5 * u, dy + 8 * u, dx * u, dy);
      ctx.fillStyle = 'rgba(110,185,225,.9)'; ctx.fill();
    });
  } else if (id === 'sol') {
    ctx.strokeStyle = COL.sunD; ctx.lineWidth = 6 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4 + 0.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 26 * u, Math.sin(a) * 26 * u);
      ctx.lineTo(Math.cos(a) * 40 * u, Math.sin(a) * 40 * u);
      ctx.stroke();
    }
    el(0, 0, 24 * u, 24 * u, COL.sun);
    el(-7 * u, -7 * u, 8 * u, 8 * u, 'rgba(255,255,255,.5)');
  }
  ctx.restore();
}

function drawKort() {
  STEG.forEach((s, i) => {
    const x = L.cardX(i) - L.cardW / 2, y = L.cardY;
    const w = L.cardW, h = L.cardH;
    const tagen = i < G.step;
    const arNasta = i === G.step && G.screen === 'spel';
    const dras = G.drag && G.drag.id === s.id;

    ctx.save();
    ctx.globalAlpha = tagen ? 0.42 : 1;
    ctx.shadowColor = 'rgba(60,50,40,.20)';
    ctx.shadowBlur = dras ? 18 : 6;
    ctx.shadowOffsetY = dras ? 8 : 3;
    rr(x, y, w, h, Math.min(16, w * 0.12));
    ctx.fillStyle = tagen ? 'rgba(240,240,230,.9)' : COL.paper;
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = tagen ? 0.42 : 1;
    // kant
    rr(x + 1.5, y + 1.5, w - 3, h - 3, Math.min(16, w * 0.12));
    ctx.lineWidth = arNasta ? 3.4 : 2.2;
    ctx.strokeStyle = arNasta ? COL.mintD : 'rgba(120,105,85,.45)';
    ctx.stroke();

    // hjälpmarkering efter två fel
    if (arNasta && G.hint) {
      const p = 0.5 + 0.5 * Math.sin(G.t * 5.2);
      ctx.save();
      rr(x - 5 - p * 6, y - 5 - p * 6, w + 10 + p * 12, h + 10 + p * 12, 20);
      ctx.strokeStyle = 'rgba(247,201,72,' + (0.35 + 0.5 * p).toFixed(2) + ')';
      ctx.lineWidth = 4 + p * 3; ctx.stroke();
      ctx.restore();
    }

    const ikS = Math.min(w * 0.62, h * 0.60);
    ikon(s.id, x + w / 2, y + h * 0.38, ikS);
    const fs = fitFont(s.namn, L.labelFs, w - 12, 9);
    text(s.namn, x + w / 2, y + h * 0.815, fs, tagen ? 'rgba(110,100,88,.55)' : COL.ink);

    if (tagen) {
      starPath(x + w - 15, y + 15, Math.min(12, w * 0.10));
      ctx.fillStyle = COL.star; ctx.fill();
    }
    ctx.restore();

    if (!tagen && !dras) G.hits.push({ kind: 'kort', id: s.id, x: x, y: y, w: w, h: h, cx: x + w / 2, cy: y + h / 2 });
  });

  // kortet som dras ritas överst
  if (G.drag) {
    const s = STEG.find(k => k.id === G.drag.id);
    if (s) {
      const w = L.cardW, h = L.cardH;
      const x = G.drag.x - G.drag.gx, y = G.drag.y - G.drag.gy;
      ctx.save();
      ctx.shadowColor = 'rgba(50,40,30,.3)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 10;
      rr(x, y, w, h, Math.min(16, w * 0.12));
      ctx.fillStyle = COL.paper; ctx.fill();
      ctx.restore();
      rr(x + 1.5, y + 1.5, w - 3, h - 3, Math.min(16, w * 0.12));
      ctx.lineWidth = 3.2; ctx.strokeStyle = COL.mintD; ctx.stroke();
      ikon(s.id, x + w / 2, y + h * 0.38, Math.min(w * 0.62, h * 0.60));
      text(s.namn, x + w / 2, y + h * 0.815, fitFont(s.namn, L.labelFs, w - 12, 9), COL.ink);
    }
  }
}

/* ---------------- skärmar ---------------- */
function drawSpel() {
  drawHyllan();
  drawKruka();
  drawVaxande();
  drawKort();

  // mjukt meddelande när något är fel
  if (G.wrongT > 0) {
    const a = Math.min(1, G.wrongT * 2);
    ctx.globalAlpha = a;
    const fs = clamp(W * 0.030, 13, 20);
    const tw = mw(ROST.fel, fs) + 32;
    rr(W / 2 - tw / 2, L.bedY + L.bedH * 0.66, tw, fs * 2.0, fs);
    ctx.fillStyle = 'rgba(255,250,243,.95)'; ctx.fill();
    text(ROST.fel, W / 2, L.bedY + L.bedH * 0.66 + fs, fs, COL.coralD);
    ctx.globalAlpha = 1;
  }
}

function drawIntro() {
  // krukan står tom i mitten, Kotten bredvid
  const gammalY = L.bedY;
  L.bedY -= H * 0.04;
  drawKruka();
  const kx = W * (L.portrait ? 0.5 : 0.34);
  const ky = L.bedY + L.bedH * 0.55;
  drawKotten(kx, ky, L.kW * 1.05, true);
  L.bedY = gammalY;

  const fs = clamp(Math.min(W * 0.075, H * 0.062), 22, 62);
  const ty = H * (L.portrait ? 0.26 : 0.30);
  ctx.save();
  ctx.fillStyle = 'rgba(255,250,243,.75)';
  rr(W / 2 - mw('Plantera!', fs) / 2 - 22, ty - fs * 0.72, mw('Plantera!', fs) + 44, fs * 1.44, fs * 0.42);
  ctx.fill();
  ctx.restore();
  text('Plantera!', W / 2, ty, fs, COL.ink);

  const by = H * (L.portrait ? 0.735 : 0.70);
  const r = clamp(Math.min(W, H) * 0.088, 30, 74);
  const h = drawVidare(W / 2, by, r, 'play', COL.mint);
  G.hits.push(h);
  G.startY = by;
  text(ROST.hjalp, W / 2, by + r + Math.min(26, H * 0.035), clamp(W * 0.026, 11, 17), COL.dim);
}

function drawFest() {
  const n = 3;
  const fs = clamp(Math.min(W * 0.056, H * 0.048), 18, 44);
  text(ROST.fest, W / 2, H * 0.13, fs, COL.ink);
  const sp = clamp(W * 0.26, 80, 300);
  const y = H * 0.52;
  const r = clamp(sp * 0.20, 20, 58);
  for (let i = 0; i < n; i++) {
    if (!G.blommor[i]) continue;
    const x = W / 2 + (i - 1) * sp;
    const wig = (G.wigIdx === i && G.t - G.wigT < 1.2) ? 1 : 0;
    // stjälk
    ctx.strokeStyle = COL.leafD; ctx.lineWidth = Math.max(3, r * 0.13); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, y + r * 1.5); ctx.quadraticCurveTo(x + 6, y + r * 0.9, x, y + r * 0.55); ctx.stroke();
    el(x - r * 0.55, y + r * 1.05, r * 0.42, r * 0.20, COL.leaf);
    el(x + r * 0.55, y + r * 1.25, r * 0.42, r * 0.20, COL.leafD);
    // blomma (vickar när den trycks)
    const rot = wig ? Math.sin(G.t * 16) * 0.20 : Math.sin(G.t * 1.4 + i) * 0.06;
    drawBlomma(G.blommor[i].typ, x, y - r * 0.1, r, G.t, rot);
    G.hits.push({ kind: 'blom', id: 'blom' + i, x: x - r * 2, y: y - r * 1.9, w: r * 4, h: r * 3.4, cx: x, cy: y });
  }
  const by = H * 0.845;
  const br = clamp(Math.min(W, H) * 0.078, 28, 66);
  G.hits.push(drawVidare(W / 2, by, br, 'igen', COL.coral));
  text(ROST.fest2, W / 2, H * 0.13 + fs * 0.95, clamp(W * 0.024, 10, 16), COL.dim);
}

/* ---------------- Kotten ---------------- */
function drawKotten(x, feet, size, wave) {
  if (!window.KOTTEN) return;
  ctx.save();
  el(x, feet - size * 0.02, size * 0.26, size * 0.055, 'rgba(60,80,50,.20)');
  KOTTEN.drawAtFeet(ctx, x, feet, size, { wave: !!wave });
  ctx.restore();
}

function drawVidare(cx, cy, r, typ, tint) {
  const p = 1 + 0.035 * Math.sin(G.t * 6.2);
  el(cx, cy + r * 0.10, r * 1.02, r * 0.98, 'rgba(60,80,50,.16)');
  el(cx, cy, r * p, r * p, tint || COL.mint);
  el(cx, cy, r * p * 0.88, r * p * 0.88, 'rgba(255,255,255,.22)');
  if (typ === 'play') {
    tri([cx - r * 0.24, cy - r * 0.36], [cx - r * 0.24, cy + r * 0.36], [cx + r * 0.40, cy], '#fffaf3');
  } else {
    ctx.strokeStyle = '#fffaf3'; ctx.lineWidth = r * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.40, -0.5, Math.PI * 1.55); ctx.stroke();
    // pilspets längs tangenten i bågens slutpunkt
    const a = Math.PI * 1.55, px = cx + Math.cos(a) * r * 0.40, py = cy + Math.sin(a) * r * 0.40;
    const tx = -Math.sin(a), ty = Math.cos(a);
    const nx = -ty, ny = tx;
    tri([px + tx * r * 0.20, py + ty * r * 0.20],
      [px - tx * r * 0.04 + nx * r * 0.16, py - ty * r * 0.04 + ny * r * 0.16],
      [px - tx * r * 0.04 - nx * r * 0.16, py - ty * r * 0.04 - ny * r * 0.16], '#fffaf3');
  }
  return { kind: 'knapp', id: typ === 'play' ? 'start' : 'igen', x: cx - r * p - 10, y: cy - r * p - 10, w: (r * p + 10) * 2, h: (r * p + 10) * 2, cx: cx, cy: cy };
}

/* ---------------- spelregler ---------------- */
function nyOmgang(tyst) {
  G.screen = 'spel';
  G.step = 0; G.grow = 0; G.fardigT = 0; G.misses = 0; G.hint = false;
  G.wrongT = 0; G.vattna = 0; G.klarNu = false; G.till = 0;
  G.firstRight = 0; G.stepMissed = false; report('round_start');
  if (tyst) speak(ROST.intro, true); else speak(ROST.fraga, true);
}

function start() {
  G.ord = shuffle(BLOM).map(b => ({ typ: b.typ, namn: b.namn, hogd: b.hogd }));
  G.blommor = [];
  G.runda = 0;
  G.wiggle = -9; G.wigIdx = -1;
  audio(); SND.tryck();
  nyOmgang(true);
  layout();
}

function tryStep(id) {
  if (G.screen !== 'spel') return false;
  const rätt = STEG[G.step].id;
  if (id === rätt) {
    if (!G.stepMissed) G.firstRight++;
    G.stepMissed = false;
    G.step++;
    G.misses = 0; G.hint = false; G.wrongT = 0;
    speak(STEG[G.step - 1].line, true);
    if (id === 'jord') SND.jord();
    else if (id === 'fro') SND.fro();
    else if (id === 'vatten') { SND.vatten(); G.vattna = 1; }
    else if (id === 'sol') { SND.sol(); G.solT = 1; G.grow = 0; G.fardigT = 0; G.klarNu = false; }
    return true;
  }
  if (!G.stepMissed) { G.stepMissed = true; report('hint'); }
  G.misses++;
  G.wrongT = 0.9;
  SND.fel();
  speak(ROST.fel, true);
  if (G.misses >= 2) { G.hint = true; G.misses = 0; }
  return false;
}

function klarBlomma() {
  if (G.klarNu) return;
  G.klarNu = true;
  report('round_done', Math.round(G.firstRight * 100 / STEG.length));
  const b = G.ord[G.runda];
  G.blommor.push(b);
  G.wiggle = G.t;
  SND.blom();
  speak('En ' + b.namn + '! Vad fin den blev!', true);
  for (let i = 0; i < 26; i++) {
    G.conf.push({
      x: L.bedX + (Math.random() - 0.5) * L.bedW * 1.6,
      y: L.bedY - L.bedH * 0.35 + (Math.random() - 0.5) * L.bedH * 0.5,
      vx: (Math.random() - 0.5) * 120, vy: -Math.random() * 150 - 40,
      a: Math.random() * 6.28, va: (Math.random() - 0.5) * 10,
      s: 6 + Math.random() * 7, liv: 1.4,
      col: ['#f7c948', '#ef8064', '#7bcbb6', '#fdfbef'][i % 4]
    });
  }
  G.till = G.t + 2.3;
  if (G.blommor.length >= 3) G.tillFest = G.t + 2.6;
}

function nästaOmgang() {
  G.runda++;
  G.step = 0; G.grow = 0; G.fardigT = 0; G.misses = 0; G.hint = false;
  G.klarNu = false; G.vattna = 0; G.till = 0;
  G.firstRight = 0; G.stepMissed = false; report('round_start');
  layout();
  speak(ROST.fraga, true);
}

function update(dt) {
  G.t += dt;
  if (G.wrongT > 0) G.wrongT = Math.max(0, G.wrongT - dt);
  if (G.vattna > 0) G.vattna = Math.max(0, G.vattna - dt * 0.55);
  if (G.solT > 0) G.solT = Math.max(0, G.solT - dt * 0.5);

  if (G.screen === 'spel' && G.step >= 4) {
    if (G.grow < 1) G.grow = Math.min(1, G.grow + dt / 1.6);
    else if (!G.klarNu) {
      G.fardigT += dt;
      if (G.fardigT > 0.9) klarBlomma();
    }
  }
  if (G.till && G.t > G.till) {
    G.till = 0;
    if (G.blommor.length < 3) nästaOmgang();
  }
  if (G.tillFest && G.t > G.tillFest) {
    G.tillFest = 0;
    G.screen = 'fest';
    SND.win();
    speak(ROST.fest, true);
    setTimeout(() => speak(ROST.fest2), 2600);
  }
  for (let i = G.conf.length - 1; i >= 0; i--) {
    const c = G.conf[i];
    c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 320 * dt;
    c.a += c.va * dt; c.liv -= dt;
    if (c.liv <= 0) G.conf.splice(i, 1);
  }
}

/* ---------------- pek ---------------- */
function hit(x, y) {
  for (let i = G.hits.length - 1; i >= 0; i--) {
    const h = G.hits[i];
    if (x >= h.x && x <= h.x + h.w && y >= h.y && y <= h.y + h.h) return h;
  }
  return null;
}

function overKruka(x, y) {
  return Math.abs(x - L.bedX) < L.bedW * 0.62 &&
    y > L.bedY - L.bedH * 0.95 && y < L.bedY + L.bedH * 0.62;
}

function onDown(x, y) {
  audio();
  const h = hit(x, y);
  if (!h) return;
  if (h.kind === 'knapp') {
    SND.tryck();
    if (h.id === 'start') start();
    else if (h.id === 'igen') { if (window.__rostStopp) window.__rostStopp(); G.screen = 'intro'; G.blommor = []; G.step = 0; G.grow = 0; speak(ROST.intro, true); }
    return;
  }
  if (h.kind === 'blom') {
    const i = parseInt(h.id.slice(4), 10);
    G.wigIdx = i; G.wigT = G.t;
    SND.fro();
    if (G.blommor[i]) speak('En ' + G.blommor[i].namn + '!', true);
    return;
  }
  if (h.kind === 'kort') {
    G.drag = { id: h.id, x: x, y: y, sx: x, sy: y, gx: x - h.x, gy: y - h.y, moved: false };
    SND.lyft();
  }
}

function onMove(x, y) {
  const d = G.drag;
  if (!d) return;
  d.x = x; d.y = y;
  if (Math.abs(x - d.sx) + Math.abs(y - d.sy) > 10) d.moved = true;
}

function onUp(x, y) {
  const d = G.drag;
  if (!d) return;
  G.drag = null;
  if (d.moved && !overKruka(x, y)) return;   // släppt utanför: kortet går tillbaka
  tryStep(d.id);
}

cv.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  try { cv.setPointerCapture(e.pointerId); } catch (err) {}
  const r = cv.getBoundingClientRect();
  onDown(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointermove', (e) => {
  if (!G.drag) return;
  e.preventDefault();
  const r = cv.getBoundingClientRect();
  onMove(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointerup', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('pointercancel', (e) => {
  const r = cv.getBoundingClientRect();
  onUp(e.clientX - r.left, e.clientY - r.top);
});
cv.addEventListener('contextmenu', (e) => e.preventDefault());

/* ---------------- loop ---------------- */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  try {
    update(dt);
    if (W !== window.innerWidth || H !== window.innerHeight) resize();
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    G.hits = [];
    drawBakgrund();
    if (G.screen === 'intro') drawIntro();
    else if (G.screen === 'spel') drawSpel();
    else drawFest();
    for (const c of G.conf) {
      ctx.save();
      ctx.translate(c.x, c.y); ctx.rotate(c.a);
      ctx.globalAlpha = Math.min(1, c.liv);
      ctx.fillStyle = c.col;
      ctx.fillRect(-c.s / 2, -c.s / 2, c.s, c.s * 0.6);
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } catch (e) {
    window.__errs.push(e.message);
  }
  requestAnimationFrame(frame);
}

/* ---------------- start ---------------- */
resize();
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
T0 = performance.now();
G.ord = shuffle(BLOM);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
requestAnimationFrame(frame);

/* ---------------- testkrok ---------------- */
window.__pl = {
  state() {
    return {
      screen: G.screen, step: G.step, runda: G.runda, grow: +G.grow.toFixed(2),
      nasta: (G.screen === 'spel' && G.step < 4) ? STEG[G.step].id : null,
      blommor: G.blommor.map(b => b.namn), hints: G.hint, misses: G.misses,
      hits: G.hits.map(h => h.id), errs: window.__errs.slice(), size: [W, H]
    };
  },
  start() { start(); return this.state(); },
  tryStep(id) { tryStep(id); return this.state(); },
  tap(id) {
    const h = G.hits.find(k => k.id === id);
    if (!h) return null;
    onDown(h.cx !== undefined ? h.cx : h.x + h.w / 2, h.cy !== undefined ? h.cy : h.y + h.h / 2);
    onUp(h.cx !== undefined ? h.cx : h.x + h.w / 2, h.cy !== undefined ? h.cy : h.y + h.h / 2);
    return this.state();
  },
  drag(id) {
    const h = G.hits.find(k => k.id === id);
    if (!h) return null;
    onDown(h.cx !== undefined ? h.cx : h.x + h.w / 2, h.cy !== undefined ? h.cy : h.y + h.h / 2);
    onMove((h.cx + L.bedX) / 2, (h.cy + L.bedY) / 2);
    onMove(L.bedX, L.bedY);
    onUp(L.bedX, L.bedY);
    return this.state();
  },
  snabba(sek) { G.t += sek; G.grow = 1; G.fardigT = 3; if (G.step === 4) klarBlomma(); if (G.till) { G.till = G.t - 0.01; } return this.state(); },
  nästa() { nästaOmgang(); return this.state(); },
  fest() {
    G.tillFest = 0;
    G.blommor = G.ord.slice(0, 3).map(b => ({ typ: b.typ, namn: b.namn, hogd: b.hogd }));
    G.screen = 'fest'; layout(); return this.state();
  },
  pause() { G.pause = true; }
};