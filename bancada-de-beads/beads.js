import { CATALOG, EXTENDER } from './catalogo.js';
export { CATALOG };

const models = new Map([...CATALOG, EXTENDER].map(model => [model.id, model]));

// A measured piece retains its own size through moves, mirroring and draft reloads.
export function modelFor(item) {
  const model = models.get(item.modelId);
  if (!model || !model.estimated || !Number.isFinite(item.width) || item.width <= 0) return model;
  const height = model.height * item.width / model.width;
  return { ...model, width: item.width, height, estimated: false };
}

export function widthLabel(model) {
  return (model.estimated ? '≈ ' : '') + model.width.toLocaleString('pt-BR') + ' mm';
}

export function strandSize(items) {
  let mm = 0;
  let estimated = false;
  for (const item of items) {
    const model = modelFor(item);
    if (!model) continue;
    mm += model.width;
    if (model.estimated) estimated = true;
  }
  return { mm: Math.round(mm * 1000) / 1000, estimated };
}

// Vertical distances in mm from the centre of the ring. The pin has a
// 3 mm loop above the beads and a 1 mm stop below them.
export function extenderLayout(item) {
  if (item?.modelId !== EXTENDER.id) return;
  const ring = modelFor(item);
  let y = ring.height / 2 + 3;
  let width = Math.max(ring.width, 2.6);
  const children = [];
  for (const [index, child] of (item.children || []).entries()) {
    const model = modelFor(child);
    if (!model) continue;
    // On a pin the star stays upright, but its bore runs vertically.
    const pendant = model.shape === 'glassStar' ? { ...model, shape: 'pendantStar' } : model;
    children.push({ index, model: pendant, color: child.color || model.color, y: y + model.height / 2 });
    y += model.height;
    width = Math.max(width, model.width);
  }
  return { children, width, height: y + 1 };
}

export function extenderHeight(item) {
  return extenderLayout(item)?.height ?? 0;
}

const white = '#ffffff';
const dark = '#32222c';

function mix(base, tint, amount) {
  const rgb = [1, 3, 5].map((offset) => {
    const channel = parseInt(base.slice(offset, offset + 2), 16);
    const target = parseInt(tint.slice(offset, offset + 2), 16);
    return Math.round(channel + (target - channel) * amount);
  });
  return 'rgb(' + rgb.join(',') + ')';
}

function stops(gradient, values) {
  for (const [position, color] of values) gradient.addColorStop(position, color);
  return gradient;
}

function linear(ctx, x1, y1, x2, y2, values) {
  return stops(ctx.createLinearGradient(x1, y1, x2, y2), values);
}

function radial(ctx, x1, y1, r1, x2, y2, r2, values) {
  return stops(ctx.createRadialGradient(x1, y1, r1, x2, y2, r2), values);
}

function shape(ctx, geometry, fill, line, width = 1) {
  const path = typeof geometry === 'string' ? new Path2D(geometry) : geometry;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = width;
    ctx.stroke(path);
  }
  return path;
}

function ellipse(ctx, x, y, rx, ry, fill, angle = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
  ctx.fillStyle = fill;
  ctx.fill();
}

function glaze(ctx, x, y, rx, ry, power, angle = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(rx, ry);
  ellipse(ctx, 0, 0, 1, 1, radial(ctx, 0, 0, 0, 0, 0, 1, [
    [0, 'rgba(255,255,255,' + power + ')'],
    [.55, 'rgba(255,255,255,' + power * .48 + ')'],
    [1, 'rgba(255,255,255,0)'],
  ]));
  ctx.restore();
}

function enamel(ctx, color) {
  return radial(ctx, -22, -27, 3, 0, 0, 63, [
    [0, mix(color, white, .74)], [.29, mix(color, white, .32)],
    [.64, color], [.86, mix(color, dark, .31)], [1, mix(color, dark, .55)],
  ]);
}

function pearl(ctx, color) {
  const outline = 'M-46 -10 C-44 -31 -30 -45 -9 -47 C8 -50 26 -44 37 -31 C48 -18 50 2 44 20 C37 40 19 48 -3 47 C-25 47 -43 32 -46 13 C-48 6 -48 -4 -46 -10Z';
  const path = shape(ctx, outline, radial(ctx, -22, -27, 2, -2, 0, 61, [
    [0, mix(color, white, .94)], [.18, mix(color, white, .70)], [.40, mix(color, white, .20)],
    [.53, color], [.70, mix(color, '#ad95ae', .30)], [.80, mix(color, '#b19d83', .44)],
    [.93, mix(color, '#b4a937', .14)], [1, mix(color, dark, .41)],
  ]), mix(color, '#775f61', .39), .9);
  ctx.save();
  ctx.clip(path);
  // Fine curved bands give the pearl a nacreous surface.
  for (let i = 0; i < 26; i++) {
    const v = i * 2.6 - 18;
    shape(ctx, 'M ' + (-62 + i * .43) + ' ' + v + ' Q -12 ' + (63 + v) + ' 52 ' + (v - 18), null,
      i % 3 === 0 ? 'rgba(228,221,246,.19)' : 'rgba(255,251,234,.20)', i % 3 === 0 ? 1.3 : .65);
  }
  glaze(ctx, -16, -21, 24, 15, .84, -.6);
  glaze(ctx, 28, 23, 10, 19, .50, .62);
  glaze(ctx, -24, 27, 16, 7, .22, .61);
  ellipse(ctx, -14, -25, 5.5, 2.8, 'rgba(255,255,255,.77)', -.52);
  ctx.restore();
}

