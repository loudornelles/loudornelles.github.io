import { modelFor, renderSwatch, strandSize, widthLabel } from './beads.js';
import { shopLink } from './shop.js';

const measure = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 3 });

function makeElement(tag, className, value) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (value !== undefined) el.textContent = value;
  return el;
}

export function renderList(items, targetCm, onSelect) {
  const sequence = document.getElementById('sequence');
  const materials = document.getElementById('materials');
  const chips = document.createDocumentFragment();
  const rows = document.createDocumentFragment();
  const swatches = [];
  const groups = new Map();
  const { mm, estimated } = strandSize(items);
  document.getElementById('list-shop-note').hidden = !items.some(item => modelFor(item)?.shopUrl);
  let count = 0;

  function thumbnail(className, model, color) {
    const canvas = makeElement('canvas', className);
    canvas.setAttribute('aria-hidden', 'true');
    swatches.push({ canvas, model, color });
    return canvas;
  }

  items.forEach((item, index) => {
    const model = modelFor(item);
    if (!model) return;
    count += 1;
    const color = (item.color || model.color).toUpperCase();
    const key = [model.id, model.width, color].join('|');
    const group = groups.get(key);
    if (group) {
      group.quantity += 1;
      if (model.estimated) group.model = model;
    }
    else groups.set(key, { model, color, quantity: 1 });

    const chip = makeElement('button', 'sequence-chip');
    const detail = model.name + ', ' + widthLabel(model) + ', cor ' + color;
    chip.type = 'button';
    chip.title = detail;
    chip.setAttribute('aria-label', 'Editar conta ' + count + ', ' + detail);
    chip.append(makeElement('span', 'sequence-number', count), thumbnail('sequence-bead', model, color));
    chip.addEventListener('click', () => onSelect(index));
    const li = document.createElement('li');
    li.append(chip);
    chips.append(li);
  });

  for (const { model, color, quantity } of groups.values()) {
    const row = document.createElement('tr');
    const modelCell = document.createElement('td');
    const modelLabel = makeElement('span', 'material-model');
    modelLabel.append(thumbnail('material-bead', model, color), model.name);
    modelCell.append(modelLabel);
    if (model.shopUrl) modelCell.append(shopLink(model, model.listUrl || model.shopUrl));

    const colorCell = document.createElement('td');
    const colorLabel = makeElement('span', 'material-color');
    const dot = makeElement('i', 'color-dot');
    dot.style.backgroundColor = color;
    dot.setAttribute('aria-hidden', 'true');
    colorLabel.append(dot, color);
    colorCell.append(colorLabel);

    row.append(modelCell, makeElement('td', '', widthLabel(model)),
      colorCell, makeElement('td', '', quantity));
    rows.append(row);
  }

  if (count === 0) {
    chips.append(makeElement('li', 'list-empty', 'O fio está vazio.'));
    const row = document.createElement('tr');
    const empty = makeElement('td', 'list-empty', 'Adicione uma conta ao fio para começar a lista.');
    empty.colSpan = 4;
    row.append(empty);
    rows.append(row);
  }
  sequence.replaceChildren(chips);
  materials.replaceChildren(rows);
  document.getElementById('list-count').textContent = count + (count === 1 ? ' conta' : ' contas');
  const total = measure.format(mm / 10) + ' cm em contas de um fio de ' + measure.format(targetCm) + ' cm.';
  document.getElementById('list-total').textContent = estimated ? '≈ ' + total + ' Há medidas estimadas.' : total;
  for (const { canvas, model, color } of swatches) renderSwatch(canvas, model, color);
}
