import { drawBead, drawPin, extenderLayout, modelFor } from './beads.js';

const PI = Math.PI;
export const DEFAULT_THREAD_COLOR = '#978362';

function resolvePieces(items) {
  return items.flatMap((item, index) => {
    const model = modelFor(item);
    if (!model) return [];
    const openRing = model.id === 'jump-link' || (model.id === 'extender'
      && (items[index - 1]?.modelId === 'eye-link' || items[index + 1]?.modelId === 'eye-link'));
    return [{ index, model, openRing, color: item.color || model.color, extender: extenderLayout(item) }];
  });
}

function surface(canvas) {
  const bounds = canvas.getBoundingClientRect();
  const width = bounds.width || canvas.width || 350;
  const height = bounds.height || canvas.height || 255;
  const ratio = bounds.width && bounds.height ? Math.min(window.devicePixelRatio || 1, 3) : 1;
  const w = Math.max(1, Math.round(width * ratio));
  const h = Math.max(1, Math.round(height * ratio));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(w / width, 0, 0, h / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.imageSmoothingQuality = 'medium';
  return { ctx, width, height };
}

function ink(ctx, path, color, weight = 0.8) {
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.stroke(new Path2D(path));
}

function wash(ctx, path, color) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}

// A corrente se conecta à borda da argola. O centro fica vazado nas duas vistas.
function ringOpening(mask, x, y, diameter) {
  const radius = diameter * .34;
  mask.moveTo(x + radius, y);
  mask.arc(x, y, radius, 0, 2 * PI);
}

function drawThread(ctx, path, color, width, mask) {
  ctx.save();
  ctx.clip(mask, 'evenodd');
  ctx.save();
  ctx.translate(0, width * 0.45);
  ctx.strokeStyle = 'rgba(64, 45, 34, 0.23)';
  ctx.lineWidth = width * 1.22;
  ctx.stroke(path);
  ctx.restore();

  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);

  ctx.save();
  ctx.translate(0, -width * 0.23);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.38)';
  ctx.lineWidth = width * 0.30;
  ctx.stroke(path);
  ctx.restore();
  ctx.restore();
}

function selectionOutline(ctx, x, y, width, height, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.roundRect(-width / 2 - 3, -height / 2 - 4, width + 6, height + 8, Math.min(10, width / 2));
  ctx.fillStyle = 'rgba(172, 84, 104, .065)';
  ctx.fill();
  ctx.strokeStyle = '#b75f77';
  ctx.lineWidth = 1.3;
  ctx.setLineDash([2.6, 2.6]);
  ctx.stroke();
  ctx.restore();
}

// Pin and beads stay vertical even where the necklace slopes on the neck.
function drawExtender(ctx, piece, x, y, unit, selectedChild = -1, dragY) {
  const { extender, model, color } = piece;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(unit, unit);
  drawPin(ctx, color, model.height / 2, extender.height);
  ctx.restore();
  const hits = [];
  let lifted;
  for (const child of extender.children) {
    const width = child.model.width * unit;
    const height = child.model.height * unit;
    const cy = y + child.y * unit;
    const selected = child.index === selectedChild;
    if (selected) selectionOutline(ctx, x, cy, width, height);
    if (selected && dragY != null) {
      const top = y + (model.height / 2 + 3) * unit;
      const bottom = y + (extender.height - 1) * unit;
      const liftedY = Math.max(top + height / 2, Math.min(bottom - height / 2, dragY));
      lifted = () => drawBead(ctx, child.model, child.color, x, liftedY, width, height);
    } else {
      drawBead(ctx, child.model, child.color, x, cy, width, height);
    }
    hits.push({ x: x - width / 2, y: cy - height / 2, width, height, index: child.index });
  }
  lifted?.();
  return hits;
}

