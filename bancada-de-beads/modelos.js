import { strandSize } from './beads.js';

// As peças de cada lado seguem a ordem da ponta até o centro.
const pearl = { modelId: 'pearl', color: '#F9F1DF' };
const crystal = { modelId: 'crystal', color: '#CCD1DE' };
const spacer = { modelId: 'spacer', color: '#A0A4AF' };
const seed = { modelId: 'seed', color: '#F2D3B0' };
const silver = '#B6BCC5';
const extender = (...children) => ({ modelId: 'extender', color: silver, children });

const side = [
  pearl, spacer, crystal, pearl, spacer, crystal, seed,
  extender({ modelId: 'heart', color: '#96CFDC' }, seed),
  crystal, seed,
  extender(seed, { modelId: 'glass-star-8', color: '#37AEDE' }),
  seed, crystal
];
const center = extender(
  { modelId: 'round', color: '#EFD5BB' },
  { modelId: 'glass-star-10', color: '#C0E2E9' },
  { modelId: 'glass-star-8', color: '#E6D3B4' }
);

const emily = {
  id: 'emily',
  name: 'Emily',
  target: 42,
  threadColor: silver,
  items: [...side, center, ...side.slice().reverse()],
  preview: [7, 20]
};

// Louise é montada a partir da framboesa central. As duas metades variam
// levemente de tom, como as flores translúcidas da referência.
const metal = modelId => ({ modelId, color: silver });
const eye = metal('eye-link');
const pair = metal('link-pair');
const ring = metal('jump-link');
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
