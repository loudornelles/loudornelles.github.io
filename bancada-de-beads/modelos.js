import { strandSize } from './beads.js';

const silver = '#B6BCC5';
const extender = (...children) => ({ modelId: 'extender', color: silver, children });
const metal = modelId => ({ modelId, color: silver });
const eye = metal('eye-link');
const pair = metal('link-pair');
const ring = metal('jump-link');

// Emily, do centro para a nuca. Só a argola de cada extensor ocupa o fio.
const pearl = { modelId: 'assorted-pearl', color: '#F0EFF4' };
const prism = { modelId: 'prism-ball', color: '#D8D3E9' };
const clear = { ...prism, color: '#E8DFDF', width: 6 };
const small = { ...prism, color: '#E3DCD1', width: 4 };
const doubleStar = extender(
  small,
  { modelId: 'glass-star-10', color: '#8ACFDA' },
  { modelId: 'glass-star-8', color: '#DDD8CB' }
);
const emilySide = [
  eye, small, eye, extender(small, { modelId: 'glass-star-8', color: '#A3D4E9' }),
  eye, small, eye, extender({ modelId: 'glass-heart', color: '#75BEC6' }, small),
  eye, clear, eye, extender(pearl),
  eye, prism, eye, ring, eye, clear, eye, pair,
  ...Array.from({ length: 8 }, () => [eye, pearl, eye, ring]).flat()
];
// O fecho e o par de elos com argola ocupam 10 mm de cada lado.
const emilyCenter = 1 + emilySide.length;

const emily = {
  id: 'emily',
  name: 'Emily',
  target: 42,
  threadColor: silver,
  items: [metal('clasp'), ...emilySide.slice().reverse(), doubleStar, ...emilySide, pair, ring],
  center: emilyCenter,
  preview: [emilyCenter - 12, emilyCenter + 13],
  previous: originalEmily
};

// Louise é montada a partir da framboesa central. As duas metades variam
// levemente de tom, como as flores translúcidas da referência.
const pink = { modelId: 'pink-sphere', color: '#DB99C5' };
const faceted = { modelId: 'aurora-glass', color: '#F0BEDC', width: 4 };
const charm = (modelId, color) => ({ modelId: 'extender', color: silver, width: 5, children: [{ modelId, color }] });
const leaf = charm('tiny-leaf', '#BDB459');
const fruit = extender({ modelId: 'glass-raspberry', color: '#9555A4' });

function flowers(right) {
  const blossom = charm('plum-blossom', right ? '#F2B5C8' : '#D980AB');
  const bell = charm('bell-flower', right ? '#CB84D6' : '#E3BDE3');
  return [blossom, leaf, bell, leaf, blossom, leaf].flatMap((pendant, i) =>
    [eye, i < 2 ? faceted : pink, eye, pendant]);
}
const front = [...flowers(false).reverse(), fruit, ...flowers(true)];
const start = [metal('clasp'), leaf];
const end = [leaf, pair, ring];
const fixedLength = strandSize([...start, ...front, ...end]).mm;

function backChain(mm) {
  // Distribui a sobra em elos e esferas de tamanhos fixos, sem esticar as peças.
  const repeat = [pair, pink, ring];
  const step = strandSize(repeat).mm;
  const chain = [];
  while (step > 0 && mm >= step) {
    chain.push(...repeat);
    mm -= step;
  }
  if (mm >= 10) chain.push(pair, pink);
  else if (mm >= 5) chain.push(pair);
  if (mm % 5 >= 2.5) chain.push({ ...eye, width: 2.5 });
  return chain;
}

export const louise = {
  id: 'louise',
  name: 'Louise',
  threadColor: silver,
  easeCm: 2.5,
  previous(neck) { return this.fit(neck, 0); },
  fit(neck, ease = this.easeCm) {
    // A folga fica na corrente, sem alterar o tamanho dos pingentes.
    const target = neck + ease;
    const chain = backChain((target * 10 - fixedLength) / 2);
    const items = [...start, ...chain.slice().reverse(), ...front, ...chain, ...end];
    const center = items.indexOf(fruit);
    return { items, target, center, preview: [center - 12, center + 13] };
  }
};

// A ordem desta lista define a ordem no menu. O recorte da miniatura é opcional.
export const PRESETS = [emily, louise];

// Referência para reconhecer rascunhos intactos do primeiro modelo, com cinco extensores.
function originalEmily() {
  const pearl = { modelId: 'pearl', color: '#F9F1DF' };
  const crystal = { modelId: 'crystal', color: '#CCD1DE' };
  const spacer = { modelId: 'spacer', color: '#A0A4AF' };
  const seed = { modelId: 'seed', color: '#F2D3B0' };
  const side = [
    pearl, spacer, crystal, pearl, spacer, crystal, seed,
    extender({ modelId: 'heart', color: '#96CFDC' }, seed),
    crystal, seed, extender(seed, { modelId: 'glass-star-8', color: '#37AEDE' }),
    seed, crystal
  ];
  const center = extender(
    { modelId: 'round', color: '#EFD5BB' },
    { modelId: 'glass-star-10', color: '#C0E2E9' },
    { modelId: 'glass-star-8', color: '#E6D3B4' }
  );
  return { target: 42, items: [...side, center, ...side.slice().reverse()] };
}