function strawberry(ctx, color) {
  const body = shape(ctx, 'M-43 -16 C-42 -37 -26 -39 -10 -36 C5 -41 27 -37 36 -28 C53 -11 40 12 22 31 C11 43 3 51 -5 45 C-21 36 -47 8 -43 -16Z',
    enamel(ctx, color), mix(color, dark, .35), 1.2);
  ctx.save();
  ctx.clip(body);
  const rows = [[-24, [-26, -12, 3, 16, 31]], [-12, [-35, -20, -5, 10, 25, 37]],
    [0, [-31, -13, 2, 18, 30]], [12, [-22, -6, 10, 22]], [24, [-12, 2, 13]], [35, [-2, 6]]];
  for (const [y, xs] of rows) for (const x of xs) {
    ctx.save();
    ctx.translate(x, y + 1.1 * Math.cos(x));
    ctx.rotate(-x * .011);
    ellipse(ctx, .6, 1, 2.5, 3.7, mix(color, '#8f3d4a', .45));
    ellipse(ctx, -.1, -.2, 1.55, 2.45, '#fae8ae');
    ellipse(ctx, -.55, -1.1, .55, .9, '#fff6d8');
    ctx.restore();
  }
  glaze(ctx, -25, -9, 10, 21, .34, -.25);
  ctx.restore();
  const leaf = linear(ctx, -12, -42, 10, -22, [[0, '#80986a'], [.36, '#8fa572'], [.71, '#637f4f'], [1, '#415f42']]);
  shape(ctx, 'M-2 -34 Q-13 -47 -30 -44 Q-27 -38 -20 -33 Q-31 -34 -41 -25 Q-26 -24 -14 -29 Q-20 -20 -18 -14 Q-7 -20 0 -29 Q3 -18 12 -15 Q13 -23 6 -30 Q24 -21 35 -25 Q24 -34 12 -35 Q23 -36 25 -43 Q11 -43 -2 -34Z',
    leaf, '#617848', .85);
  shape(ctx, 'M-2 -32 Q2 -35 4 -45 Q6 -50 9 -46 Q9 -36 3 -31Z', '#698151');
  shape(ctx, 'M-29 -27 Q-12 -34 -1 -32 M-14 -22 L-1 -32 M3 -32 Q17 -29 24 -27', null, '#a6b887', 1.3);
}

function crystal(ctx, color) {
  const outline = 'M-47 -6 L-22 -40 L10 -47 L44 -18 L47 11 L13 46 L-19 37 L-45 17Z';
  shape(ctx, outline, color, mix(color, dark, .4), 1.3);
  const facets = [
    ['M-47 -6 L-22 -40 L-11 -17 L-29 3Z', .12, .62, white],
    ['M-22 -40 L10 -47 L-11 -17Z', .53, .81, white],
    ['M10 -47 L23 -22 L-11 -17Z', .10, .45, white],
    ['M10 -47 L44 -18 L23 -22Z', .19, .49, dark],
    ['M-11 -17 L23 -22 L30 6 L-5 15 L-29 3Z', .03, .44, white],
    ['M23 -22 L44 -18 L47 11 L30 6Z', .09, .31, dark],
    ['M-47 -6 L-29 3 L-19 37 L-45 17Z', .14, .42, dark],
    ['M-29 3 L-5 15 L-19 37Z', .14, .39, white],
    ['M-5 15 L30 6 L13 46Z', .08, .41, dark],
    ['M-5 15 L13 46 L-19 37Z', .16, .43, dark],
    ['M30 6 L47 11 L13 46Z', .36, .63, white],
  ];
  for (const [points, a, b, tint] of facets) {
    shape(ctx, points, linear(ctx, -26, -37, 28, 39, [[0, mix(color, tint, a)], [1, mix(color, tint, b)]]),
      'rgba(255,255,255,.30)', .84);
  }
  shape(ctx, 'M-41 -10 L-21 -37 L-13 -21 M-25 3 L-10 -15 L16 -19', null, 'rgba(255,255,255,.80)', 1.55);
}

function spacer(ctx, color) {
  const profile = 'M-18 -44 Q-8 -49 -2 -46 Q7 -51 13 -46 Q24 -47 31 -38 C48 -22 51 8 39 28 Q31 43 18 45 Q10 50 3 46 Q-6 50 -13 45 Q-28 47 -37 31 C-51 6 -46 -29 -29 -40 Q-23 -45 -18 -44Z';
  const metal = linear(ctx, -37, -44, 29, 42, [
    [0, mix(color, dark, .34)], [.18, mix(color, white, .48)], [.29, mix(color, white, .91)],
    [.41, color], [.52, mix(color, dark, .32)], [.69, mix(color, white, .37)],
    [.80, color], [1, mix(color, dark, .56)],
  ]);
  const path = shape(ctx, profile, metal, mix(color, dark, .56), 1.3);
  ctx.save();
  ctx.clip(path);
  for (const x of [-37, -20, -3, 14, 31]) {
    const ridge = 'M' + (x + 13) + ' -48 C' + (x - 17) + ' -27 ' + (x - 18) + ' 25 ' + x + ' 48';
    shape(ctx, ridge, null, mix(color, dark, .42), 4.5);
    ctx.save();
    ctx.translate(3.5, 0);
    shape(ctx, ridge, null, 'rgba(255,246,195,.64)', 2.2);
    ctx.restore();
  }
  glaze(ctx, -10, -24, 32, 9, .74, -.12);
  ellipse(ctx, 41, 5, 3.4, 9, mix(color, dark, .60), .08);
  ctx.restore();
}

function flower(ctx, color, daisy) {
  const count = daisy ? 9 : 5;
  const outline = daisy ? 'M-5 -4 C-14 -13 -16 -34 -10 -42 C-6 -50 3 -50 8 -43 C14 -33 10 -15 5 -4Z' :
    'M-6 2 C-21 -10 -31 -24 -25 -38 C-20 -49 -9 -50 -1 -46 C9 -52 24 -45 25 -34 C27 -20 18 -9 7 1Z';
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate(.16 + i * Math.PI * 2 / count);
    shape(ctx, outline, radial(ctx, -7, -36, 3, 4, -25, 39, [
      [0, mix(color, white, .81)], [.30, mix(color, white, .40)], [.61, color], [1, mix(color, dark, .40)],
    ]), mix(color, dark, .27), .95);
    shape(ctx, 'M-3 -9 Q0 -20 -4 -33', null, mix(color, white, .40), 1.6);
    glaze(ctx, -7, -35, daisy ? 3.8 : 6, 6.5, .62, .4);
    ctx.restore();
  }
  const r = daisy ? 14 : 10;
  ellipse(ctx, 0, 1, r + 1, r, '#ba8b43');
  ellipse(ctx, 0, 0, r, r, radial(ctx, -4, -5, .5, 0, 0, r, [
    [0, '#fff1b1'], [.40, '#efca70'], [.77, '#dcae5c'], [1, '#bd8e42'],
  ]));
  for (let i = 0; i < 22; i++) {
    const d = Math.sqrt(i / 22) * r * .80;
    const x = Math.cos(i * 2.4) * d, y = Math.sin(i * 2.4) * d;
    ellipse(ctx, x, y, .9, .85, 'rgba(143,97,45,.42)');
    ellipse(ctx, x - .55, y - .7, .7, .6, 'rgba(255,250,204,.9)');
  }
}

