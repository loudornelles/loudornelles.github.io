import { CATALOG, modelFor, renderSwatch, strandSize, widthLabel } from './beads.js';
import { ACCESSORIES } from './catalogo.js';
import { shopLink } from './shop.js';
import { DEFAULT_THREAD_COLOR, drawLine, drawNeck } from './previews.js';
import { icon, insertIcons } from './icons.js';
import { renderList } from './list.js';
import { openExport, openNeck } from './export.js';

const $ = id => document.getElementById(id);
const threadPresets = document.querySelectorAll('.thread-presets button');
const byId = new Map(CATALOG.map(model => [model.id, model]));
const catalogItems = [...CATALOG, ...ACCESSORIES];
const fmt = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });
const storageKey = 'bancada-de-beads.rascunho.v1';
const quantity = n => n + (n === 1 ? ' conta' : ' contas');
const piece = model => ({ modelId: model.id, color: model.color.toUpperCase() });
const sample = ['pearl','spacer','crystal','pearl','flower','oval','spacer','strawberry','spacer','oval','flower','pearl','crystal','spacer','pearl'];

function savedColor(value, fallback) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value) ? value.toUpperCase() : fallback;
}
function readDraft() {
  try {
    const data = JSON.parse(localStorage.getItem(storageKey));
    if (data && Array.isArray(data.items)) {
      const items = data.items.filter(item => item && byId.has(item.modelId)).map(item => {
        const model = byId.get(item.modelId);
        const restored = { modelId: model.id, color: savedColor(item.color, model.color) };
        if (model.estimated && numberInRange(item.width, 0.1, 100, 0)) restored.width = item.width;
        return restored;
      });
      return {
        items, selected: Math.min(items.length - 1, Math.max(0, Number.isInteger(data.selected) ? data.selected : 0)),
        target: numberInRange(data.target, 15, 150, 38), neck: numberInRange(data.neck, 25, 60, 34),
        threadColor: savedColor(data.threadColor, DEFAULT_THREAD_COLOR)
      };
    }
  } catch { /* A fresh draft also works with browser storage disabled. */ }
  const items = sample.filter(id => byId.has(id)).map(id => piece(byId.get(id)));
  return { items, selected: Math.min(7, items.length - 1), target: 38, neck: 34, threadColor: DEFAULT_THREAD_COLOR };
}
function numberInRange(n, min, max, fallback) {
  return Number.isFinite(n) && n >= min && n <= max ? n : fallback;
}
let state = readDraft();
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
function notify(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  $('toast').classList.add('visible');
  toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 1700);
}
function showEditor() {
  $('editor').scrollIntoView({ block: 'nearest' });
  $('swap').focus({ preventScroll: true });
}
function selectPiece(index) {
  state.selected = index;
  activeEdit = null;
  swapping = false;
  save();
  if (location.hash === '#lista') {
    location.hash = 'bancada';
    requestAnimationFrame(showEditor);
  } else {
    render();
    $('wire-pieces').children[index].focus({ preventScroll: true });
  }
}
function addModel(model) {
  const replace = swapping && state.selected >= 0;
  mutate(() => {
    if (replace) state.items[state.selected] = piece(model);
    else {
      state.items.push(piece(model));
      state.selected = state.items.length - 1;
    }
  });
  notify(model.name + (replace ? ' · peça trocada' : ' · adicionada ao fio'));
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
  if (family === 'Acessórios') {
    $('catalog-help').textContent = 'As ferragens são materiais de montagem e não entram no comprimento do fio.';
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
function drawPreviews() {
  drag = null;
  const { items, selected, target, neck, threadColor } = state;
  const hits = drawLine($('wire-preview'), items, selected, target, { threadColor });
  const layer = $('wire-pieces');
  layer.classList.remove('dragging');
  $('wire-hint').textContent = hits.length > 1 ? 'Arraste para mover' : 'Vista em linha';
  layer.replaceChildren();
  for (const hit of hits) {
    const item = items[hit.index];
    const model = modelFor(item);
    const button = document.createElement('button');
    button.setAttribute('aria-label','Selecionar conta ' + (hit.index + 1) + ', ' + model.name);
    button.setAttribute('aria-pressed', String(selected === hit.index));
    button.title = model.name + ' · ' + widthLabel(model);
    button.style.left = hit.x + 'px';
    button.style.top = Math.min(hit.y - 3, hit.y + hit.height/2 - 20) + 'px';
    button.style.width = hit.width + 'px';
    button.style.height = Math.max(hit.height + 6, 40) + 'px';
    button.onclick = () => selectPiece(hit.index);
    button.onpointerdown = event => {
      if (drag || !event.isPrimary || event.button !== 0 || hits.length < 2) return;
      button.setPointerCapture(event.pointerId);
      drag = { pointerId: event.pointerId, startX: event.clientX, from: hit.index, hits, to: null };
    };
    button.onkeydown = event => {
      if (event.key !== 'Delete' && event.key !== 'Backspace') return;
      event.preventDefault();
      if (!event.repeat) removePiece(hit.index);
    };
    layer.append(button);
  }
  const unit = hits.length ? hits[0].width / modelFor(items[0]).width : 4;
  drawRuler(unit, hits.length ? hits[0].x : 0);
  drawNeck($('neck-preview'), items, target, neck, threadColor);
}
function updateEditor() {
  const item = state.items[state.selected];
  $('editor-content').hidden = !item;
  $('editor-empty').hidden = !!item;
  $('selected-no').hidden = !item;
  $('quick-remove').disabled = !item;
  $('quick-edit').disabled = !item;
  $('wire-selection').textContent = item ? byId.get(item.modelId).name + ' · ' + (state.selected + 1) : '';
  $('quick-remove').title = item ? 'Remover ' + byId.get(item.modelId).name + ' da posição ' + (state.selected + 1) : '';
  if (!item) return;
  const model = modelFor(item);
  $('selected-no').textContent = 'Peça ' + String(state.selected + 1).padStart(2,'0');
  $('selected-name').textContent = model.name;
  $('selected-size').textContent = widthLabel(model) + ' no fio';
  $('selected-pack').hidden = !model.pack;
  $('selected-pack').textContent = model.pack || '';
  $('piece-size').hidden = !byId.get(item.modelId).estimated;
  $('piece-width').value = model.width;
  $('color-code').textContent = item.color;
  renderSwatch($('selected-art'), model, item.color);
  for (const chip of $('palette').querySelectorAll('button')) chip.setAttribute('aria-pressed', String(chip.dataset.color === item.color));
  $('free-color').value = item.color;
  $('left').disabled = state.selected === 0;
  $('right').disabled = state.selected === state.items.length-1;
  $('swap').innerHTML = icon(swapping ? 'close' : 'swap') + (swapping ? 'Cancelar' : 'Trocar');
  $('swap').setAttribute('aria-pressed', String(swapping));
}
function setupPalette() {
  for (const [color, name] of defaultPalette) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'color-chip';
    btn.dataset.color = color;
    btn.style.setProperty('--chip', color);
    btn.setAttribute('aria-label', 'Cor ' + name);
    btn.title = name;
    btn.onclick = () => {
      if (state.items[state.selected].color !== color) mutate(() => { state.items[state.selected].color = color; });
    };
    $('palette').append(btn);
  }
  const picker = document.createElement('label');
  picker.className = 'custom-color';
  picker.title = 'Escolher cor livre';
  picker.innerHTML = icon('pipette') + '<input id="free-color" type="color" aria-label="Escolher cor livre">';
  $('palette').append(picker);
  liveSetting($('free-color'), x => x.toUpperCase(), () => state.items[state.selected]?.color, value => { state.items[state.selected].color = value; });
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
  $('piece-count').textContent = quantity(state.items.length);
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
  let estimate = 'Simulação aproximada do caimento.';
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
function reordered(from, to) {
  const items = state.items.slice();
  const [bead] = items.splice(from, 1);
  items.splice(to, 0, bead);
  return items;
}
function move(from, to) {
  if (!state.items[from] || !state.items[to] || from === to) return;
  mutate(() => {
    state.items = reordered(from, to);
    state.selected = to;
  });
}
function previewDrag(event) {
  if (drag?.pointerId !== event.pointerId) return;
  const { from, hits, startX } = drag;
  const dx = event.clientX - startX;
  if (drag.to === null && Math.abs(dx) < 4) return;

  const layer = $('wire-pieces');
  layer.classList.add('dragging');
  // Use the original hit regions so beads of different widths don't shift the drop targets.
  const x = event.clientX - layer.getBoundingClientRect().left;
  const index = hits.findIndex(hit => x < hit.x + hit.width);
  const to = index < 0 ? hits.length - 1 : index;
  if (drag.to !== to) {
    drag.to = to;
    drag.items = reordered(from, to);
    $('wire-hint').textContent = 'Posição ' + (to + 1) + ' de ' + hits.length;
    drawNeck($('neck-preview'), drag.items, state.target, state.neck, state.threadColor);
  }
  const dragX = hits[from].x + hits[from].width / 2 + dx;
  drawLine($('wire-preview'), drag.items, to, state.target, { threadColor: state.threadColor, dragX });
}
function cancelDrag() {
  if (drag) drawPreviews();
}
const wire = $('wire-pieces');
wire.onpointermove = previewDrag;
wire.onpointerup = event => {
  if (drag?.pointerId !== event.pointerId) return;
  previewDrag(event);
  const { from, to } = drag;
  drag = null;
  if (to === null) return; // A normal click selects the bead.
  if (to === from) return selectPiece(from);
  move(from, to);
  wire.children[to].focus({ preventScroll: true });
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
$('new-wire').onclick = () => {
  mutate(() => {
    state.items = [];
    state.selected = -1;
  });
  notify('Fio vazio. Desfazer recupera a montagem anterior.');
};
$('undo').onclick = undo;
$('mirror').onclick = () => {
  mutate(() => { state.items = state.items.concat([...state.items].reverse().map(item => ({...item}))); });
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
function removePiece(index) {
  if (!state.items[index]) return;
  const fromWire = $('wire-pieces').contains(document.activeElement);
  mutate(() => {
    state.items.splice(index, 1);
    state.selected = Math.min(index, state.items.length - 1);
  });
  if (fromWire) {
    const next = $('wire-pieces').children[state.selected] || $('undo');
    next.focus({ preventScroll: true });
  }
}
$('quick-edit').onclick = showEditor;
$('apply-width').onclick = () => {
  const input = $('piece-width');
  const item = state.items[state.selected];
  if (!input.reportValidity() || !item || item.width === input.valueAsNumber) return;
  mutate(() => { item.width = input.valueAsNumber; });
};
$('piece-width').onkeydown = event => {
  if (event.key === 'Enter') $('apply-width').click();
};
$('quick-remove').onclick = $('remove').onclick = () => removePiece(state.selected);
$('left').onclick = () => move(state.selected, state.selected - 1);
$('right').onclick = () => move(state.selected, state.selected + 1);
$('target-plus').onclick = () => changeTarget(Math.min(150,state.target+1));
$('target-minus').onclick = () => changeTarget(Math.max(15,state.target-1));
$('target').onchange = () => changeTarget($('target').valueAsNumber);
$('target').onkeydown = event => { if (event.key === 'Enter') $('target').blur(); };
liveSetting($('neck'), Number, () => state.neck, value => { state.neck = value; });
liveSetting($('thread-color'), value => value.toUpperCase(), () => state.threadColor, value => { state.threadColor = value; });
for (const preset of threadPresets) {
  preset.style.setProperty('--swatch', preset.value);
  preset.onclick = () => {
    if (preset.value === state.threadColor) return;
    mutate(() => { state.threadColor = preset.value; });
  };
}
$('export-open').onclick = () => openExport(state.items, state.target, state.neck, state.threadColor);
$('expand-neck').onclick = () => openNeck(state.items, state.target, state.neck, state.threadColor);
document.addEventListener('keydown', event => {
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
}).observe($('wire-preview'));
save();
showView();
