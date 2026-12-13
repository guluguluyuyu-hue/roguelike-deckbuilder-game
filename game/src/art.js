// Procedural painted art: gradient skies, the spire, battle halls and every creature,
// drawn with canvas shapes so the game needs no image files and works fully offline.

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}
function blob(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function ridge(ctx, w, h, base, amp, color, seed) {
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, h);
  let s = seed;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let x = 0; x <= w; x += w / 14) ctx.lineTo(x, base - rnd() * amp);
  ctx.lineTo(w, h); ctx.closePath(); ctx.fill();
}

/** Paint the full-screen backdrop for a scene: 'title' | 'map' | 'battle' | 'boss' | 'calm'. */
export function paintBackground(canvas, scene, t = 0) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = window.innerWidth, h = window.innerHeight;
  if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const boss = scene === 'boss';
  ctx.fillStyle = grad(ctx, 0, 0, 0, h, boss
    ? [[0, '#1c0714'], [0.45, '#3a0f24'], [0.75, '#571f2e'], [1, '#14060f']]
    : [[0, '#0d0a26'], [0.42, '#2b1a4a'], [0.72, '#5a2a4e'], [1, '#160b20']]);
  ctx.fillRect(0, 0, w, h);

  // stars
  let s = 12345;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  ctx.fillStyle = 'rgba(255,244,214,.8)';
  for (let i = 0; i < 130; i++) {
    const x = rnd() * w, y = rnd() * h * 0.55, r = rnd() * 1.5 + 0.4;
    ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t * 0.7 + i));
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // moon with halo
  const mx = w * 0.82, my = h * 0.16;
  blob(ctx, mx, my, 190, boss ? 'rgba(255,110,90,.30)' : 'rgba(255,214,150,.30)');
  ctx.fillStyle = boss ? '#ffb59a' : '#ffeec4';
  ctx.beginPath(); ctx.arc(mx, my, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(190,150,110,.35)';
  for (const [dx, dy, r] of [[-14, 8, 9], [16, -12, 7], [6, 20, 6]]) { ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, 7); ctx.fill(); }

  if (scene === 'battle' || boss) {
    // ruined hall: arches and columns silhouettes, ember-lit floor
    ctx.fillStyle = 'rgba(12,6,20,.55)';
    for (let i = 0; i < 6; i++) {
      const x = (w / 6) * i + w / 24;
      ctx.fillRect(x, h * 0.16, 34, h * 0.72);
      ctx.beginPath(); ctx.arc(x + 17 + w / 12, h * 0.16, w / 12, Math.PI, 0); ctx.lineWidth = 26;
      ctx.strokeStyle = 'rgba(12,6,20,.55)'; ctx.stroke();
    }
    blob(ctx, w * 0.5, h * 0.42, w * 0.42, boss ? 'rgba(255,80,50,.20)' : 'rgba(255,150,70,.16)');
    ctx.fillStyle = grad(ctx, 0, h * 0.78, 0, h, [[0, 'rgba(40,20,34,0)'], [0.25, '#241126'], [1, '#0d0512']]);
    ctx.fillRect(0, h * 0.78, w, h * 0.22);
    ctx.strokeStyle = 'rgba(242,181,68,.16)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(w / 2, h * 0.9, w * 0.36, h * 0.055, 0, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(w / 2, h * 0.9, w * 0.24, h * 0.036, 0, 0, 7); ctx.stroke();
  } else {
    // the spire itself, centre stage, windows lit
    const cx = w * (scene === 'title' ? 0.5 : 0.5), base = h * 1.02, top = h * 0.05;
    ridge(ctx, w, h, h * 0.86, h * 0.16, 'rgba(26,14,44,.85)', 777);
    const tw = Math.min(190, w * 0.15);
    ctx.fillStyle = grad(ctx, cx - tw, 0, cx + tw, 0, [[0, '#12081f'], [0.5, '#2c1a44'], [1, '#0d0618']]);
    ctx.beginPath();
    ctx.moveTo(cx - tw, base); ctx.lineTo(cx - tw * 0.34, top + h * 0.16);
    ctx.lineTo(cx, top); ctx.lineTo(cx + tw * 0.34, top + h * 0.16); ctx.lineTo(cx + tw, base);
    ctx.closePath(); ctx.fill();
    // glowing crown
    blob(ctx, cx, top + 6, 130, 'rgba(255,150,60,.55)');
    ctx.fillStyle = '#ffd98a'; ctx.beginPath(); ctx.arc(cx, top + 4, 9 + Math.sin(t * 2.4) * 1.6, 0, 7); ctx.fill();
    // lit windows spiralling up
    let ws = 999;
    const wrnd = () => { ws = (ws * 16807) % 2147483647; return ws / 2147483647; };
    for (let i = 0; i < 46; i++) {
      const p = i / 46, y = base - p * (base - top - h * 0.1);
      const half = tw * (1 - p * 0.66) * 0.8;
      const x = cx + Math.sin(p * 12.5) * half * 0.75 + (wrnd() - 0.5) * 14;
      ctx.fillStyle = wrnd() > 0.3 ? 'rgba(255,196,92,.95)' : 'rgba(140,200,255,.8)';
      ctx.globalAlpha = 0.55 + 0.45 * Math.sin(t * 1.7 + i * 2.1);
      ctx.fillRect(x, y, 5, 8);
    }
    ctx.globalAlpha = 1;
    ridge(ctx, w, h, h * 0.97, h * 0.1, '#0a0514', 31337);
  }

  // drifting embers
  for (let i = 0; i < 42; i++) {
    const speed = 14 + (i % 7) * 5;
    const x = ((i * 173.3 + Math.sin(t * 0.9 + i) * 26) % w + w) % w;
    const y = h - ((t * speed + i * 97.7) % (h + 40));
    ctx.fillStyle = i % 3 ? 'rgba(255,160,70,.85)' : 'rgba(255,214,140,.95)';
    ctx.globalAlpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 2 + i * 1.7));
    ctx.beginPath(); ctx.arc(x, y, 1.4 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // vignette
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.42, w / 2, h / 2, Math.max(w, h) * 0.78);
  v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
}