function round(ctx, color, oval) {
  const outline = oval ? 'M-46 -7 C-44 -33 -25 -45 -3 -45 C22 -47 45 -28 47 -2 C49 23 30 44 2 46 C-27 48 -48 23 -46 -7Z' :
    'M-46 -4 C-45 -29 -25 -46 -1 -47 C25 -48 44 -28 46 -4 C50 22 30 45 4 47 C-22 50 -47 30 -46 -4Z';
  const path = shape(ctx, outline, enamel(ctx, color), mix(color, dark, .34), 1);
  ctx.save();
  ctx.clip(path);
  if (oval) {
    for (let i = 0; i < 6; i++) {
      const x = -39 + i * 15;
      shape(ctx, 'M' + x + ' -45 Q' + (x - 12) + ' -10 ' + (x + 10) + ' 45', null, 'rgba(237,247,209,.25)', 3);
    }
  }
  glaze(ctx, -18, -22, 21, 13, .71, -.57);
  ellipse(ctx, -18, -26, 9, 2.9, 'rgba(255,255,255,.68)', -.48);
  glaze(ctx, 24, 22, 15, 7, .50, -.83);
  ellipse(ctx, 42, 4, 2.8, 5.7, mix(color, dark, .42), .12);
  ctx.restore();
}

function heart(ctx, color) {
  shape(ctx, 'M0 -27 C-15 -54 -43 -46 -47 -22 C-52 -1 -32 19 -15 35 Q-3 47 0 48 Q8 44 18 34 C38 16 51 -1 46 -22 C41 -45 15 -52 0 -27Z',
    enamel(ctx, color), mix(color, dark, .33), 1.25);
  glaze(ctx, -25, -23, 14, 18, .79, .69);
  ellipse(ctx, -26, -28, 6.8, 2.8, 'rgba(255,255,255,.71)', -.49);
  shape(ctx, 'M9 35 Q36 12 40 -1', null, 'rgba(255,211,226,.47)', 2.8);
  glaze(ctx, 21, -24, 10, 8, .46, -.48);
}

function cube(ctx, color) {
  shape(ctx, 'M-44 -27 L-13 -46 Q-10 -48 -6 -47 L40 -37 L46 -31 L44 26 L15 46 L-40 33 Q-44 32 -45 27Z', color, mix(color, dark, .38), 1);
  shape(ctx, 'M-43 -27 L-11 -46 L42 -34 L13 -14Z', linear(ctx, -10, -40, 12, -12, [[0, mix(color, white, .67)], [1, mix(color, white, .25)]]));
  shape(ctx, 'M-43 -24 L13 -12 L14 43 L-41 31Z', enamel(ctx, color));
  shape(ctx, 'M16 -13 L44 -32 L42 25 L17 43Z', linear(ctx, 14, -27, 48, 29, [[0, mix(color, dark, .16)], [1, mix(color, dark, .49)]]));
  shape(ctx, 'M-40 -25 L13 -13 L43 -32 M14 -10 L15 39', null, 'rgba(255,251,229,.72)', 2);
  ellipse(ctx, 33, 1, 4.5, 7.4, mix(color, dark, .62), .33);
  glaze(ctx, -28, -5, 12, 18, .48, -.38);
}

function drop(ctx, color) {
  shape(ctx, 'M-4 -45 Q0 -50 5 -43 C12 -26 32 -11 41 10 C55 39 29 48 2 48 C-30 49 -52 34 -40 9 C-26 -16 -12 -25 -4 -45Z',
    enamel(ctx, color), mix(color, dark, .35), 1.2);
  glaze(ctx, -17, 0, 9, 21, .82, .61);
  shape(ctx, 'M6 40 Q32 41 38 23', null, 'rgba(236,255,254,.54)', 3);
  ellipse(ctx, -1, -29, 2.8, 2.2, mix(color, dark, .45));
}

function seed(ctx, color) {
  const outline = 'M-44 -18 Q-41 -41 -21 -45 Q4 -51 28 -40 Q46 -31 47 -7 Q50 19 37 34 Q18 51 -8 46 Q-33 43 -41 26 Q-48 7 -44 -18Z';
  shape(ctx, outline, enamel(ctx, color), mix(color, dark, .32), 1.25);
  ellipse(ctx, 9, -4, 17, 22, mix(color, white, .42), .54);
  ellipse(ctx, 8, -5.5, 15.4, 20.4, linear(ctx, 3, -22, 11, 13, [[0, mix(color, dark, .74)], [.44, mix(color, dark, .49)], [1, mix(color, dark, .23)]]), .54);
  ellipse(ctx, 9, -3, 8.1, 10.4, 'rgba(0,0,0,.24)', .54);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ellipse(ctx, 9, -2, 7.7, 9.3, '#000', .54);
  ctx.restore();
  glaze(ctx, -20, -22, 13, 11, .84, -.63);
  glaze(ctx, 18, 31, 16, 5, .55, -.45);
}

function glass(ctx, color) {
  return linear(ctx, -32, -36, 30, 42, [
    [0, mix(color, dark, .28)], [.14, mix(color, white, .66)], [.39, color],
    [.57, mix(color, '#eceaff', .64)], [.8, mix(color, '#ffd8b5', .35)], [1, mix(color, dark, .44)],
  ]);
}

function metal(ctx, color) {
  return linear(ctx, -35, -31, 30, 38, [
    [0, mix(color, dark, .46)], [.18, color], [.32, mix(color, white, .91)],
    [.51, color], [.64, mix(color, dark, .43)], [.82, mix(color, white, .66)], [1, color],
  ]);
}

function eyelet(ctx, y, color) {
  ellipse(ctx, 0, y, 9, 8, mix(color, dark, .65));
  ellipse(ctx, 0, y, 7.7, 6.7, color);
  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ellipse(ctx, 0, y, 4.7, 4.4, dark);
  ctx.restore();
  glaze(ctx, -4, y - 4, 4, 2, .9, -.45);
}

