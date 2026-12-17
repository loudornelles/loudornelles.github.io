import { CATALOG, modelFor, renderSwatch, strandSize, widthLabel, extenderHeight } from './beads.js';
import { ACCESSORIES, EXTENDER } from './catalogo.js';
import { PRESETS } from './modelos.js';
import { shopLink } from './shop.js';
import { DEFAULT_THREAD_COLOR, drawLine, drawNeck } from './previews.js';
import { icon, insertIcons } from './icons.js';
import { renderList } from './list.js';
import { openExport, openNeck } from './export.js';

const $ = id => document.getElementById(id);
const threadPresets = document.querySelectorAll('.thread-presets button');
const byId = new Map([...CATALOG, EXTENDER].map(model => [model.id, model]));
const catalogItems = [...CATALOG, ...ACCESSORIES];
const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const storageKey = 'bancada-de-beads.rascunho.v1';
const quantity = n => n + (n === 1 ? ' conta' : ' contas');
const piece = model => ({ modelId: model.id, color: model.color.toUpperCase() });
const sample = ['pearl','spacer','crystal','pearl','flower','oval','spacer','strawberry','spacer','oval','flower','pearl','crystal','spacer','pearl'];

function savedColor(value, fallback) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}
function restorePieces(items, hanging = false) {
  if (!Array.isArray(items)) return [];
  const result = [];
  for (const item of items) {
    const model = byId.get(item?.modelId);
    if (!model || (hanging && model === EXTENDER)) continue;
    const restored = { modelId: model.id, color: savedColor(item.color, model.color) };
    if (model.estimated && numberInRange(item.width, 0.1, 100, 0)) restored.width = item.width;
    if (model === EXTENDER) restored.children = restorePieces(item.children, true);
    result.push(restored);
  }
  return result;
}
function readDraft() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data && Array.isArray(data.items)) {
      const items = restorePieces(data.items);
      const selected = Math.min(items.length - 1, Math.max(0, Number.isInteger(data.selected) ? data.selected : 0));
      const children = items[selected]?.children;
      const selectedChild = Number.isInteger(data.selectedChild) && children?.[data.selectedChild] ? data.selectedChild : -1;
      return {
        items, selected, selectedChild, onExtender: !!children && (selectedChild >= 0 || data.onExtender === true),
        target: numberInRange(data.target, 15, 150, 38), neck: numberInRange(data.neck, 25, 60, 34),
        threadColor: savedColor(data.threadColor, DEFAULT_THREAD_COLOR)
      };
    }
  } catch { /* A fresh draft also works with browser storage disabled. */ }
  const items = sample.filter(id => byId.has(id)).map(id => piece(byId.get(id)));
  return { items, selected: Math.min(7, items.length - 1), selectedChild: -1, onExtender: false, target: 38, neck: 34, threadColor: DEFAULT_THREAD_COLOR };
}
function numberInRange(n, min, max, fallback) {
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}
let state = readDraft();
let backView = false;
let zoomed = false;
let family = 'Todas';
let swapping = false;
let toastTimer;
let activeEdit = null;
let drag = null;
const history = [];
const defaultPalette = [
  ['#F3E6D1','Pérola'],['#E96576','Morango'],['#EFA8BE','Rosa'],['#B497D7','Lavanda'],
  ['#8FC4DC','Azul'],['#ACBE85','Pistache'],['#D6A752','Dourado'],['#855E53','Cacau']
];

function save() {
  try { localStorage.setItem(storageKey, JSON.stringify(state)); }
  catch { $('saved').textContent = 'Rascunho só nesta sessão'; }
}
function remember() {
  history.push(structuredClone(state));
  if (history.length > 80) history.shift();
}
function mutate(update) {
  remember();
  activeEdit = null;
  update();
  finishChange();
}
function finishChange() {
  swapping = false;
  save();
  render();
}
function undo() {
  if (!history.length) return;
  state = history.pop();
  activeEdit = null;
  finishChange();
  notify('Última alteração desfeita.');
}
function presetFor(model, neck = state.neck) {
  return model.fit ? { ...model, ...model.fit(neck) } : model;
}
function matchesPreset(preset) {
  return state.target === preset.target && state.threadColor === preset.threadColor
    && state.items.length === preset.items.length && JSON.stringify(state.items) === JSON.stringify(preset.items);
}
function fittedModel() {
  return PRESETS.find(model => model.fit && matchesPreset(presetFor(model)));
}
function updateOriginalPreset() {
  // Só atualiza uma cópia intacta do modelo anterior. Respeita o desfazer após recarregar.
  const model = PRESETS.find(preset => preset.previous && matchesPreset({ ...preset, ...preset.previous(state.neck) }));
  if (!model) return;
  const key = storageKey + '.' + model.id;
  try {
    if (localStorage.getItem(key)) return;
    localStorage.setItem(key, '1');
  } catch { return; }
  remember();
  loadPreset(presetFor(model));
  notify(model.name + ' atualizada. Desfazer recupera a montagem anterior.');
}
function loadPreset(preset) {
  // Every bead, including mirrored pieces, gets its own editable copy.
  state.items = restorePieces(preset.items);
  state.target = preset.target;
  state.threadColor = preset.threadColor;
  setSelection(preset.center ?? Math.floor(state.items.length / 2), -1, false);
}
function resizeNeck(neck) {
  // Only resize an unmodified template. A user's custom pattern must never be replaced.
  const fitted = fittedModel();
  state.neck = neck;
  if (fitted) loadPreset(presetFor(fitted));
}
function applyPreset(model) {
  const preset = presetFor(model);
  backView = false;
  zoomed = false;
  mutate(() => loadPreset(preset));
  notify('Modelo ' + preset.name + ' aplicado. Desfazer recupera a montagem anterior.');
}