export function drawLine(canvas, items, selectedIndex, targetCm, {
  exporting = false, threadColor = DEFAULT_THREAD_COLOR, dragX, selectedChild = -1, dragY
} = {}) {
  const { ctx, width, height } = surface(canvas);
  const pieces = resolvePieces(items);
  const length = pieces.reduce((sum, piece) => sum + piece.model.width, 0);
  const above = pieces.reduce((max, { model }) => Math.max(max, model.height * (model.anchor ?? .5)), 0);
  const below = pieces.reduce((max, { model, extender }) =>
    Math.max(max, extender?.height ?? model.height * (1 - (model.anchor ?? .5))), 0);
  const hasExtender = pieces.some(piece => piece.extender);
  const overhang = pieces.reduce((max, { extender, model }) =>
    Math.max(max, extender ? extender.width - model.width : 0), 0);
  const inset = Math.min(32, width * 0.055);
  const midpoint = width / 2;
  const sag = Math.min(7, height * 0.065);
  const available = hasExtender ? height - sag - 2 * Math.min(14, height * .12) : height * .66;
  const limit = hasExtender && !exporting ? 4.6 : height * .049;
  const unit = Math.min((width - inset * 2) / Math.max(length + overhang, 1), available / Math.max(1, above + below), limit);
  const halfThread = Math.max(length, targetCm * 10) * unit / 2;
  const edge = Math.max(0, midpoint - halfThread);
  const bottom = (hasExtender ? (height + sag) / 2 : height * .52) + (above - below) * unit / 2;
  const threadY = x => bottom - sag * ((x - midpoint) / midpoint) ** 2;

  ctx.save();
  if (exporting) {
    ctx.fillStyle = '#fbf6ef';
    ctx.fillRect(0, 0, width, height);
  }
  const thread = new Path2D();
  thread.moveTo(edge, threadY(edge));
  thread.quadraticCurveTo(midpoint, 2 * bottom - threadY(edge), width - edge, threadY(edge));
  let cursor = midpoint - length * unit / 2;
  const mask = new Path2D();
  mask.rect(0, 0, width, height);
  let edgeX = cursor;
  for (const { model, openRing } of pieces) {
    const w = model.width * unit;
    const cx = edgeX + w / 2;
    if (openRing) ringOpening(mask, cx, threadY(cx), w);
    edgeX += w;
  }
  drawThread(ctx, thread, threadColor, Math.max(1.35, unit * 0.43), mask);
  const regions = [];
  let lifted;
  for (const piece of pieces) {
    const { model, color, index, extender } = piece;
    const beadWidth = model.width * unit;
    const beadHeight = model.height * unit;
    const x = cursor + beadWidth / 2;
    const y = threadY(x) + beadHeight * (.5 - (model.anchor ?? .5));
    const angle = model.anchor || extender ? 0 : Math.atan(-2 * sag * (x - midpoint) / (midpoint * midpoint));
    const hit = { x: cursor, y: y - beadHeight / 2, width: beadWidth, height: beadHeight, index };
    const selected = index === selectedIndex && !exporting;
    const mainSelected = selected && selectedChild < 0;
    if (mainSelected) selectionOutline(ctx, x, y, beadWidth, beadHeight, angle);
    function paint(cx, cy) {
      drawBead(ctx, model, color, cx, cy, beadWidth, beadHeight, angle);
      if (extender) hit.children = drawExtender(ctx, piece, cx, cy, unit, selected ? selectedChild : -1, dragY);
    }
    if (mainSelected && dragX != null) {
      // Keep the dashed outline at the drop position and paint the moving bead on top.
      const halfWidth = (extender?.width ?? model.width) * unit / 2;
      const cx = Math.max(halfWidth, Math.min(width - halfWidth, dragX));
      const cy = Math.max(beadHeight / 2 + 2, y - 10);
      lifted = () => paint(cx, cy);
    } else {
      paint(x, y);
    }
    regions.push(hit);
    cursor += beadWidth;
  }
  lifted?.();
  ctx.restore();
  return regions;
}

// A half-loop in millimetres. The front can hang lower than the rear.
// Distances for the beads use all three axes before projection.
function halfLoop(radius, drop) {
  const samples = [];
  let distance = 0;
  for (let i = 0; i <= 180; i++) {
    const t = PI * i / 180;
    const point = { x: -radius * Math.cos(t), y: drop * Math.sin(t), z: radius * Math.sin(t) };
    const last = samples[i - 1];
    if (last) distance += Math.hypot(point.x - last.x, point.y - last.y, point.z - last.z);
    samples.push({ ...point, distance });
  }
  return samples;
}

function fitDrop(radius, frontLength) {
  if (frontLength <= PI * radius) return 0;
  let low = 0;
  let high = frontLength;
  for (let i = 0; i < 17; i++) {
    const drop = (low + high) / 2;
    if (halfLoop(radius, drop).at(-1).distance < frontLength) low = drop;
    else high = drop;
  }
  return (low + high) / 2;
}