function facetedDrop(ctx, color) {
  const outline = 'M-47 -9 L-34 -36 L-13 -47 L15 -35 L43 -13 L48 1 L40 17 L11 38 L-14 47 L-36 33 L-48 10Z';
  shape(ctx, outline, glass(ctx, color), mix(color, dark, .36), 1.6);
  const faces = [
    ['M-47 -9 L-34 -36 L-18 -30 L-31 -6Z', .44],
    ['M-34 -36 L-13 -47 L15 -35 L-18 -30Z', -.28],
    ['M-18 -30 L15 -35 L43 -13 L19 -15Z', .42],
    ['M-31 -6 L-18 -30 L19 -15 L48 1 L-9 -11Z', -.24],
    ['M-48 10 L-31 -6 L-9 -11 L-24 21 L-36 33Z', -.39],
    ['M-9 -11 L48 1 L30 8 L-24 21Z', .46],
    ['M-24 21 L30 8 L11 38 L-14 47Z', -.25],
    ['M30 8 L48 1 L40 17 L11 38Z', .5],
  ];
  for (const [path, light] of faces) {
    shape(ctx, path, mix(color, light > 0 ? white : dark, Math.abs(light)), '#fff8', .8);
  }
  shape(ctx, 'M-34 -24 L-28 -32 L-17 -30 L-25 -19 Z', '#fffD');
}

function leaf(ctx, color) {
  const rim = mix(color, dark, .43);
  shape(ctx, 'M-2 -48 Q-40 -29 -46 1 C-51 25 -30 48 1 47 C36 46 53 21 44 -5 Q37 -31 -2 -48Z',
    glass(ctx, color), rim, 1.6);
  shape(ctx, 'M-2 -21 Q-5 9 2 40', null, rim, 2.8);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side, 1);
    for (let i = 0; i < 3; i++) {
      const y = -8 + 17 * i;
      const tip = 24 + (i === 1 ? 14 : 5);
      const vein = 'M0 ' + y + ' Q18 ' + (y - 4) + ' ' + tip + ' ' + (y - 17);
      shape(ctx, vein, null, rim, 2.2);
      ctx.save();
      ctx.translate(0, 2);
      shape(ctx, vein, null, '#fff9', 2.1);
      ctx.restore();
    }
    ctx.restore();
  }
  glaze(ctx, -32, -9, 5, 19, .9, .45);
  glaze(ctx, 25, 27, 7, 18, .7, .8);
  eyelet(ctx, -35, color);
}

function blossom(ctx, color, spacer = false) {
  const count = spacer ? 8 : 5;
  const outline = spacer
    ? 'M-11 0 Q-26 -40 -12 -45 Q1 -52 13 -44 Q25 -40 10 0Z'
    : 'M-9 1 Q-35 -16 -26 -37 Q-17 -51 0 -44 Q19 -50 26 -36 Q36 -18 10 2Z';
  for (let i = 0; i < count; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI * 2 / count);
    shape(ctx, outline, glass(ctx, color), mix(color, dark, .29), 1.2);
    shape(ctx, 'M-2 -10 Q-12 -16 -8 -33 L4 -21Z', '#ffffff69');
    glaze(ctx, -9, -37, 9, 5, .91, -.32);
    ctx.restore();
  }
  ellipse(ctx, 0, 0, 14, 14, glass(ctx, color));
  eyelet(ctx, 0, color);
}

// Clear moulded glass refracts the pin along its centre and catches colour at the bevel.
function pendantGlass(ctx, path, color) {
  const edge = mix(color, dark, .56);
  ctx.save();
  ctx.globalAlpha = .78;
  shape(ctx, path, radial(ctx, 7, 8, 0, 0, 0, 53, [
    [0, mix(color, white, .42)], [.52, color], [.78, mix(color, dark, .3)], [1, edge],
  ]), edge, 2.5);
  ctx.clip(path);
  ctx.globalAlpha = 1;
  shape(ctx, path, null, linear(ctx, -22, -38, 24, 37, [
    [0, '#ffedfc'], [.15, color], [.31, '#cdfaff'], [.46, edge],
    [.68, '#fff8c6'], [.8, '#f6cdea'], [.92, '#7edbff'], [1, white],
  ]), 10);
  shape(ctx, 'M-5 -50 Q-10 -2 -5 50 H5 Q10 -2 5 -50Z', linear(ctx, -7, 0, 7, 0, [
    [0, edge], [.18, '#e7faff'], [.38, '#fff9'], [.48, '#5f6066'],
    [.63, '#383237'], [.8, '#fff9'], [1, edge],
  ]));
  glaze(ctx, -16, -21, 23, 7, .85, -.58);
  glaze(ctx, 18, 20, 13, 5, .7, -.92);
  ctx.scale(.84, .84);
  shape(ctx, path, null, '#fff9', 2);
  ctx.restore();
}

function glassHeart(ctx, color) {
  const outline = new Path2D('M0 -35 C-16 -48 -41 -52 -46 -30 C-52 4 -35 34 -5 46 Q0 48 5 46 C35 34 52 4 46 -30 C41 -52 16 -48 0 -35Z');
  pendantGlass(ctx, outline, color);
  shape(ctx, 'M-39 -24 Q-41 -42 -14 -36 Q-35 -34 -39 -9Z M10 -31 Q32 -45 39 -29 Q27 -33 10 -27Z', '#fffd');
  shape(ctx, 'M12 34 Q31 12 34 -8 Q36 18 12 34Z', '#e4fcffab');
  ellipse(ctx, -34, -10, 2, 5, white, .18);
}