const presetMenu = $('presets-menu');
const presetToggle = $('presets-toggle');
function closePresets(returnFocus = false) {
  presetMenu.hidden = true;
  presetToggle.setAttribute('aria-expanded', 'false');
  if (returnFocus) presetToggle.focus({ preventScroll: true });
}
function openPresets(last = false) {
  presetMenu.hidden = false;
  presetToggle.setAttribute('aria-expanded', 'true');
  PRESETS.forEach((model, index) => {
    const preset = presetFor(model);
    const option = presetMenu.children[index];
    const active = matchesPreset(preset);
    const count = preset.items.filter(item => item.children).length;
    const detail = model.fit ? ' · base do pescoço' : count ? ' · ' + count + (count === 1 ? ' extensor' : ' extensores') : '';
    option.querySelector('.preset-copy span').textContent = fmt.format(preset.target) + ' cm' + detail;
    option.setAttribute('aria-disabled', String(active));
    option.querySelector('.preset-status').textContent = active ? 'Em uso' : '';
  });
  (last ? presetMenu.lastElementChild : presetMenu.firstElementChild).focus();
}
function setupPresets() {
  PRESETS.forEach(preset => {
    const option = document.createElement('button');
    option.type = 'button';
    option.id = 'apply-' + preset.id;
    option.className = 'necklace-preset';
    option.setAttribute('role', 'menuitem');
    option.tabIndex = -1;
    option.innerHTML = '<canvas aria-hidden="true"></canvas><span class="preset-copy"><strong></strong><span></span></span><span class="preset-status"></span>';
    option.querySelector('strong').textContent = preset.name;
    option.onclick = () => {
      closePresets(true);
      if (option.getAttribute('aria-disabled') !== 'true') applyPreset(preset);
    };
    presetMenu.append(option);
  });
  new ResizeObserver(() => {
    if (presetMenu.hidden) return;
    PRESETS.forEach((model, index) => {
      const preset = presetFor(model);
      const thumb = presetMenu.children[index].querySelector('canvas');
      const items = preset.preview ? preset.items.slice(...preset.preview) : preset.items;
      drawLine(thumb, items, -1, preset.target, { threadColor: preset.threadColor });
    });
  }).observe(presetMenu);
  presetToggle.onclick = () => presetMenu.hidden ? openPresets() : closePresets(true);
  presetToggle.onkeydown = event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    openPresets(event.key === 'ArrowUp');
  };
  presetMenu.onkeydown = event => {
    if (event.key === 'Tab') return closePresets(true);
    const first = presetMenu.firstElementChild, last = presetMenu.lastElementChild;
    const next = {
      ArrowDown: event.target.nextElementSibling || first,
      ArrowUp: event.target.previousElementSibling || last,
      Home: first, End: last
    }[event.key];
    if (next) {
      event.preventDefault();
      next.focus();
    }
  };
  function dismissOutside(event) {
    if (!presetMenu.hidden && !presetToggle.contains(event.target) && !presetMenu.contains(event.target)) closePresets();
  }
  document.addEventListener('pointerdown', dismissOutside);
  document.addEventListener('focusin', dismissOutside);
}
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').classList.add('visible');
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 1700);
}
function showEditor() {
  $('editor').scrollIntoView({ block: 'nearest' });
  ($('swap').hidden ? $('piece-width') : $('swap')).focus({ preventScroll: true });
}
function selectedPiece() {
  const main = state.items[state.selected];
  return state.selectedChild < 0 ? main : main.children[state.selectedChild];
}
function setSelection(index, child = -1, editExtender = true) {
  state.selected = index;
  state.selectedChild = child;
  state.onExtender = !!state.items[index]?.children && editExtender;
}
function focusPiece() {
  const selector = '[data-index="' + state.selected + '"]' + (state.selectedChild < 0
    ? ':not([data-child])' : '[data-child="' + state.selectedChild + '"]');
  ($('wire-pieces').querySelector(selector) || $('undo')).focus({ preventScroll: true });
}
function selectPiece(index, child = -1) {
  setSelection(index, child);
  activeEdit = null;
  swapping = false;
  save();
  if (location.hash === '#lista') {
    location.hash = 'bancada';
    requestAnimationFrame(showEditor);
  } else {
    render();
    focusPiece();
  }
}
function addExtender() {
  if (family === 'Acessórios') $('filters').firstElementChild.click();
  mutate(() => {
    const index = state.selected + 1;
    const color = state.threadColor === DEFAULT_THREAD_COLOR ? EXTENDER.color : state.threadColor;
    state.items.splice(index, 0, { modelId: EXTENDER.id, color, children: [] });
    setSelection(index);
  });
  focusPiece();
  notify('Escolha as contas do extensor no catálogo.');
}
function finishExtender() {
  setSelection(state.selected, -1, false);
  activeEdit = null;
  finishChange();
  notify('As próximas contas vão para o fio principal.');
}
function addModel(model) {
  const replace = swapping && state.selected >= 0;
  const hanging = state.onExtender;
  mutate(() => {
    if (hanging) {
      const children = state.items[state.selected].children;
      if (!replace) state.selectedChild = children.length;
      children[state.selectedChild] = piece(model);
    } else if (replace) state.items[state.selected] = piece(model);
    else {
      state.items.push(piece(model));
      setSelection(state.items.length - 1);
    }
  });
  notify(model.name + (replace ? ' · peça trocada' : hanging ? ' · no extensor' : ' · adicionada ao fio'));
}
function drawCatalog() {
  const visible = catalogItems.filter(model => {
    if (family === 'SHEIN') return model.shopUrl;
    return family === 'Todas' || model.family === family;
  });
  $('model-count').textContent = visible.length + (visible.length === 1 ? ' item' : ' itens');
  $('catalog-note').hidden = !visible.some(model => model.shopUrl);
  $('size-note').hidden = !visible.some(model => model.estimated);
  $('tiles').replaceChildren();
  $('tiles').scrollTop = 0;
  for (const model of visible) {
    const canAdd = byId.has(model.id);
    const card = document.createElement('div');
    card.className = 'catalog-item';
    const tile = document.createElement(canAdd ? 'button' : 'div');
    tile.className = 'tile';
    tile.dataset.model = model.id;
    const name = document.createElement('strong');
    name.textContent = model.name;
    const measure = document.createElement('small');
    measure.textContent = canAdd ? widthLabel(model) : 'Aço inox';
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden','true');
    tile.append(canvas, name, measure);
    if (canAdd) {
      tile.type = 'button';
      tile.setAttribute('aria-label', model.name + ', ' + measure.textContent);
      const plus = document.createElement('span');
      plus.className = 'tile-plus';
      plus.innerHTML = icon('plus');
      tile.append(plus);
      tile.addEventListener('click', () => addModel(model));
    }
    card.append(tile);
    if (model.shopUrl) card.append(shopLink(model));
    $('tiles').append(card);
    renderSwatch(canvas, model);
  }
}
function setupCatalog() {
  for (const name of ['Todas', 'SHEIN', ...new Set(catalogItems.map(m => m.family))]) {
    const btn = document.createElement('button');
    btn.textContent = name;
    if (name === 'SHEIN') btn.insertAdjacentHTML('afterbegin', icon('cart'));
    btn.setAttribute('aria-pressed', String(name === family));
    btn.onclick = () => {
      family = name;
      for (const other of $('filters').children) other.setAttribute('aria-pressed', String(other === btn));
      drawCatalog();
      updateCatalogHelp();
    };
    $('filters').append(btn);
  }
}
function updateCatalogHelp() {
  $('catalog-finish').hidden = !state.onExtender;
  $('catalog').classList.toggle('hanging', state.onExtender);
  if (family === 'Acessórios') {
    $('catalog-help').textContent = 'As ferragens são materiais de montagem e não entram no comprimento do fio.';
  } else if (state.onExtender && !swapping) {
    $('catalog-help').textContent = 'Toque para pendurar uma conta no extensor da posição ' + (state.selected + 1) + '.';
  } else {
    $('catalog-help').textContent = swapping ? 'Escolha no catálogo a peça que vai substituir a selecionada.' : 'Toque em uma peça com + para adicioná-la ao fio.';
  }
}
function drawRuler(unit, zero) {
  // Marks follow the same pixels-per-millimetre ratio as the strand.
  const ruler = $('ruler');
  ruler.replaceChildren();
  if (!unit) return;
  const width = ruler.clientWidth;
  const major = [10,20,50,100,200,500,1000,2000].find(mm => unit * mm >= 32) || Math.ceil(32 / unit / 100) * 100;
  const tick = major / 5;
  const start = Math.ceil(-zero / (unit * tick));
  const end = Math.floor((width - zero) / (unit * tick));
  for (let i = start; i <= end; i++) {
    const mm = i * tick;
    const x = zero + mm * unit;
    const full = i % 5 === 0;
    const mark = document.createElement(full ? 'b' : 'i');
    mark.style.left = x + 'px';
    ruler.append(mark);
    if (full && x > 10 && x < width-10 && mm >= 0) {
      const label = document.createElement('span');
      label.textContent = fmt.format(mm / 10) + (mm === 0 ? ' cm' : '');
      label.style.left = x + 'px';
      ruler.append(label);
    }
  }
}
function hitButton(hit, siblings, parent = -1) {
  const vertical = parent >= 0;
  const index = vertical ? parent : hit.index;
  const child = vertical ? hit.index : -1;
  const main = state.items[index];
  const model = modelFor(vertical ? main.children[child] : main);
  const button = document.createElement('button');
  button.dataset.index = index;
  if (vertical) button.dataset.child = child;
  const label = vertical ? 'conta ' + (child + 1) + ' do extensor ' + (index + 1) : 'peça ' + (index + 1);
  button.setAttribute('aria-label', 'Selecionar ' + label + ', ' + model.name);
  button.setAttribute('aria-pressed', String(state.selected === index && state.selectedChild === child));
  button.title = model.name + ' · ' + widthLabel(model);
  // Expand across the drag direction only, keeping neighbouring targets separate.
  const width = vertical ? Math.max(16, hit.width) : hit.width;
  const height = vertical ? hit.height : Math.max(hit.height + 6, 40);
  button.style.left = hit.x + (hit.width - width) / 2 + 'px';
  button.style.top = hit.y + (hit.height - height) / 2 + 'px';
  button.style.width = width + 'px';
  button.style.height = height + 'px';
  button.onclick = () => selectPiece(index, child);
  if (siblings.length > 1) {
    button.className = vertical ? 'drag-y' : 'drag-x';
    button.onpointerdown = event => {
      if (drag || !event.isPrimary || event.button !== 0) return;
      button.setPointerCapture(event.pointerId);
      const start = vertical ? event.clientY : event.clientX;
      drag = { pointerId: event.pointerId, start, parent, from: hit.index, hits: siblings, to: null };
    };
  }
  button.onkeydown = event => {
    if (event.key !== 'Delete' && event.key !== 'Backspace') return;
    event.preventDefault();
    if (!event.repeat) removePiece(index, child);
  };
  return button;
}
function drawPreviews() {
  drag = null;
  const { items, selected, selectedChild, target, neck, threadColor } = state;
  const canvas = $('wire-preview');
  const board = canvas.closest('.wire-board');
  const viewport = $('wire-scroll');
  const { mm } = strandSize(items);
  const canZoom = mm * 3 > viewport.clientWidth;
  if (!canZoom) zoomed = false;
  $('wire-zoom-tools').hidden = !canZoom;
  $('wire-zoom').textContent = zoomed ? 'Ver fio inteiro' : 'Ampliar fio';
  $('pan-left').hidden = $('pan-right').hidden = !zoomed;
  $('wire-stage').style.width = zoomed ? Math.min(3200, Math.ceil(mm * 4.6 + 64)) + 'px' : '100%';
  const longest = items.reduce((max, item) => Math.max(max, extenderHeight(item)), 0);
  if (longest) {
    const unit = Math.min(4.6, canvas.clientWidth * .9 / mm);
    const height = Math.min(360, Math.max(100, Math.ceil(45 + unit * (longest + 7))));
    board.style.setProperty('--stage-height', height + 'px');
  }
  board.classList.toggle('with-extenders', !!longest);
  const hits = drawLine(canvas, items, selected, target, { threadColor, selectedChild });
  wire.classList.remove('dragging');
  const movable = hits.length > 1 || hits.some(hit => hit.children?.length > 1);
  $('wire-hint').textContent = movable ? 'Arraste para mover' : 'Vista em linha';
  wire.replaceChildren();
  for (const hit of hits) wire.append(hitButton(hit, hits));
  for (const hit of hits) {
    for (const child of hit.children || []) wire.append(hitButton(child, hit.children, hit.index));
  }
  const unit = hits.length ? hits[0].width / modelFor(items[0]).width : 4;
  drawRuler(unit, hits.length ? hits[0].x : 0);
  if (zoomed && hits[selected]) {
    const center = hits[selected].x + hits[selected].width / 2;
    if (center < viewport.scrollLeft || center > viewport.scrollLeft + viewport.clientWidth) {
      viewport.scrollLeft = center - viewport.clientWidth / 2;
    }
  }
  renderNeck(items);
}
function renderNeck(items = state.items) {
  $('neck-front').setAttribute('aria-pressed', String(!backView));
  $('neck-back').setAttribute('aria-pressed', String(backView));
  $('neck-preview').setAttribute('aria-label', backView ? 'Colar visto de costas' : 'Colar visto de frente');
  drawNeck($('neck-preview'), items, state.target, state.neck, state.threadColor, backView);
}
function updateExtender() {
  $('extender-panel').hidden = !state.onExtender;
  if (!state.onExtender) return;
  const ring = state.items[state.selected];
  const count = ring.children.length;
  $('extender-title').textContent = 'Extensor na posição ' + (state.selected + 1) + ' · ≈ ' + fmt.format(extenderHeight(ring)) + ' mm de altura';
  $('extender-help').textContent = count > 1
    ? 'Arraste a argola para mover o conjunto ou as contas para mudar a ordem na vertical.'
    : 'Pendure contas pelo catálogo. Para mover o conjunto, arraste a argola no fio.';
  const track = $('extender-pieces');
  track.replaceChildren();
  [ring, ...ring.children].forEach((item, i) => {
    const button = document.createElement('button');
    const canvas = document.createElement('canvas');
    const model = modelFor(item);
    button.setAttribute('aria-pressed', String(state.selectedChild === i - 1));
    button.title = i ? 'Conta ' + i + ' · ' + model.name : 'Selecionar a argola para mover ou editar o extensor';
    button.setAttribute('aria-label', button.title);
    button.append(canvas, i ? String(i) : 'Argola');
    button.onclick = () => selectPiece(state.selected, i - 1);
    track.append(button);
    renderSwatch(canvas, model, item.color);
  });
  const active = track.children[state.selectedChild + 1];
  if (active.offsetLeft < track.scrollLeft || active.offsetLeft + active.offsetWidth > track.scrollLeft + track.clientWidth) {
    track.scrollLeft = active.offsetLeft - track.clientWidth / 2;
  }
}
function updateEditor() {
  updateExtender();
  const item = selectedPiece();
  const vertical = state.selectedChild >= 0;
  const ring = !!item?.children;
  const position = vertical ? state.selectedChild : state.selected;
  const sequence = vertical ? state.items[state.selected].children : state.items;
  $('edit-title').textContent = ring ? 'Editar extensor' : 'Editar conta';
  $('editor-content').hidden = !item;
  $('editor-empty').hidden = !!item;
  $('selected-no').hidden = !item;
  $('quick-remove').disabled = !item;
  $('quick-edit').disabled = !item;
  $('wire-selection').textContent = item ? byId.get(item.modelId).name + ' · ' + (position + 1) : '';
  const removal = ring ? 'Remover extensor e todas as contas penduradas' : vertical ? 'Remover conta do extensor' : 'Remover conta do fio';
  for (const button of [$('quick-remove'), $('remove')]) {
    button.title = removal;
    button.setAttribute('aria-label', removal);
  }
  if (!item) return;
  const model = modelFor(item);
  $('selected-no').textContent = (vertical ? 'Pendente ' : 'Peça ') + String(position + 1).padStart(2,'0');
  $('selected-name').textContent = model.name;
  $('selected-size').textContent = widthLabel(model) + (vertical ? ' de largura' : ' no fio');
  $('size-label').textContent = ring ? 'Diâmetro da argola (mm)' : vertical ? 'Largura da conta (mm)' : 'Largura no fio (mm)';
  $('color-label').textContent = ring ? 'Cor do extensor' : 'Cor da conta';
  $('swap').hidden = ring;
  $('editor').classList.toggle('vertical', vertical);
  for (const chip of $('palette').querySelectorAll('.metal')) chip.hidden = !ring;
  $('selected-pack').hidden = !ring && !model.pack;
  $('selected-pack').textContent = ring ? 'Só a argola ocupa espaço no fio. A altura inclui a alça e a ponta da haste.' : model.pack || '';
  $('piece-size').hidden = !byId.get(item.modelId).estimated;
  $('piece-width').value = model.width;
  $('color-code').textContent = item.color;
  renderSwatch($('selected-art'), model, item.color);
  for (const chip of $('palette').querySelectorAll('button')) chip.setAttribute('aria-pressed', String(chip.dataset.color === item.color));
  $('free-color').value = item.color;
  $('left').disabled = position === 0;
  $('right').disabled = position === sequence.length - 1;
  $('left').setAttribute('aria-label', vertical ? 'Mover conta para cima' : 'Mover peça para a esquerda');
  $('right').setAttribute('aria-label', vertical ? 'Mover conta para baixo' : 'Mover peça para a direita');
  $('swap').innerHTML = icon(swapping ? 'close' : 'swap') + (swapping ? 'Cancelar' : 'Trocar');
  $('swap').setAttribute('aria-pressed', String(swapping));
}
function setupPalette() {
  const metals = [...threadPresets].map(button => [button.value, button.textContent]);
  for (const [color, name] of [...defaultPalette, ...metals]) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'color-chip';
    if (metals.some(([value]) => value === color)) btn.classList.add('metal');
    btn.dataset.color = color;
    btn.style.setProperty('--chip', color);
    btn.title = btn.classList.contains('metal') ? name + ' do extensor' : name;
    btn.setAttribute('aria-label', 'Cor ' + btn.title);
    btn.onclick = () => {
      if (selectedPiece().color !== color) mutate(() => { selectedPiece().color = color; });
    };
    $('palette').append(btn);
  }
  const picker = document.createElement('label');
  picker.className = 'custom-color';
  picker.title = 'Escolher cor livre';
  picker.innerHTML = icon('pipette') + '<input id="free-color" type="color" aria-label="Escolher cor livre">';
  $('palette').append(picker);
  liveSetting($('free-color'), x => x.toUpperCase(), () => selectedPiece()?.color, value => { selectedPiece().color = value; });
}
function liveSetting(element, parse, current, apply) {
  // Many native pickers and sliders send multiple input events for one gesture.
  function update() {
    const value = parse(element.value);
    if (value === current()) return;
    if (activeEdit !== element) {
      remember();
      activeEdit = element;
    }
    apply(value);
    finishChange();
  }
  element.addEventListener('input', update);
  element.addEventListener('change', () => { update(); activeEdit = null; });
  element.addEventListener('blur', () => { activeEdit = null; });
}
function render() {
  if (!$('list-view').hidden) {
    renderList(state.items, state.target, selectPiece);
    $('list-thread').textContent = state.threadColor;
    $('list-thread').previousElementSibling.style.backgroundColor = state.threadColor;
    return;
  }
  if (!presetMenu.hidden) closePresets();
  $('thread-color').value = state.threadColor;
  for (const preset of threadPresets) {
    preset.setAttribute('aria-pressed', String(preset.value === state.threadColor));
  }
  $('target').value = state.target;
  $('target').style.width = Math.max(2,String(state.target).length) + '.2ch';
  $('target-minus').disabled = state.target <= 15;
  $('target-plus').disabled = state.target >= 150;
  $('neck').value = state.neck;
  $('neck').style.setProperty('--fill', (state.neck-25)/35*100 + '%');
  $('neck-value').textContent = fmt.format(state.neck) + ' cm';
  const count = state.items.reduce((n, item) => n + (item.children?.length || 0) + 1, 0);
  $('piece-count').textContent = state.items.some(item => item.children)
    ? count + (count === 1 ? ' peça' : ' peças') : quantity(count);
  const { mm, estimated } = strandSize(state.items);
  const prefix = estimated ? '≈ ' : '';
  const difference = Math.round((state.target*10-mm) * 1000)/1000;
  $('occupied').innerHTML = prefix + fmt.format(mm/10) + ' <small>cm</small>';
  $('balance').innerHTML = prefix + fmt.format(Math.abs(difference)/10) + ' <small>cm</small>';
  $('balance-label').textContent = difference < 0 ? 'Excedem o alvo' : difference === 0 ? 'Falta no fio' : 'Faltam no fio';
  const percent = Math.min(100, mm/state.target*10);
  $('length-progress').firstElementChild.style.width = percent + '%';
  $('length-progress').setAttribute('aria-valuemin','0');
  $('length-progress').setAttribute('aria-valuemax','100');
  $('length-progress').setAttribute('aria-valuenow', String(Math.round(percent)));
  $('length-progress').setAttribute('aria-valuetext', prefix + fmt.format(mm/10) + ' cm ocupados de ' + state.target + ' cm');
  const fitted = fittedModel();
  let estimate = fitted ? fitted.name + ' · ' + fmt.format(state.target - state.neck) + ' cm de folga para cair na base do pescoço.' : 'Simulação aproximada do caimento.';
  if (difference < 0) estimate = 'As contas excedem o alvo. A prévia usa ' + fmt.format(mm/10) + ' cm.';
  if (Math.max(mm/10, state.target) < state.neck) estimate = 'O fio é curto para fechar neste pescoço.';
  $('estimate').lastElementChild.textContent = estimate;
  $('new-wire').disabled = !state.items.length;
  $('mirror').disabled = !state.items.length;
  $('undo').disabled = !history.length;
  $('catalog').classList.toggle('swapping', swapping);
  updateCatalogHelp();
  drawPreviews();
  updateEditor();
}
function showView() {
  closePresets();
  const list = location.hash === '#lista';
  $('list-view').hidden = !list;
  $('bench-view').hidden = list;
  $('nav-bench').toggleAttribute('aria-current', !list);
  $('nav-list').toggleAttribute('aria-current', list);
  $(list ? 'nav-list' : 'nav-bench').setAttribute('aria-current','page');
  $('page-title').innerHTML = list ? 'Lista <em>de montagem</em>' : 'Minha <em>bancada</em>';
  $('page-subtitle').textContent = list ? 'Confira a ordem das peças e as quantidades para montar seu colar.' : 'Monte seu colar, explore as cores e experimente o caimento.';
  if (!list) drawCatalog();
  render();
}
function reordered(from, to, parent) {
  const items = state.items.slice();
  let sequence = items;
  if (parent >= 0) {
    sequence = items[parent].children.slice();
    items[parent] = { ...items[parent], children: sequence };
  }
  const [bead] = sequence.splice(from, 1);
  sequence.splice(to, 0, bead);
  return items;
}
function move(from, to, parent) {
  const sequence = parent < 0 ? state.items : state.items[parent].children;
  if (from === to || !sequence[from] || !sequence[to]) return;
  mutate(() => {
    state.items = reordered(from, to, parent);
    if (parent >= 0) setSelection(parent, to);
    else setSelection(to);
  });
}
function moveSelected(direction) {
  const vertical = state.selectedChild >= 0;
  const from = vertical ? state.selectedChild : state.selected;
  move(from, from + direction, vertical ? state.selected : -1);
}
function previewDrag(event) {
  if (drag?.pointerId !== event.pointerId) return;
  const { from, hits, start, parent } = drag;
  const vertical = parent >= 0;
  const pointer = vertical ? event.clientY : event.clientX;
  const delta = pointer - start;
  if (drag.to === null && Math.abs(delta) < 4) return;

  wire.classList.add('dragging');
  // Keep the original hit regions stable even as the pieces make room.
  const bounds = wire.getBoundingClientRect();
  const location = pointer - (vertical ? bounds.top : bounds.left);
  const index = hits.findIndex(hit => location < (vertical ? hit.y + hit.height : hit.x + hit.width));
  const to = index < 0 ? hits.length - 1 : index;
  if (drag.to !== to) {
    drag.to = to;
    drag.items = reordered(from, to, parent);
    $('wire-hint').textContent = 'Posição ' + (to + 1) + ' de ' + hits.length;
    renderNeck(drag.items);
  }
  const hit = hits[from];
  const lift = vertical
    ? { selectedChild: to, dragY: hit.y + hit.height / 2 + delta }
    : { dragX: hit.x + hit.width / 2 + delta };
  drawLine($('wire-preview'), drag.items, vertical ? parent : to, state.target, { threadColor: state.threadColor, ...lift });
}
function cancelDrag() {
  if (drag) drawPreviews();
}
const wire = $('wire-pieces');
wire.onpointermove = previewDrag;
wire.onpointerup = event => {
  if (drag?.pointerId !== event.pointerId) return;
  previewDrag(event);
  const { from, to, parent } = drag;
  drag = null;
  if (to === null) return; // A normal click selects the bead.
  if (to === from) return parent < 0 ? selectPiece(from) : selectPiece(parent, from);
  move(from, to, parent);
  focusPiece();
};
wire.onpointercancel = wire.onlostpointercapture = event => {
  if (drag?.pointerId === event.pointerId) cancelDrag();
};
window.addEventListener('blur', cancelDrag);
function changeTarget(value) {
  if (!Number.isFinite(value) || value < 15 || value > 150) {
    $('target').value = state.target;
    notify('Escolha um comprimento entre 15 e 150 cm.');
    return;
  }
  const target = Math.round(value * 10)/10;
  if (target !== state.target) mutate(() => { state.target = target; });
}
insertIcons();
setupCatalog();
setupPalette();
setupPresets();
$('wire-zoom').onclick = () => {
  zoomed = !zoomed;
  drawPreviews();
  if (zoomed) {
    const button = wire.children[state.selected];
    $('wire-scroll').scrollLeft = button.offsetLeft + (button.offsetWidth - $('wire-scroll').clientWidth) / 2;
  }
};
for (const [id, direction] of [['pan-left', -1], ['pan-right', 1]]) {
  $(id).onclick = () => {
    const viewport = $('wire-scroll');
    viewport.scrollLeft += direction * viewport.clientWidth * .75;
  };
}
$('add-extender').onclick = addExtender;
$('finish-extender').onclick = $('catalog-finish').onclick = finishExtender;
$('new-wire').onclick = () => {
  mutate(() => {
    state.items = [];
    setSelection(-1);
  });
  notify('Fio vazio. Desfazer recupera a montagem anterior.');
};
$('undo').onclick = undo;
$('mirror').onclick = () => {
  mutate(() => { state.items = state.items.concat(structuredClone(state.items).reverse()); });
  notify('Cópia espelhada adicionada ao fio.');
};
$('swap').onclick = () => {
  swapping = !swapping;
  if (swapping && family === 'Acessórios') $('filters').firstElementChild.click();
  render();
  if (swapping) {
    $('catalog').scrollIntoView({ block: 'start' });
    $('tiles').scrollTop = 0;
    $('tiles').querySelector('button')?.focus({preventScroll:true});
  }
};
function removePiece(index, child = -1) {
  const item = state.items[index];
  if (!item) return;
  const fromWire = wire.contains(document.activeElement);
  mutate(() => {
    if (child >= 0) {
      item.children.splice(child, 1);
      setSelection(index, Math.min(child, item.children.length - 1));
    } else {
      state.items.splice(index, 1);
      setSelection(Math.min(index, state.items.length - 1), -1, false);
    }
  });
  if (child < 0 && item.children?.length) notify('Extensor removido com as contas. Use Desfazer para recuperar.');
  if (fromWire) focusPiece();
}
$('quick-edit').onclick = showEditor;
$('apply-width').onclick = () => {
  const input = $('piece-width');
  const item = selectedPiece();
  if (!input.reportValidity() || !item || item.width === input.valueAsNumber) return;
  mutate(() => { item.width = input.valueAsNumber; });
};
$('piece-width').onkeydown = event => {
  if (event.key === 'Enter') $('apply-width').click();
};
$('quick-remove').onclick = $('remove').onclick = () => removePiece(state.selected, state.selectedChild);
$('left').onclick = () => moveSelected(-1);
$('right').onclick = () => moveSelected(1);
$('target-plus').onclick = () => changeTarget(Math.min(150,state.target+1));
$('target-minus').onclick = () => changeTarget(Math.max(15,state.target-1));
$('target').onchange = () => changeTarget($('target').valueAsNumber);
$('target').onkeydown = event => { if (event.key === 'Enter') $('target').blur(); };
liveSetting($('neck'), Number, () => state.neck, resizeNeck);
$('neck-front').onclick = () => { backView = false; renderNeck(); };
$('neck-back').onclick = () => { backView = true; renderNeck(); };
liveSetting($('thread-color'), value => value.toUpperCase(), () => state.threadColor, value => { state.threadColor = value; });
for (const preset of threadPresets) {
  preset.style.setProperty('--swatch', preset.value);
  preset.onclick = () => {
    if (preset.value === state.threadColor) return;
    mutate(() => { state.threadColor = preset.value; });
  };
}
$('export-open').onclick = () => openExport(state.items, state.target, state.neck, state.threadColor, backView);
$('expand-neck').onclick = () => openNeck(state.items, state.target, state.neck, state.threadColor, backView);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !presetMenu.hidden) { closePresets(true); return; }
  if (event.key === 'Escape' && drag) { cancelDrag(); return; }
  if (!event.target.closest('input,dialog') && !$('modal').open && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
    event.preventDefault(); undo();
  }
  if (event.key === 'Escape' && swapping) { swapping = false; render(); }
});
window.addEventListener('hashchange', showView);
let resized;
new ResizeObserver(() => {
  cancelAnimationFrame(resized);
  resized = requestAnimationFrame(() => { if (!$('bench-view').hidden) { drawPreviews(); updateEditor(); } });
}).observe($('wire-scroll'));
updateOriginalPreset();
save();
showView();