function pointAt(points, distance) {
  let low = 0;
  let high = points.length - 1;
  while (high - low > 1) {
    const mid = (low + high) >> 1;
    if (points[mid].distance < distance) low = mid;
    else high = mid;
  }
  const a = points[low];
  const b = points[high];
  const fraction = Math.max(0, Math.min(1, (distance - a.distance) / (b.distance - a.distance)));
  return { x: a.x + fraction * (b.x - a.x), y: a.y + fraction * (b.y - a.y) };
}

let paper;
function paperTexture(ctx, width, height) {
  if (!paper) {
    paper = document.createElement('canvas');
    paper.width = paper.height = 112;
    const tileCtx = paper.getContext('2d');
    const pixels = tileCtx.createImageData(112, 112);
    let seed = 26817;
    for (let i = 0; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const noise = seed / 4294967296;
      pixels.data[i] = noise > 0.55 ? 255 : 104;
      pixels.data[i + 1] = noise > 0.55 ? 253 : 71;
      pixels.data[i + 2] = noise > 0.55 ? 245 : 57;
      pixels.data[i + 3] = Math.round(4 + noise * 13);
    }
    tileCtx.putImageData(pixels, 0, 0);
  }
  ctx.fillStyle = ctx.createPattern(paper, 'repeat');
  ctx.fillRect(0, 0, width, height);
}

function drawNape(ctx, r) {
  // The nape is seen from just above the shoulders.
  const shadow = ctx.createLinearGradient(0, 10, 0, 63);
  shadow.addColorStop(0, 'rgba(138,80,65,.22)');
  shadow.addColorStop(1, 'rgba(191,123,92,0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(-r, 0, r * 2, 63);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    // The trapezius widens out from the base of the neck.
    const shoulder = r + 81;
    wash(ctx, `M ${r * .64} 12 Q ${r * .47} 57 25 68
      C 43 89 ${shoulder - 33} 93 ${shoulder} 113 L ${shoulder} 78 L ${r} 12 Z`, 'rgba(176,105,87,.08)');
    ink(ctx, `M ${r * .52} 18 C ${r * .55} 36 ${r * .41} 64 16 79`, 'rgba(159,100,83,.29)', .65);
    ink(ctx, `M ${r * .72} 64 C ${r * .84} 82 ${r + 20} 86 ${shoulder - 24} 100`, 'rgba(255,249,231,.5)', 1.45);
    // A light wash along the top of each shoulder blade.
    wash(ctx, `M 29 129 C 46 119 96 110 ${shoulder} 123
      C 98 119 56 138 35 176 Q 39 146 29 129`, 'rgba(175,115,95,.066)');
    ink(ctx, 'M 27 128 Q 52 115 95 118 M 31 134 Q 37 150 33 171', 'rgba(161,107,89,.24)', .65);
    ctx.restore();
  }
  ink(ctx, 'M -4 77 Q 0 81 4 77 M 0 92 C -3 112 3 136 0 162', 'rgba(161,107,89,.27)', .8);
  ink(ctx, 'M -2 89 C -5 110 1 136 -3 153', 'rgba(255,247,227,.43)', 1.5);

  // A softly scalloped hairline with a few loose pencil strokes.
  const hair = `M ${-r} -5 H ${r} V 16 Q ${r * .80} 14 ${r * .68} 23
    C ${r * .49} 12 ${r * .26} 24 2 21 C -13 19 ${-r * .43} 14 ${-r * .64} 24
    Q ${-r * .81} 15 ${-r} 15 Z`;
  const tint = ctx.createLinearGradient(0, 0, 0, 24);
  tint.addColorStop(0, '#936958');
  tint.addColorStop(1, '#b98871');
  wash(ctx, hair, tint);
  ink(ctx, hair, '#a37762', .7);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    ink(ctx, `M ${r * .64} -3 Q ${r * .88} 12 ${r * .64} 27 M ${r * .38} 1 Q ${r * .55} 14 ${r * .42} 21`, 'rgba(116,77,64,.48)', .65);
    ink(ctx, `M ${r * .55} -2 Q ${r * .74} 7 ${r * .65} 18 M ${r * .13} 5 Q ${r * .24} 13 2 19`, 'rgba(255,221,191,.34)', .8);
    ctx.restore();
  }
}