function prismBall(ctx, color) {
  const outline = 'M-46 -11 L-33 -33 L-10 -46 L13 -46 L35 -32 L47 -10 L46 14 L32 34 L9 47 L-13 46 L-35 32 L-47 10Z';
  shape(ctx, outline, glass(ctx, color), mix(color, dark, .55), 2);
  // Broad facets keep the warm and cool flashes legible on the smaller crystals.
  const facets = [
    ['M-46 -11 L-33 -33 L-13 -24 L-26 -3Z', '#8074bd', .64],
    ['M-33 -33 L-10 -46 L-13 -24Z', white, .86],
    ['M-10 -46 L13 -46 L13 -21 L-13 -24Z', '#93ecff', .63],
    ['M13 -46 L35 -32 L13 -21Z', '#f4bbdf', .72],
    ['M35 -32 L47 -10 L25 1 L13 -21Z', '#badf75', .58],
    ['M47 -10 L46 14 L25 1Z', white, .74],
    ['M46 14 L32 34 L10 23 L25 1Z', dark, .48],
    ['M32 34 L9 47 L10 23Z', '#94eaff', .74],
    ['M9 47 L-13 46 L-15 19 L10 23Z', '#ffb7ce', .57],
    ['M-13 46 L-35 32 L-15 19Z', white, .85],
    ['M-35 32 L-47 10 L-26 -3 L-15 19Z', '#7367a4', .5],
    ['M-47 10 L-46 -11 L-26 -3Z', white, .65],
    ['M-26 -3 L-13 -24 L13 -21 L25 1Z', '#fff88d', .72],
    ['M-26 -3 L25 1 L10 23 L-15 19Z', dark, .36],
  ];
  for (const [face, tint, light] of facets) shape(ctx, face, mix(color, tint, light), '#fff7', 1);
  glaze(ctx, -23, -27, 17, 11, .76, -.65);
  shape(ctx, 'M-36 -21 L-28 -32 L-19 -27 L-32 -17Z M11 41 L12 27 L19 30Z', '#fffd');
}

function star(ctx, color, finish) {
  const steel = finish === 'steel';
  if (steel) {
    eyelet(ctx, -39, color);
    ctx.translate(0, 9);
    ctx.scale(1, .82);
  }
  const path = new Path2D();
  const corners = [];
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5;
    const radius = i % 2 ? (steel ? 21 : 28) : 50;
    corners.push([radius * Math.sin(angle), 2 - radius * Math.cos(angle)]);
  }
  const rounding = steel ? .04 : .24;
  const towards = ([x,y], [u,v]) => [x + (u-x)*rounding, y + (v-y)*rounding];
  path.moveTo(...towards(corners[0], corners[9]));
  corners.forEach((point, i) => {
    const next = corners[(i + 1) % 10];
    path.quadraticCurveTo(...point, ...towards(point, next));
    path.lineTo(...towards(next, point));
  });
  path.closePath();
  if (finish === 'pendant') return pendantGlass(ctx, path, color);
  const edge = mix(color, dark, finish === 'acrylic' ? .24 : .5);
  shape(ctx, path, steel ? metal(ctx,color) : glass(ctx,color), edge, steel ? 1.4 : 2.3);
  if (finish === 'glass') {
    ctx.scale(.83, .83);
    shape(ctx, path, mix(color, white, .35), '#fffc', 1.9);
  }
  if (!steel) {
    glaze(ctx, -8, -17, 23, 7, .87, -.68);
    glaze(ctx, 18, 20, 9, 4, .7, 1.22);
    shape(ctx, 'M-37 -2 L37 -2 M-35 2 L35 2', null, '#fff6', 1.6);
  }
}

function cutCrystal(ctx, color, rondelle = false) {
  const path = shape(ctx, 'M-47 -12 L-33 -34 L-14 -46 L13 -46 L35 -33 L47 -11 L47 11 L33 34 L14 46 L-13 46 L-35 33 L-47 11Z',
    glass(ctx, color), mix(color, dark, .42), 1.5);
  ctx.save();
  ctx.clip(path);
  const reflections = [white, '#b7eeff', dark, '#fcc4d7', white, '#a2a1d4', '#f9e9ab', dark];
  const step = rondelle ? 25 : 19;
  for (let row = -3; row <= 3; row++) {
    for (let col = -3; col <= 3; col++) {
      const x = col * step + (row % 2) * step / 2;
      const y = row * 17;
      const tint = reflections[(col * 5 + row * 3 + 32) % reflections.length];
      const facet = new Path2D();
      facet.moveTo(x, y - 17);
      facet.lineTo(x + step/2, y);
      facet.lineTo(x, y + 17);
      facet.lineTo(x - step/2, y);
      facet.closePath();
      shape(ctx, facet, mix(color, tint, .36 + .17 * Math.sin(row + col * 7)), '#fff7', .9);
    }
  }
  glaze(ctx, -19, -23, 20, 16, .74);
  shape(ctx, 'M-30 -22 L-18 -34 L-10 -24 L-23 -13Z M12 8 L21 2 L19 14Z', '#fffd');
  ctx.restore();
}

function butterfly(ctx, color) {
  for (const side of [-1,1]) {
    ctx.save();
    ctx.scale(side,1);
    shape(ctx, 'M0 3 C1 -26 22 -54 39 -43 Q55 -18 34 1 C54 19 42 48 25 44 Q5 39 0 3Z',
      glass(ctx, color), mix(color, dark, .29), 1.6);
    shape(ctx, 'M0 3 L21 -31 L34 -35 L39 -18 L31 0 L15 5Z M7 6 L34 4 L34 23 L25 37Z',
      '#fffa', '#fff9', 1.2);
    shape(ctx, 'M0 3 L31 0 L36 -23Z M7 6 L13 31 L25 37Z', mix(color, dark, .16));
    for (let i = 0; i < 22; i++) {
      const x = 14 + Math.sin(i * 5) * 9 + (i % 5) * 3;
      const y = (i * 11 % 51) - 26;
      ellipse(ctx,x,y,1.7,1.3,i % 3 ? color : '#fff');
    }
    glaze(ctx, 31, -36, 9, 4, .94, -.5);
    ctx.restore();
  }
  ellipse(ctx, 0, 0, 5, 16, enamel(ctx, color));
}

function raspberry(ctx, color) {
  const rows = [2, 3, 4, 4, 3];
  rows.forEach((count, row) => {
    for (let i = 0; i < count; i++) {
      const x = (i - (count-1)/2) * 21;
      const y = 33 - row * 16 + Math.cos(i * 4 + row) * 2;
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(.31,.3);
      ellipse(ctx,0,0,46,46,enamel(ctx, color));
      glaze(ctx,-18,-19,14,10,.94,-.6);
      ctx.restore();
    }
  });
  shape(ctx, 'M0 -29 Q-28 -41 -37 -33 L-18 -23 L-23 -12 L-2 -20 L8 -8 L10 -21 L33 -16 L24 -30 L39 -35 L11 -37 L7 -47 L-2 -45Z',
    glass(ctx, '#688948'), '#526b3d', 1.2);
}

