const glassStarUrl = 'https://onelink.shein.com/64/6bd6jwzb6wea?ismg_ol=AtCvvhKujEu_01_KOC-C';

// A argola ocupa uma posição no fio. As contas da haste ficam em children.
export const EXTENDER = { id: 'extender', name: 'Extensor', width: 6, height: 6, color: '#B6BCC5', estimated: true };

// Modelos disponíveis na bancada. Cada id identifica uma peça nos rascunhos.
// width é a largura ao longo do fio. height é a altura transversal. Ambas em mm.
// Use shape para reaproveitar o desenho de outro modelo, por exemplo shape: "pearl".
export const CATALOG = [
  { id: 'pearl', name: 'Pérola', width: 8, height: 8, color: '#F3E6D1', family: 'Clássicas' },
  { id: 'strawberry', name: 'Morango', width: 12, height: 14, color: '#E96576', family: 'Figurativas' },
  { id: 'crystal', name: 'Cristal', width: 8, height: 9, color: '#B497D7', family: 'Cristais' },
  { id: 'spacer', name: 'Entremeio', width: 5, height: 8, color: '#D6A752', family: 'Metálicas' },
  { id: 'flower', name: 'Flor', width: 10, height: 10, color: '#EFA8BE', family: 'Figurativas' },
  { id: 'round', name: 'Miçanga redonda', width: 6, height: 6, color: '#8FC4DC', family: 'Clássicas' },
  { id: 'heart', name: 'Coração', width: 11, height: 10, color: '#E67796', family: 'Figurativas' },
  { id: 'oval', name: 'Oliva', width: 10, height: 7, color: '#ACBE85', family: 'Clássicas' },
  { id: 'daisy', name: 'Margarida', width: 12, height: 12, color: '#F9F0DD', family: 'Figurativas' },
  { id: 'cube', name: 'Cubo', width: 7, height: 7, color: '#D7B283', family: 'Clássicas' },
  { id: 'drop', name: 'Gota', width: 8, height: 12, color: '#84BEBB', family: 'Clássicas' },
  { id: 'seed', name: 'Miçanguinha', width: 3, height: 3, color: '#EBA88B', family: 'Clássicas' },

  // estimated identifica medidas aproximadas. anchor é a posição do fio na altura da arte (0 = topo).
  {
    id: 'glass-drop', name: 'Gota de cristal', shape: 'facetedDrop', family: 'Cristais',
    width: 12, height: 8, color: '#79BED4', estimated: true,
    pack: '50 gotas de vidro',
    shopUrl: 'https://onelink.shein.com/64/6bd6f7ao0ft3?ismg_ol=3uS0JEyjTit_01_KOC-C',
  },
  {
    id: 'glass-leaf', name: 'Folha de vidro', shape: 'leaf', family: 'Figurativas',
    width: 11, height: 18, color: '#94BC82', anchor: 0.15,
    pack: '50 folhas de 11 × 18 mm em cores variadas',
    shopUrl: 'https://onelink.shein.com/64/6bd6ilmkhkx1?ismg_ol=71OIV4waPoG_01_KOC-C',
  },
  {
    id: 'plum-blossom', name: 'Flor de ameixeira', shape: 'blossom', family: 'Figurativas',
    width: 10, height: 10, color: '#F0ABB8', estimated: true,
    pack: '100 flores de acrílico em cores variadas',
    shopUrl: 'https://onelink.shein.com/64/6bd6jf80q911?ismg_ol=BWxIXkcqjy4_01_KOC-C',
  },
  {
    id: 'glass-star-8', name: 'Estrela de vidro', shape: 'glassStar', family: 'Cristais',
    width: 8, height: 8, color: '#9ABEDA',
    pack: '50 estrelas de vidro de 8 ou 10 mm',
    shopUrl: glassStarUrl,
  },
  {
    id: 'glass-star-10', name: 'Estrela de vidro', shape: 'glassStar', family: 'Cristais',
    width: 10, height: 10, color: '#E6A2AD',
    pack: '50 estrelas de vidro de 8 ou 10 mm',
    shopUrl: glassStarUrl,
  },
  {
    id: 'resin-fruit', name: 'Frutas de resina', shape: 'apple', family: 'Pingentes',
    width: 14, height: 16, color: '#EC5457', estimated: true, anchor: 0.1,
    pack: 'Mix aleatório de 8 ou 16 frutas. A maçã é um exemplo.',
    shopUrl: 'https://onelink.shein.com/64/6bd6kmmpnm0f?ismg_ol=H9EKSelkO5z_01_KOC-C',
  },
  {
    id: 'floral-spacer', name: 'Flor espaçadora', shape: 'floralSpacer', family: 'Figurativas',
    width: 7, height: 7, color: '#A996D7', estimated: true,
    pack: '50 ou 300 espaçadores florais',
    shopUrl: 'https://onelink.shein.com/64/6bd6l6d0c07r?ismg_ol=7l9OEzkmLkj_01_KOC-C',
  },
  {
    id: 'strawberry-cut', name: 'Cristal morango', shape: 'berryCut', family: 'Cristais',
    width: 8, height: 8, color: '#B3A2DB',
    pack: '95 cristais de 8 mm com lapidação morango',
    shopUrl: 'https://onelink.shein.com/64/6bd6lo4b2hit?ismg_ol=8OmczpXwNlh_01_KOC-C',
    // O segundo link da afiliada leva ao mesmo anúncio. É usado na lista de materiais.
    listUrl: 'https://onelink.shein.com/64/6bd6m5vl2za0?ismg_ol=GIZ4Orl2Vwd_01_KOC-C',
  },
  {
    id: 'glitter-butterfly', name: 'Borboleta com glitter', shape: 'butterfly', family: 'Figurativas',
    width: 14, height: 11, color: '#E490B7', estimated: true,
    pack: '30 borboletas de acrílico em cores variadas',
    shopUrl: 'https://onelink.shein.com/64/6bd6mlnt9fkz?ismg_ol=JQzk8YsI61n_01_KOC-C',
  },
  {
    id: 'glass-raspberry', name: 'Framboesa de vidro', shape: 'raspberry', family: 'Figurativas',
    width: 12, height: 12, color: '#D23856', estimated: true,
    pack: '2, 5 ou 10 framboesas de aproximadamente 12 mm',
    shopUrl: 'https://onelink.shein.com/64/6bd6n1g2m0wd?ismg_ol=B6B6W2aREBS_01_KOC-C',
  },
  {
    id: 'iridescent-drop', name: 'Gota iridescente', shape: 'auroraDrop', family: 'Pingentes',
    width: 8, height: 12, color: '#ADD3E4', estimated: true, anchor: 0.16,
    pack: '30 gotas planas com reflexos azuis e lilás',
    shopUrl: 'https://onelink.shein.com/64/6bd6nda9sm84?ismg_ol=6iGTXr2OCY5_01_KOC-C',
  },
  {
    id: 'iridescent-leaf', name: 'Folha furta-cor', shape: 'fanLeaf', family: 'Pingentes',
    width: 12, height: 13, color: '#DDD5ED', estimated: true, anchor: 0.12,
    pack: '50 pingentes de folha com brilho iridescente',
    shopUrl: 'https://onelink.shein.com/64/6bd6nt2hqn17?ismg_ol=LuM4kPRwklb_01_KOC-C',
  },
  {
    id: 'gold-trim', name: 'Acrílico com dourado', shape: 'filigree', family: 'Figurativas',
    width: 11, height: 9, color: '#DA9A9B', estimated: true,
    pack: 'Mix de 40 g com formas variadas. A oval é um exemplo.',
    shopUrl: 'https://onelink.shein.com/64/6bd6oatrr4va?ismg_ol=CoRxSWqeWM2_01_KOC-C',
  },
  {
    id: 'pink-glass', name: 'Vidro rosa', shape: 'round', family: 'Clássicas',
    width: 8, height: 8, color: '#F4B4CC', estimated: true,
    pack: '100 contas de vidro rosa em opções de tamanho',
    shopUrl: 'https://onelink.shein.com/64/6bd6oomzjipw?ismg_ol=IlhMajb5Av4_01_KOC-C',
  },
  {
    id: 'aurora-glass', name: 'Rondela de cristal', shape: 'rondelle', family: 'Cristais',
    width: 5, height: 7, color: '#DBCEC1', estimated: true,
    pack: 'Fio de contas de vidro facetadas',
    shopUrl: 'https://onelink.shein.com/64/6bd6p4f8fyg1?ismg_ol=FieM9ioWMUL_01_KOC-C',
  },
  {
    id: 'rice-pearl', name: 'Pérola de arroz', shape: 'ricePearl', family: 'Clássicas',
    width: 7, height: 5, color: '#F4E7D3', estimated: true,
    pack: '200 pérolas irregulares',
    shopUrl: 'https://onelink.shein.com/64/6bd6pk7hceb9?ismg_ol=5RZwyEQyxQ7_01_KOC-C',
  },
  {
    id: 'lemon-charm', name: 'Limão com strass', shape: 'lemon', family: 'Pingentes',
    width: 12, height: 18, color: '#F6D533', estimated: true, anchor: 0.1,
    pack: 'Pingentes de limão com flor e folha',
    shopUrl: 'https://onelink.shein.com/64/6bd6q1ys2vj5?ismg_ol=KUTr1SIKuJa_01_KOC-C',
  },
  {
    id: 'acrylic-star', name: 'Estrela de acrílico', shape: 'acrylicStar', family: 'Figurativas',
    width: 12, height: 12, color: '#B7A0ED',
    pack: '30, 50 ou 100 estrelas com furo horizontal de passagem',
    shopUrl: 'https://onelink.shein.com/64/6bd6qdsyr7gh?ismg_ol=4SJNQmmREAX_01_KOC-C',
  },
  {
    id: 'gold-flakes', name: 'Vidro com folha de ouro', shape: 'goldFlakes', family: 'Cristais',
    width: 8, height: 8, color: '#7CC2CD', estimated: true,
    pack: '50 contas de vidro craquelado com folha de ouro',
    shopUrl: 'https://onelink.shein.com/64/6bd6qtl6xnrq?ismg_ol=0kwSOJm0yY7_01_KOC-C',
  },
  {
    id: 'assorted-pearl', name: 'Pérola colorida', shape: 'pearl', family: 'Clássicas',
    width: 6, height: 6, color: '#70BDCA',
    pack: 'Kit de 1.500 pérolas de 6 mm em cores sortidas',
    shopUrl: 'https://onelink.shein.com/64/6bd6rbcgy5gf?ismg_ol=21Nt6vg5LUA_01_KOC-C',
  },
  {
    id: 'steel-star', name: 'Estrela de aço', shape: 'steelStar', family: 'Pingentes',
    width: 8, height: 10, color: '#B9BBC1', estimated: true, anchor: 0.11,
    pack: '60 pingentes de estrela de aço inox',
    shopUrl: 'https://onelink.shein.com/64/6bd6rr4pulbn?ismg_ol=JuBsDMPYHfB_01_KOC-C',
  },
  // Peças da gargantilha Louise. As medidas das fotos são aproximadas.
  { id: 'pink-sphere', name: 'Esfera de vidro', shape: 'glassSphere', family: 'Cristais',
    width: 5, height: 5, color: '#DB99C5', estimated: true },
  { id: 'bell-flower', name: 'Campânula', shape: 'bellFlower', family: 'Pingentes',
    width: 10, height: 8, color: '#D8A8E5', estimated: true, anchor: .08 },
  { id: 'tiny-leaf', name: 'Folhinha', shape: 'tinyLeaf', family: 'Pingentes',
    width: 5, height: 8, color: '#BCB65C', estimated: true, anchor: .08 },
  { id: 'eye-link', name: 'Elo pequeno', shape: 'extender', family: 'Metálicas',
    width: 2, height: 2.5, color: '#B6BCC5', estimated: true },
  { id: 'jump-link', name: 'Argola', shape: 'extender', family: 'Metálicas',
    width: 5, height: 5, color: '#B6BCC5', estimated: true },
  { id: 'link-pair', name: 'Elo duplo', shape: 'linkPair', family: 'Metálicas',
    width: 5, height: 3, color: '#B6BCC5', estimated: true },
  { id: 'clasp', name: 'Fecho lagosta', shape: 'clasp', family: 'Metálicas',
    width: 10, height: 5, color: '#B6BCC5', estimated: true },
  // Vidros da Emily. As medidas foram estimadas a partir da foto.
  { id: 'glass-heart', name: 'Coração de vidro', shape: 'glassHeart', family: 'Cristais',
    width: 9, height: 8, color: '#75BEC6', estimated: true },
  { id: 'prism-ball', name: 'Cristal furta-cor', shape: 'prismBall', family: 'Cristais',
    width: 9, height: 9, color: '#D8D3E9', estimated: true },
];

// As ferragens são materiais de montagem. Não ocupam posições na sequência.
export const ACCESSORIES = [
  {
    id: 'eye-pins', name: 'Alfinetes com elo', shape: 'eyePins', family: 'Acessórios',
    color: '#C3C4C6',
    pack: '100 alfinetes de aço inox com elo',
    shopUrl: 'https://onelink.shein.com/64/6bd6sav1p4k7?ismg_ol=Ce8hyX6kcds_01_KOC-C',
  },
  {
    id: 'jump-rings', name: 'Argolas abertas', shape: 'jumpRings', family: 'Acessórios',
    color: '#B7B7BD',
    pack: 'Kit de 200 ou 1.230 argolas de aço inox',
    shopUrl: 'https://onelink.shein.com/64/6bd6soo9hif1?ismg_ol=0M0MtMDp1Ty_01_KOC-C',
  },
];
