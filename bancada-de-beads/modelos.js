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

// A ordem desta lista define a ordem no menu. O recorte da miniatura é opcional.
export const PRESETS = [emily];