function auroraDrop(ctx, color) {
  const outline = 'M-9 -41 Q0 -53 10 -41 C26 -21 48 -5 46 16 C43 55 -36 61 -46 18 C-51 -4 -26 -23 -9 -41Z';
  shape(ctx, outline, glass(ctx,color), mix(color, dark, .32), 1.3);
  shape(ctx, 'M-38 22 Q-1 52 35 7 Q45 32 4 41 Q-22 43 -38 22Z', '#fff3caaf');
  shape(ctx, 'M-36 12 Q-25 -21 -4 -24 Q-21 -5 -22 20Z', '#f1ffffb8');
  glaze(ctx, 28, 7, 7, 24, .85, -.48);
  eyelet(ctx,-34,color);
}

function fanLeaf(ctx, color) {
  const rim = mix(color,'#967887',.42);
  shape(ctx,'M-10 -43 Q0 -51 9 -44 Q19 -28 39 -13 Q54 -1 41 13 Q43 28 29 31 Q21 46 6 42 Q-10 52 -24 37 Q-41 36 -40 21 Q-54 10 -43 -7 Q-16 -27 -10 -43Z',
    glass(ctx,color),rim,1.5);
  for (let i = -3; i <= 3; i++) {
    const x = i * 13;
    const y = 40 - i * i * 3;
    const rib = 'M0 -25 Q' + x * .35 + ' 0 ' + x + ' ' + y;
    shape(ctx,rib,null,rim,3);
    ctx.save();
    ctx.translate(2,0);
    shape(ctx,rib,null,i%2 ? '#e7fffc' : '#fff2d5',2.8);
    ctx.restore();
  }
  glaze(ctx,-19,3,19,9,.9,-.48);
  eyelet(ctx,-36,color);
}

function filigree(ctx, color) {
  const gold = metal(ctx,'#CCA757');
  ellipse(ctx,0,0,47,46,glass(ctx,color));
  for (let i = 0; i < 22; i++) {
    ctx.save();
    ctx.rotate(i * Math.PI / 11);
    ellipse(ctx,0,-42,6.8,6.6,gold);
    ellipse(ctx,0,-42,2.8,3.1,'#87613c');
    ctx.restore();
  }
  ellipse(ctx,0,0,36,36,gold);
  ellipse(ctx,0,0,33,32,enamel(ctx,color));
  glaze(ctx,-16,-19,14,6,.8,-.6);
}

function ricePearl(ctx, color) {
  const outline = 'M-45 -21 C-38 -56 -7 -42 18 -37 C39 -35 50 -14 46 11 C39 39 10 52 -18 41 Q-52 29 -45 -21Z';
  shape(ctx,outline,linear(ctx,-14,-43,14,43,[
    [0,mix(color,dark,.35)],[.16,mix(color,white,.8)],[.38,color],
    [.65,mix(color,'#bdb1af',.72)],[.83,mix(color,white,.7)],[1,mix(color,dark,.3)],
  ]),mix(color,dark,.4),1.2);
  shape(ctx,'M-34 -27 Q-7 -43 17 -24 Q-20 -28 -29 6Z','#fffC');
  glaze(ctx,24,15,16,8,.98,-.67);
  ellipse(ctx,-39,0,3.5,8,mix(color,dark,.57));
}

function apple(ctx, color) {
  eyelet(ctx,-40,'#dab675');
  shape(ctx,'M-1 -21 Q-4 -30 -3 -35 L4 -35 L4 -19Z','#886338');
  shape(ctx,'M0 -23 Q-22 -42 -32 -29 Q-21 -17 0 -23Z','#8aa365');
  shape(ctx,'M0 -20 C-35 -40 -50 -18 -46 6 Q-44 48 -20 46 L-1 43 C32 53 42 36 46 4 Q49 -38 0 -20Z',
    enamel(ctx,color),mix(color,dark,.3),1.4);
  shape(ctx,'M0 -13 Q-38 -31 -34 5 Q-32 37 -13 33 Q0 28 13 33 Q31 35 33 1 Q34 -30 0 -13Z','#fff0ce');
  ellipse(ctx,-6,6,2.6,6,'#80422c',-.6);
  ellipse(ctx,6,6,2.6,6,'#80422c',.6);
  glaze(ctx,-30,-17,13,6,.88,-.4);
  glaze(ctx,12,19,15,6,.55,-.38);
}

function lemon(ctx, color) {
  eyelet(ctx,-40,'#d29e40');
  shape(ctx,'M-5 -34 Q-9 -24 -11 -14 M4 -34 Q12 -32 19 -25',null,'#b77e2d',3.4);
  shape(ctx,'M7 -27 Q42 -34 46 0 Q15 -1 7 -27Z',glass(ctx,'#65974b'),'#5a8146',1);
  shape(ctx,'M10 -25 L37 -6',null,'#749356',2);
  shape(ctx,'M-15 -16 Q-11 -25 -3 -18 C34 -9 35 31 5 41 Q-1 52 -8 43 C-51 35 -47 -7 -15 -16Z',
    enamel(ctx,color),mix(color,'#ae6815',.38),1.3);
  for (let i = 0; i < 38; i++) {
    const angle = i * 2.4;
    const r = Math.sqrt(i/38)*26;
    ellipse(ctx,-6 + r*Math.cos(angle),13 + r*Math.sin(angle),1.1,.85,'#fff9');
  }
  glaze(ctx,-23,0,9,14,.75,.56);
  ctx.translate(-23,-25);
  ctx.scale(.38,.27);
  flower(ctx,'#fff6e9',false);
}

function goldFlakes(ctx,color) {
  round(ctx,color,false);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0,0,44,0,Math.PI*2);
  ctx.clip();
  for (let i = 0; i < 15; i++) {
    ctx.rotate(2.39);
    const r = Math.sin(i*3.8)*18;
    shape(ctx,'M' + r + ' 0 l-9 -12 12 -7 -3 -18 6 -11',null,i%2 ? '#fff8' : '#53364744',1.1);
    ctx.save();
    ctx.translate(r,-12 - (i*7 % 28));
    ctx.scale(.6 + (i % 4)*.23,1);
    shape(ctx,'M-5 1 L-3 -4 L-1 -1 L4 -4 L6 -1 L1 2 L1 5Z',i%2 ? '#e3b553' : '#b68832','#fff1af',.8);
    ctx.restore();
  }
  glaze(ctx,-24,-18,18,11,.75,-.72);
  ctx.restore();
}