function drawFigure(ctx, radius, back) {
  // The illustration is drafted in millimetres, in the same coordinates as
  // the necklace. Vary the neck width without stretching the shoulder anatomy.
  const r = radius;
  const shoulder = r + 85;
  const outline = `M ${-r * 0.95} -30
    C ${-r * 0.94} -8 ${-r * 0.85} 17 ${-r} 44
    C ${-r * 1.02} 60 ${-r - 2} 71 ${-r - 17} 80
    C ${-r - 31} 89 ${-r - 60} 93 ${-shoulder} 103
    C ${-shoulder - 28} 114 ${-shoulder - 55} 124 ${-shoulder - 64} 151
    C ${-shoulder - 77} 194 ${-shoulder - 83} 248 ${-shoulder - 87} 320
    L ${shoulder + 89} 320
    C ${shoulder + 82} 254 ${shoulder + 77} 196 ${shoulder + 66} 154
    C ${shoulder + 60} 130 ${shoulder + 46} 120 ${shoulder + 18} 109
    C ${shoulder - 5} 99 ${r + 47} 94 ${r + 23} 84
    C ${r + 6} 77 ${r * 1.02} 66 ${r} 44
    C ${r * 0.89} 23 ${r * 0.91} -2 ${r * 0.96} -30 Z`;
  const skin = ctx.createLinearGradient(-r - 125, 80, r + 135, 180);
  skin.addColorStop(0, '#eacaba');
  skin.addColorStop(0.22, '#f0d5c5');
  skin.addColorStop(0.47, '#f8e2d1');
  skin.addColorStop(0.73, '#f5dccd');
  skin.addColorStop(1, '#eccdbf');
  wash(ctx, outline, skin);
  ctx.save();
  ctx.clip(new Path2D(outline));
  if (back) {
    drawNape(ctx, r);
    ctx.restore();
    ink(ctx, outline, '#be9785', 0.78);
    return;
  }
  const shadow = ctx.createLinearGradient(-r, 45, r * 0.85, 60);
  shadow.addColorStop(0, 'rgba(181,115,91,.19)');
  shadow.addColorStop(0.58, 'rgba(211,150,122,.095)');
  shadow.addColorStop(1, 'rgba(244,211,185,0)');
  wash(ctx, `M ${-r - 6} -8 L ${r * 0.95} -8 C ${r * 0.9} 19 ${r * 0.51} 39 ${r * 0.31} 47
    C ${r * 0.1} 54 ${-r * 0.21} 45 ${-r * 0.55} 34 C ${-r * 0.7} 55 -24 85 -10 107
    C -40 89 ${-r - 5} 70 ${-r - 6} 52 Z`, shadow);
  // Broad transparent watercolour washes below the collarbones.
  wash(ctx, `M ${-r - 85} 106 C ${-r - 54} 102 -45 111 -15 119
    C -36 118 -68 113 -85 113 C -103 112 -117 114 ${-r - 85} 106 Z`, 'rgba(183,126,106,.08)');
  wash(ctx, `M 11 119 C 38 113 75 106 ${r + 83} 106 C 104 108 71 114 45 118 C 34 120 20 121 11 119 Z`, 'rgba(179,123,100,.095)');
  ctx.restore();
  ink(ctx, outline, '#be9785', 0.78);

  // Two gently asymmetric neck tendons, broken pencil lines, and clavicles.
  ink(ctx, `M ${-r * 0.82} 32 C ${-r * 0.77} 48 -25 83 -11 100`, 'rgba(161,116,96,.39)', 0.58);
  ink(ctx, `M ${r * 0.81} 39 C ${r * 0.75} 58 27 81 18 94`, 'rgba(165,117,98,.32)', 0.53);
  ink(ctx, 'M -9.8 103.2 Q -7.6 106.3 -7.1 108.8 M 15.1 97.9 Q 11.8 103.3 10.7 106.8', 'rgba(165,117,98,.27)', 0.55);
  ink(ctx, `M ${-r - 74} 105.9 C ${-r - 46} 102.6 -52 108.1 -32 113
    C -23.7 114.6 -18.5 115.1 -14.5 117`, '#c7a08e', 0.8);
  ink(ctx, `M 13.5 117.3 C 29 113.3 42 111.3 58 109.4
    C 73 107.3 ${r + 53} 104.8 ${r + 70} 106.2`, '#c7a08e', 0.77);
  ink(ctx, 'M -9.5 118.8 C -6.6 118.3 -5.3 119.5 -3.9 121 M 4.1 120.7 Q 6.1 118.1 9.1 118.4', 'rgba(167,119,98,.37)', 0.65);
  ink(ctx, 'M -91 108.7 Q -72 108.7 -56 112.1 M 51.9 114 Q 65.4 111.7 72.5 111.3', 'rgba(255,244,221,.59)', 1.4);
  const jaw = `M ${-r * 1.21} -37 C ${-r * 1.12} -11 ${-r * 0.87} 2 ${-r * 0.64} 12
    C ${-r * 0.42} 20 ${-r * 0.2} 27.5 -2.2 28.1 C ${r * 0.15} 29.1 ${r * 0.34} 23 ${r * 0.56} 15.1
    C ${r * 0.82} 6.6 ${r * 1.11} -9 ${r * 1.2} -37 Z`;
  const face = ctx.createLinearGradient(0, -14, 7, 32);
  face.addColorStop(0, '#f5dbcb');
  face.addColorStop(0.65, '#f6decf');
  face.addColorStop(1, '#edd0be');
  wash(ctx, jaw, face);
  ink(ctx, jaw, '#bd9683', 0.8);
  ink(ctx, 'M -23.2 22.7 Q -14.7 28.7 -4.6 30.1', 'rgba(179,128,108,.24)', 0.48);
}