/** Card art: a rich gradient sky with silhouetted peaks and a soft glow behind the glyph. */
export function cardArtStyle(hue) {
  return `background:
    radial-gradient(circle at 50% 38%, hsla(${hue},95%,72%,.95), hsla(${hue},85%,46%,.55) 42%, transparent 72%),
    linear-gradient(180deg, hsl(${hue},62%,30%), hsl(${(hue + 40) % 360},58%,16%));`;
}

/* ---------------- creatures ---------------- */
const PALETTES = {
  imp: ['#ff9a5c', '#c24a1e', '#5e1f0c'], slime: ['#9fe8b0', '#3f9e5f', '#17452a'],
  cultist: ['#8a6db3', '#4a3566', '#1d1229'], skeleton: ['#efe6d0', '#b8a888', '#4c4232'],
  bat: ['#7a6fd0', '#43357e', '#191233'], golem: ['#c9a37a', '#7a5a3a', '#33241a'],
  spider: ['#b18cff', '#5e3a8f', '#241238'], witch: ['#ff8fb0', '#8f2a52', '#33101f'],
  knight: ['#aebdd6', '#54678a', '#1c2438'], wraith: ['#bfe9ff', '#5a93b8', '#16303f'],
  warden: ['#ffb59a', '#a03a2a', '#2c0f0c'], hero: ['#ffd98a', '#c2762a', '#40260c'],
};