function eyePins(ctx, color) {
  const silver = metal(ctx,color);
  for (let i = -1; i <= 1; i++) {
    ctx.save();
    ctx.translate(i*11,i*10);
    ctx.rotate(.71 + i*.18);
    shape(ctx,'M0 -42V31',null,'#655957',5);
    shape(ctx,'M0 -42V31',null,silver,4);
    eyelet(ctx,38,color);
    ctx.restore();
  }
}

function jumpRings(ctx, color) {
  const silver = metal(ctx,color);
  for (const [x,y,r,angle] of [[-16,-16,25,.8],[17,10,24,2.9],[-16,23,17,4.6]]) {
    const path = new Path2D();
    path.arc(x,y,r,angle,angle + 6.02);
    shape(ctx,path,null,'#6b625f',8);
    shape(ctx,path,null,silver,6);
    shape(ctx,path,null,'#fff9',1.7);
  }
}

function extender(ctx, color) {
  const ring = new Path2D();
  ring.arc(0, 0, 42, -.73, 5.52);
  shape(ctx, ring, null, mix(color, dark, .75), 15);
  shape(ctx, ring, null, metal(ctx, color), 11);
  shape(ctx, 'M-40 -8 Q-37 -28 -20 -35 M38 15 Q33 30 20 35', null, '#fffC', 3);
  shape(ctx, 'M26 -25 L35 -34', null, mix(color, dark, .6), 2);
}

function bellFlower(ctx, color) {
  const rim = mix(color, dark, .28);
  // The far petals curl down behind the opening of the bell.
  shape(ctx, 'M-44 24 Q-39 43 -24 37 Q-13 54 1 41 Q19 52 27 36 Q43 41 45 24 Q16 -15 -44 24Z',
    linear(ctx, 0, 8, 0, 46, [[0, rim], [.55, color], [1, mix(color, white, .57)]]), rim, 1);
  shape(ctx, 'M-37 25 Q-31 36 -21 32 Q-10 47 0 35 Q14 44 22 31 Q33 34 40 24 Q4 -8 -37 25Z',
    mix(color, dark, .26));
  const bell = 'M-47 22 C-43 10 -33 6 -31 -17 Q-27 -45 -2 -47 Q27 -48 32 -16 C34 6 46 12 47 24 Q42 36 29 24 Q18 13 10 27 Q-4 46 -16 24 Q-25 15 -33 25 Q-44 35 -47 22Z';
  shape(ctx, bell, radial(ctx, -16, -27, 0, -2, -4, 57, [
    [0, mix(color, white, .74)], [.34, mix(color, white, .35)], [.67, color], [1, rim],
  ]), rim, 1.1);
  shape(ctx, 'M-6 -43 C-30 -24 -14 -2 -40 24 Q-25 10 -16 21 Q-8 40 5 31 C-15 22 -22 -3 -6 -43Z', '#fffcff45');
  shape(ctx, 'M4 -42 Q21 -21 16 18 Q30 10 40 23 C20 1 31 -28 4 -42Z', '#fff6fb39');
  shape(ctx, 'M-41 25 Q-25 6 -14 24 Q-3 40 8 25 Q18 6 35 25', null, '#fff9', 2.1);
  ellipse(ctx, -1, -44, 5.2, 1.9, mix(color, dark, .44));
  glaze(ctx, -16, -28, 12, 7, .73, -.75);
  glaze(ctx, 12, -6, 6, 16, .34, -.24);
}

function tinyLeaf(ctx, color) {
  const rim = mix(color, dark, .56);
  const leaf = 'M0 -42 C-27 -36 -49 -19 -43 4 Q-42 26 0 48 Q41 28 44 2 C49 -19 28 -36 0 -42Z';
  shape(ctx, leaf, linear(ctx, -41, -17, 37, 18, [
    [0, rim], [.24, mix(color, white, .53)], [.46, color], [.58, rim],
    [.84, mix(color, white, .34)], [1, color],
  ]), rim, 1.8);
  shape(ctx, 'M0 -35 Q-5 4 0 43', null, rim, 4);
  shape(ctx, 'M3 -33 Q-2 4 3 40', null, '#fff7be', 2.2);
  for (const sign of [-1, 1]) {
    ctx.save();
    ctx.scale(sign, 1);
    for (const [start, tip] of [[-15, 22], [0, 35], [14, 38], [28, 26]]) {
      const branch = 'M2 ' + start + ' Q16 ' + (start - 4) + ' ' + tip + ' ' + (start - 14);
      shape(ctx, branch, null, rim, 3.2);
      ctx.save();
      ctx.translate(0, 1.9);
      shape(ctx, branch, null, '#fff9cecf', 1.8);
      ctx.restore();
    }
    ctx.restore();
  }
  eyelet(ctx, -39, color);
  glaze(ctx, -25, -19, 15, 6, .85, -.49);
  glaze(ctx, 18, 24, 9, 4, .79, -.65);
}

function glassSphere(ctx, color) {
  const edge = mix(color, dark, .49);
  ellipse(ctx, 0, 0, 48, 48, edge);
  ellipse(ctx, 0, 0, 46.5, 46.5, radial(ctx, 6, 11, 1, 0, 0, 47, [
    [0, mix(color, white, .64)], [.43, color], [.78, mix(color, dark, .29)],
    [.93, mix(color, white, .25)], [1, edge],
  ]));
  // The horizontal bore refracts the silver wire, with darker ends at the rim.
  shape(ctx, 'M-47 -6 Q-4 -12 47 -5 L47 6 Q0 13 -47 6Z', linear(ctx, 0, -8, 0, 8, [
    [0, edge], [.32, mix(color, white, .84)], [.48, mix(color, '#716879', .69)],
    [.72, color], [1, mix(color, white, .7)],
  ]));
  for (const x of [-45, 45]) ellipse(ctx, x, 0, 2.8, 6.7, edge);
  shape(ctx, 'M-38 14 Q-22 30 12 21 Q-7 44 -27 31Z', '#fff6');
  shape(ctx, 'M26 -25 Q46 -6 25 23 Q31 -3 21 -21Z', '#fff7');
  glaze(ctx, -18, -24, 22, 14, .92, -.56);
  shape(ctx, 'M-33 -23 Q-27 -36 -12 -37 L-9 -29 Q-23 -26 -27 -17Z', '#fffd');
  ellipse(ctx, -7, -37, 3, 1.7, white, -.2);
  glaze(ctx, 16, 31, 18, 7, .86, -.56);
}