export function drawNeck(canvas, items, targetCm, neckCm, threadColor = DEFAULT_THREAD_COLOR, back = false) {
  const { ctx, width, height } = surface(canvas);
  const pieces = resolvePieces(items);
  const radius = Math.max(1, neckCm * 10 / (2 * PI));
  const occupied = pieces.reduce((sum, { model }) => sum + model.width, 0);
  const rearLength = PI * radius;
  const circumference = Math.max(occupied, targetCm * 10, 2 * rearLength);
  const frontLength = circumference - rearLength;
  const drop = fitDrop(radius, frontLength);
  const points = halfLoop(radius, back ? 0 : drop);
  // A slight viewing angle gives even a snug loop some depth. This only
  // changes screen positions, never the physical lengths along the wire.
  const tilt = Math.min(.08, 5 / radius) * (back ? 1 : Math.max(0, 1 - drop / 24));
  for (const p of points) p.y += tilt * p.z;
  const anchorY = 44;
  const clearance = pieces.reduce((max, { model, extender }) =>
    Math.max(max, (extender?.height ?? model.height * (1 - (model.anchor ?? .5))) + 2), 18);
  const scale = Math.min(width / (radius * 2 + 165), height / Math.max(185, anchorY + drop + clearance));
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#f4e7d9');
  bg.addColorStop(0.5, '#f9eee1');
  bg.addColorStop(1, '#f2e2d4');
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);
  ctx.translate(width / 2, 0);
  ctx.scale(scale, scale);
  drawFigure(ctx, radius, back);

  ctx.translate(0, anchorY);
  const thread = new Path2D();
  thread.moveTo(points[0].x, points[0].y);
  for (const p of points.slice(1)) thread.lineTo(p.x, p.y);
  const mask = new Path2D();
  mask.rect(-width / (2 * scale), -anchorY, width / scale, height / scale);

  const visible = [];
  // Measure from the centre front. On the rear arc the first bead is
  // right of the seam, the last is left, and any spare wire lies between.
  let cursor = -occupied / 2;
  for (const piece of pieces) {
    const { model } = piece;
    const offset = cursor + model.width / 2;
    const onRear = Math.abs(offset) > frontLength / 2;
    if (onRear === back) {
      const distance = back ? offset - Math.sign(offset) * circumference / 2 : offset;
      const center = distance + (back ? rearLength : frontLength) / 2;
      const a = pointAt(points, center - model.width / 2);
      const b = pointAt(points, center + model.width / 2);
      const p = pointAt(points, center);
      if (piece.openRing) ringOpening(mask, p.x, p.y, model.width);
      const angle = Math.atan2(b.y - a.y, b.x - a.x);
      visible.push({ ...piece, p, angle, depth: Math.abs(distance) });
    }
    cursor += model.width;
  }
  drawThread(ctx, thread, threadColor, 1.15, mask);
  // Near the sides the string turns away from the viewer. Centres get closer
  // in projection, while a round pearl keeps its diameter and overlaps its neighbours.
  visible.sort((a, b) => b.depth - a.depth);
  for (const piece of visible) {
    const { model, color, p, angle, extender } = piece;
    // A charm hangs from its eyelet, even on the sloping sections of the cord.
    const y = p.y + model.height * (.5 - (model.anchor ?? .5));
    drawBead(ctx, model, color, p.x, y, model.width, model.height, model.anchor || extender ? 0 : angle);
    if (extender) drawExtender(ctx, piece, p.x, y, 1);
  }
  ctx.restore();
  paperTexture(ctx, width, height);
}