export function drawCreature(canvas, kind, t = 0, elite = false) {
  const dpr = 2, W = 210, H = 240;
  if (canvas.width !== W * dpr) { canvas.width = W * dpr; canvas.height = H * dpr; }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const [light, mid, dark] = PALETTES[kind] || PALETTES.imp;
  const bob = Math.sin(t * 2.1 + W) * 4;
  const cx = W / 2, cy = H * 0.52 + bob;
  blob(ctx, cx, cy, 104, elite ? 'rgba(255,90,60,.34)' : 'rgba(160,120,255,.22)');
  ctx.lineCap = 'round';

  const body = (x, y, rx, ry) => {
    ctx.fillStyle = grad(ctx, x, y - ry, x, y + ry, [[0, light], [0.55, mid], [1, dark]]);
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill();
  };
  const eyes = (x, y, gap, r, color = '#ffe9a8') => {
    for (const d of [-gap, gap]) {
      blob(ctx, x + d, y, r * 3.4, 'rgba(255,200,90,.5)');
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x + d, y, r, 0, 7); ctx.fill();
      ctx.fillStyle = '#1a0d04'; ctx.beginPath(); ctx.arc(x + d, y, r * 0.45, 0, 7); ctx.fill();
    }
  };
  const limb = (x1, y1, x2, y2, wdt, color = dark) => {
    ctx.strokeStyle = color; ctx.lineWidth = wdt;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + 12, x2, y2); ctx.stroke();
  };
  const horn = (x, y, dir, len) => {
    ctx.fillStyle = '#efe0c4'; ctx.beginPath();
    ctx.moveTo(x, y); ctx.quadraticCurveTo(x + dir * len * 0.7, y - len * 0.5, x + dir * len, y - len);
    ctx.quadraticCurveTo(x + dir * len * 0.25, y - len * 0.45, x + dir * 8, y + 6);
    ctx.closePath(); ctx.fill();
  };

  if (kind === 'slime') {
    body(cx, cy + 34, 72, 58);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.ellipse(cx - 30, cy + 2, 20, 12, -0.5, 0, 7); ctx.fill();
    eyes(cx, cy + 26, 22, 7, '#eaffea');
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy + 46, 16, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    for (const d of [-46, 0, 46]) { ctx.fillStyle = mid; ctx.beginPath(); ctx.arc(cx + d, cy + 88, 13, 0, 7); ctx.fill(); }
  } else if (kind === 'bat') {
    const flap = Math.sin(t * 7) * 20;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = grad(ctx, cx, cy, cx + dir * 96, cy, [[0, mid], [1, dark]]);
      ctx.beginPath(); ctx.moveTo(cx + dir * 18, cy - 8);
      ctx.quadraticCurveTo(cx + dir * 70, cy - 58 - flap, cx + dir * 98, cy - 26 - flap);
      ctx.quadraticCurveTo(cx + dir * 74, cy - 6, cx + dir * 82, cy + 22);
      ctx.quadraticCurveTo(cx + dir * 52, cy + 4, cx + dir * 40, cy + 30);
      ctx.quadraticCurveTo(cx + dir * 26, cy + 8, cx + dir * 16, cy + 18);
      ctx.closePath(); ctx.fill();
    }
    body(cx, cy + 8, 34, 42);
    horn(cx - 18, cy - 30, -1, 22); horn(cx + 18, cy - 30, 1, 22);
    eyes(cx, cy - 8, 13, 6, '#ffb3b8');
    ctx.fillStyle = '#fff'; for (const d of [-8, 8]) { ctx.beginPath(); ctx.moveTo(cx + d - 4, cy + 12); ctx.lineTo(cx + d + 4, cy + 12); ctx.lineTo(cx + d, cy + 24); ctx.closePath(); ctx.fill(); }
  } else if (kind === 'spider') {
    for (const dir of [-1, 1]) for (let i = 0; i < 4; i++) {
      const ly = cy - 26 + i * 22, sway = Math.sin(t * 3 + i * 1.4) * 5;
      ctx.strokeStyle = dark; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.moveTo(cx + dir * 34, ly);
      ctx.quadraticCurveTo(cx + dir * 84, ly - 34 + sway, cx + dir * 96, ly + 46);
      ctx.stroke();
    }
    body(cx, cy + 26, 56, 48); body(cx, cy - 22, 36, 32);
    ctx.fillStyle = 'rgba(255,90,90,.8)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 30, 14, 20, 0, 0, 7); ctx.fill();
    eyes(cx, cy - 28, 13, 6, '#ffb3b8'); eyes(cx, cy - 12, 20, 4, '#ffb3b8');
    ctx.strokeStyle = '#efe0c4'; ctx.lineWidth = 4;
    for (const d of [-12, 12]) { ctx.beginPath(); ctx.moveTo(cx + d, cy + 2); ctx.lineTo(cx + d * 0.6, cy + 18); ctx.stroke(); }
  } else if (kind === 'golem') {
    limb(cx - 52, cy - 16, cx - 82, cy + 66, 30, mid); limb(cx + 52, cy - 16, cx + 82, cy + 66, 30, mid);
    body(cx, cy + 16, 62, 66);
    ctx.fillStyle = grad(ctx, cx, cy - 88, cx, cy - 30, [[0, light], [1, mid]]);
    ctx.beginPath(); ctx.roundRect(cx - 30, cy - 88, 60, 52, 12); ctx.fill();
    eyes(cx, cy - 64, 14, 5.5, '#ffd98a');
    ctx.strokeStyle = dark; ctx.lineWidth = 3;
    for (const [x, y, len, ang] of [[-30, 0, 34, 0.8], [24, 26, 28, -0.6], [-8, 48, 24, 1.2]]) {
      ctx.beginPath(); ctx.moveTo(cx + x, cy + y); ctx.lineTo(cx + x + Math.cos(ang) * len, cy + y + Math.sin(ang) * len); ctx.stroke();
    }
    blob(ctx, cx, cy + 14, 44, 'rgba(255,150,60,.55)');
    ctx.fillStyle = '#ffcf87'; ctx.beginPath(); ctx.arc(cx, cy + 14, 13 + Math.sin(t * 3) * 2, 0, 7); ctx.fill();
    limb(cx - 26, cy + 74, cx - 34, cy + 104, 24, dark); limb(cx + 26, cy + 74, cx + 34, cy + 104, 24, dark);
  } else if (kind === 'cultist' || kind === 'witch') {
    ctx.fillStyle = grad(ctx, cx, cy - 70, cx, cy + 100, [[0, mid], [1, dark]]);
    ctx.beginPath(); ctx.moveTo(cx, cy - 78);
    ctx.quadraticCurveTo(cx + 58, cy - 30, cx + 66, cy + 96);
    ctx.quadraticCurveTo(cx, cy + 78, cx - 66, cy + 96);
    ctx.quadraticCurveTo(cx - 58, cy - 30, cx, cy - 78); ctx.fill();
    ctx.fillStyle = '#150b20'; ctx.beginPath(); ctx.ellipse(cx, cy - 34, 27, 31, 0, 0, 7); ctx.fill();
    eyes(cx, cy - 38, 11, 5, kind === 'witch' ? '#ff9ac4' : '#c9a8ff');
    if (kind === 'witch') {
      ctx.fillStyle = dark;
      ctx.beginPath(); ctx.ellipse(cx, cy - 66, 52, 12, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.moveTo(cx - 28, cy - 68); ctx.quadraticCurveTo(cx + 6, cy - 128, cx + 34, cy - 140);
      ctx.quadraticCurveTo(cx + 22, cy - 96, cx + 28, cy - 68); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2b544'; ctx.fillRect(cx - 28, cy - 76, 56, 8);
    }
    limb(cx + 40, cy + 6, cx + 74, cy - 44, 13, mid);
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(cx + 74, cy + 66); ctx.lineTo(cx + 78, cy - 78); ctx.stroke();
    blob(ctx, cx + 78, cy - 86, 30, kind === 'witch' ? 'rgba(255,110,170,.65)' : 'rgba(170,130,255,.6)');
    ctx.fillStyle = kind === 'witch' ? '#ffb3d1' : '#d9c8ff';
    ctx.beginPath(); ctx.arc(cx + 78, cy - 86, 9 + Math.sin(t * 3.4) * 1.6, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(242,181,68,.9)'; ctx.beginPath(); ctx.arc(cx, cy + 22, 7, 0, 7); ctx.fill();
  } else if (kind === 'skeleton' || kind === 'knight') {
    if (kind === 'knight') {
      ctx.fillStyle = 'rgba(140,30,44,.9)';
      ctx.beginPath(); ctx.moveTo(cx - 44, cy - 40); ctx.quadraticCurveTo(cx - 84, cy + 40, cx - 58, cy + 100);
      ctx.lineTo(cx - 20, cy + 88); ctx.quadraticCurveTo(cx - 36, cy + 20, cx - 30, cy - 44); ctx.closePath(); ctx.fill();
    }
    limb(cx - 40, cy - 6, cx - 70, cy + 52, 15, mid); limb(cx + 40, cy - 6, cx + 72, cy + 34, 15, mid);
    body(cx, cy + 22, 46, 58);
    ctx.strokeStyle = 'rgba(20,14,26,.5)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, cy + 2 + i * 18, 30 - i * 4, 0.2 * Math.PI, 0.8 * Math.PI); ctx.stroke(); }
    ctx.fillStyle = grad(ctx, cx, cy - 92, cx, cy - 34, [[0, light], [1, mid]]);
    ctx.beginPath(); ctx.ellipse(cx, cy - 62, 30, 34, 0, 0, 7); ctx.fill();
    if (kind === 'knight') {
      ctx.fillStyle = '#c23a4a';
      ctx.beginPath(); ctx.moveTo(cx, cy - 96); ctx.quadraticCurveTo(cx + 34, cy - 104, cx + 44, cy - 72);
      ctx.quadraticCurveTo(cx + 18, cy - 84, cx, cy - 82); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#141c2c'; ctx.fillRect(cx - 20, cy - 68, 40, 8);
      eyes(cx, cy - 64, 11, 4, '#ff8a7a');
      ctx.strokeStyle = '#dfe8f5'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx + 72, cy + 34); ctx.lineTo(cx + 96, cy - 42); ctx.stroke();
      ctx.strokeStyle = '#f2b544'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx + 60, cy + 22); ctx.lineTo(cx + 84, cy + 40); ctx.stroke();
    } else {
      ctx.fillStyle = '#17101f';
      for (const d of [-12, 12]) { ctx.beginPath(); ctx.ellipse(cx + d, cy - 64, 8, 10, 0, 0, 7); ctx.fill(); }
      eyes(cx, cy - 64, 12, 3.6, '#9fe8ff');
      ctx.strokeStyle = dark; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(cx + i * 7, cy - 38); ctx.lineTo(cx + i * 7, cy - 28); ctx.stroke(); }
      ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx + 66, cy + 6, 52, -1.15, 1.15); ctx.stroke();
      ctx.strokeStyle = 'rgba(240,230,210,.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + 66 + Math.cos(-1.15) * 52, cy + 6 + Math.sin(-1.15) * 52);
      ctx.lineTo(cx + 66 + Math.cos(1.15) * 52, cy + 6 + Math.sin(1.15) * 52); ctx.stroke();
    }
    limb(cx - 20, cy + 76, cx - 26, cy + 104, 15, dark); limb(cx + 20, cy + 76, cx + 26, cy + 104, 15, dark);
  } else if (kind === 'wraith') {
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = grad(ctx, cx, cy - 84, cx, cy + 104, [[0, light], [0.5, mid], [1, 'rgba(22,48,63,0)']]);
    ctx.beginPath(); ctx.moveTo(cx, cy - 86);
    ctx.quadraticCurveTo(cx + 56, cy - 40, cx + 48, cy + 40);
    for (let i = 0; i < 5; i++) ctx.quadraticCurveTo(cx + 38 - i * 19, cy + 78 + (i % 2) * 22, cx + 28 - i * 19, cy + 46);
    ctx.quadraticCurveTo(cx - 56, cy - 40, cx, cy - 86); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#0c2233'; ctx.beginPath(); ctx.ellipse(cx, cy - 44, 24, 28, 0, 0, 7); ctx.fill();
    eyes(cx, cy - 48, 10, 5, '#bfe9ff');
    ctx.strokeStyle = 'rgba(191,233,255,.8)'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.ellipse(cx, cy - 24, 7, 11, 0, 0, 7); ctx.stroke();
    limb(cx - 42, cy, cx - 78, cy + 30 + Math.sin(t * 2.6) * 7, 12, mid);
    limb(cx + 42, cy, cx + 78, cy + 30 - Math.sin(t * 2.6) * 7, 12, mid);
  } else if (kind === 'warden') {
    // great ash dragon: wings, horns, ember chest
    const flap = Math.sin(t * 1.8) * 12;
    for (const dir of [-1, 1]) {
      ctx.fillStyle = grad(ctx, cx, cy - 30, cx + dir * 104, cy - 90, [[0, mid], [1, dark]]);
      ctx.beginPath(); ctx.moveTo(cx + dir * 26, cy - 34);
      ctx.quadraticCurveTo(cx + dir * 78, cy - 104 - flap, cx + dir * 104, cy - 96 - flap);
      ctx.quadraticCurveTo(cx + dir * 82, cy - 52, cx + dir * 92, cy - 18);
      ctx.quadraticCurveTo(cx + dir * 62, cy - 34, cx + dir * 58, cy + 2);
      ctx.quadraticCurveTo(cx + dir * 40, cy - 18, cx + dir * 28, cy + 6);
      ctx.closePath(); ctx.fill();
    }
    limb(cx - 44, cy + 10, cx - 78, cy + 66, 20, mid); limb(cx + 44, cy + 10, cx + 78, cy + 66, 20, mid);
    body(cx, cy + 26, 54, 62);
    blob(ctx, cx, cy + 34, 52, 'rgba(255,120,50,.6)');
    ctx.fillStyle = '#ffcf87'; ctx.beginPath(); ctx.arc(cx, cy + 34, 15 + Math.sin(t * 2.8) * 2.4, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(44,15,12,.55)'; ctx.lineWidth = 4;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(cx, cy + 6 + i * 20, 36 - i * 5, 0.25 * Math.PI, 0.75 * Math.PI); ctx.stroke(); }
    body(cx, cy - 58, 36, 40);
    horn(cx - 26, cy - 84, -1, 40); horn(cx + 26, cy - 84, 1, 40);
    eyes(cx, cy - 64, 14, 6, '#ffb59a');
    ctx.fillStyle = '#fff2df';
    for (const d of [-16, -6, 6, 16]) { ctx.beginPath(); ctx.moveTo(cx + d - 4, cy - 36); ctx.lineTo(cx + d + 4, cy - 36); ctx.lineTo(cx + d, cy - 22); ctx.closePath(); ctx.fill(); }
    ctx.strokeStyle = dark; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(cx, cy - 44, 22, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
    limb(cx - 24, cy + 82, cx - 32, cy + 106, 18, dark); limb(cx + 24, cy + 82, cx + 32, cy + 106, 18, dark);
  } else if (kind === 'hero') {
    // the Lantern Keeper: hooded cloak, glowing lantern, ember sword
    ctx.fillStyle = grad(ctx, cx, cy - 80, cx, cy + 104, [[0, '#5a3a6e'], [0.6, '#33204a'], [1, '#180d28']]);
    ctx.beginPath(); ctx.moveTo(cx, cy - 84);
    ctx.quadraticCurveTo(cx + 54, cy - 36, cx + 60, cy + 100);
    ctx.quadraticCurveTo(cx, cy + 84, cx - 60, cy + 100);
    ctx.quadraticCurveTo(cx - 54, cy - 36, cx, cy - 84); ctx.fill();
    ctx.strokeStyle = 'rgba(242,181,68,.75)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx - 48, cy + 92); ctx.quadraticCurveTo(cx, cy + 76, cx + 48, cy + 92); ctx.stroke();
    ctx.fillStyle = '#241233'; ctx.beginPath(); ctx.ellipse(cx, cy - 46, 25, 29, 0, 0, 7); ctx.fill();
    eyes(cx, cy - 50, 10, 4.6, '#ffd98a');
    ctx.fillStyle = '#f2b544'; ctx.beginPath(); ctx.arc(cx, cy - 84, 6, 0, 7); ctx.fill();
    // scarf
    ctx.fillStyle = '#c24a3a';
    ctx.beginPath(); ctx.ellipse(cx, cy - 16, 26, 10, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(cx + 18, cy - 14);
    ctx.quadraticCurveTo(cx + 52 + Math.sin(t * 2.2) * 6, cy + 6, cx + 46, cy + 40);
    ctx.quadraticCurveTo(cx + 30, cy + 16, cx + 14, cy + 2); ctx.closePath(); ctx.fill();
    // sword arm (right)
    limb(cx + 38, cy + 4, cx + 66, cy + 30, 14, '#33204a');
    ctx.strokeStyle = '#ffe2a0'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx + 66, cy + 30); ctx.lineTo(cx + 94, cy - 34); ctx.stroke();
    blob(ctx, cx + 94, cy - 38, 26, 'rgba(255,190,90,.55)');
    ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(cx + 56, cy + 22); ctx.lineTo(cx + 76, cy + 40); ctx.stroke();
    // lantern (left)
    limb(cx - 38, cy + 4, cx - 64, cy + 34, 14, '#33204a');
    blob(ctx, cx - 68, cy + 58, 52, 'rgba(255,180,80,.65)');
    ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 4;
    ctx.strokeRect(cx - 82, cy + 40, 28, 38);
    ctx.beginPath(); ctx.moveTo(cx - 82, cy + 40); ctx.lineTo(cx - 68, cy + 28); ctx.lineTo(cx - 54, cy + 40); ctx.stroke();
    ctx.fillStyle = '#ffd98a';
    ctx.beginPath(); ctx.ellipse(cx - 68, cy + 60, 7, 11 + Math.sin(t * 5) * 1.8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff6e0'; ctx.beginPath(); ctx.ellipse(cx - 68, cy + 62, 3.4, 6, 0, 0, 7); ctx.fill();
  } else { // imp and anything else
    limb(cx - 34, cy + 16, cx - 66, cy + 54, 14, mid); limb(cx + 34, cy + 16, cx + 66, cy + 54, 14, mid);
    body(cx, cy + 30, 44, 50);
    body(cx, cy - 34, 38, 36);
    horn(cx - 28, cy - 56, -1, 34); horn(cx + 28, cy - 56, 1, 34);
    eyes(cx, cy - 40, 14, 6.5, '#ffe9a8');
    ctx.strokeStyle = dark; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(cx, cy - 22, 17, 0.12 * Math.PI, 0.88 * Math.PI); ctx.stroke();
    ctx.fillStyle = '#fff';
    for (const d of [-11, 11]) { ctx.beginPath(); ctx.moveTo(cx + d - 4, cy - 16); ctx.lineTo(cx + d + 4, cy - 16); ctx.lineTo(cx + d, cy - 4); ctx.closePath(); ctx.fill(); }
    blob(ctx, cx, cy + 34, 36, 'rgba(255,160,70,.5)');
    ctx.fillStyle = '#ffcf87'; ctx.beginPath(); ctx.arc(cx, cy + 34, 10 + Math.sin(t * 3.2) * 1.8, 0, 7); ctx.fill();
    limb(cx - 20, cy + 76, cx - 28, cy + 102, 15, dark); limb(cx + 20, cy + 76, cx + 28, cy + 102, 15, dark);
    // tail with ember tip
    ctx.strokeStyle = mid; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(cx - 40, cy + 66);
    ctx.quadraticCurveTo(cx - 84, cy + 60, cx - 80, cy + 18 + Math.sin(t * 2.8) * 6); ctx.stroke();
    blob(ctx, cx - 80, cy + 14 + Math.sin(t * 2.8) * 6, 20, 'rgba(255,140,60,.7)');
  }
  if (elite) {
    ctx.fillStyle = '#f2b544'; ctx.font = '26px Georgia'; ctx.textAlign = 'center';
    ctx.fillText('♛', cx, 30 + bob);
  }
}