function metalLoop(ctx, color, path) {
  shape(ctx, path, null, mix(color, dark, .73), 9);
  shape(ctx, path, null, metal(ctx, color), 6);
  shape(ctx, path, null, '#fffc', 1.6);
}

function linkPair(ctx, color) {
  // One link turns slightly away. Repeat the near arc to interlock the pair.
  const near = new Path2D();
  near.ellipse(-19, 0, 26, 27, 0, 0, Math.PI * 2);
  metalLoop(ctx, color, near);
  const far = new Path2D();
  far.ellipse(19, 0, 26, 17, -.21, 0, Math.PI * 2);
  metalLoop(ctx, color, far);
  const overlap = new Path2D();
  overlap.ellipse(-19, 0, 26, 27, 0, .12, 1.25);
  metalLoop(ctx, color, overlap);
}

function clasp(ctx, color) {
  // The hook on the first piece faces the final jump ring at the seam.
  ctx.scale(-1, 1);
  const edge = mix(color, dark, .66);
  const finish = metal(ctx, color);
  const loop = new Path2D();
  loop.ellipse(-38, 0, 7, 15, 0, 0, Math.PI * 2);
  metalLoop(ctx, color, loop);
  shape(ctx, 'M-8 8 L-11 33 Q-17 34 -15 43 Q-12 49 -7 44 L4 20Z', finish, edge, 1.7);
  shape(ctx, 'M-30 -6 Q-14 -44 21 -42 C42 -42 55 -4 43 20 Q39 30 30 33 L28 17 C43 6 35 -26 19 -22 C4 -20 2 -3 3 15 L-7 27 Q-24 25 -30 9Z',
    finish, edge, 2.1);
  shape(ctx, 'M-7 15 L30 17 L32 32 L-10 30Z', linear(ctx, 0, 15, 0, 32, [
    [0, color], [.4, mix(color, white, .84)], [.8, color], [1, edge],
  ]), edge, 1.6);
  shape(ctx, 'M-21 -10 Q-4 -37 21 -37 Q37 -37 43 -9', null, '#fffD', 2.5);
  ellipse(ctx, -15, 2, 6, 11, edge);
  ellipse(ctx, -15, 1, 4.8, 9.7, finish);
  glaze(ctx, -16, -4, 3, 4, .93);
}

// Coordinates here are in mm, relative to the ring centre.
export function drawPin(ctx, color, radius, height) {
  const finish = linear(ctx, -1, 0, 1, 0, [
    [0, mix(color, dark, .5)], [.38, mix(color, white, .8)], [.61, color], [1, mix(color, dark, .55)]
  ]);
  const eye = new Path2D();
  eye.ellipse(0, radius + .95, .93, 1.62, .15, 0, Math.PI * 2);
  eye.moveTo(0, radius + 2.57);
  eye.lineTo(0, height - .5);
  shape(ctx, eye, null, mix(color, dark, .64), .73);
  shape(ctx, eye, null, finish, .42);
  ellipse(ctx, 0, height - .5, 1.04, .5, finish);
}

const painters = {
  bellFlower, tinyLeaf, glassSphere, glassHeart, prismBall, linkPair, clasp,
  auroraDrop, fanLeaf, filigree, ricePearl, apple, lemon, goldFlakes, eyePins, jumpRings, extender,
  pearl, strawberry, crystal, spacer, heart, cube, drop, seed,
  facetedDrop, leaf, blossom, butterfly, raspberry,
  floralSpacer: (ctx, color) => blossom(ctx, color, true),
  glassStar: (ctx, color) => star(ctx, color, 'glass'),
  pendantStar: (ctx, color) => star(ctx, color, 'pendant'),
  acrylicStar: (ctx, color) => star(ctx, color, 'acrylic'),
  steelStar: (ctx, color) => star(ctx, color, 'steel'),
  berryCut: cutCrystal,
  rondelle: (ctx, color) => cutCrystal(ctx, color, true),
  flower: (ctx, color) => flower(ctx, color, false),
  daisy: (ctx, color) => flower(ctx, color, true),
  round: (ctx, color) => round(ctx, color, false),
  oval: (ctx, color) => round(ctx, color, true),
};

const sprites = new Map();

function beadSprite(model, color) {
  const drawing = model.shape || model.id;
  const key = drawing + color;
  if (sprites.has(key)) return sprites.get(key);
  const tile = document.createElement('canvas');
  tile.width = tile.height = 200;
  const ctx = tile.getContext('2d');
  ctx.translate(100, 100);
  ctx.scale(2, 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  (painters[drawing] || painters.round)(ctx, color);
  // Limit memory use while dragging through a continuous color picker.
  if (sprites.size >= 96) sprites.delete(sprites.keys().next().value);
  sprites.set(key, tile);
  return tile;
}

// All caller coordinates share the same unit. The angle is in radians.
export function drawBead(ctx, model, color, x, y, width, height, angle = 0) {
  if (!model || !(width > 0 && height > 0)) return;
  const tile = beadSprite(model, color || model.color);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(tile, -width / 2, -height / 2, width, height);
  ctx.restore();
}

export function renderSwatch(canvas, model, color = model.color) {
  const width = canvas.clientWidth || 64;
  const height = canvas.clientHeight || 56;
  const dpr = Math.max(2, Math.min(window.devicePixelRatio || 1, 3));
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // Hardware swatches use a square drawing area and have no strand dimensions.
  const ratio = model.width ? model.width / model.height : 1;
  const h = Math.min(width * .78 / ratio, height * .80);
  const w = h * ratio;
  const x = width / 2, y = height / 2 - 1;
  ctx.save();
  ctx.translate(x + w * .03, y + h * .44);
  ctx.scale(w * .50, Math.max(2, h * .12));
  ellipse(ctx, 0, 0, 1, 1, radial(ctx, 0, 0, 0, 0, 0, 1, [[0, 'rgba(110,73,58,.20)'], [1, 'rgba(110,73,58,0)']]));
  ctx.restore();
  drawBead(ctx, model, color, x, y, w, h);
}
