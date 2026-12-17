import { extenderHeight, modelFor, renderSwatch, strandSize, widthLabel } from './beads.js';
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
  let count = 0;
  let extenders = 0;

  function thumbnail(className, model, color) {
    const canvas = makeElement('canvas', className);
    canvas.setAttribute('aria-hidden', 'true');
    swatches.push({ canvas, model, color });
    return canvas;
  }

  function appendPiece(parent, item, position, label, select) {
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
    chip.setAttribute('aria-label', 'Editar ' + label + ', ' + detail);
    chip.append(makeElement('span', 'sequence-number', position), thumbnail('sequence-bead', model, color));
    chip.addEventListener('click', select);
    const li = document.createElement('li');
    li.append(chip);
    parent.append(li);
    return li;
  }

  items.forEach((item, index) => {
    const position = index + 1;
    const isExtender = item.modelId === 'extender';
    const label = (isExtender ? 'extensor na posição ' : 'conta ') + position;
    const column = appendPiece(chips, item, position, label, () => onSelect(index));
    if (!isExtender || !column) return;

    extenders++;
    column.className = 'extender-column';
    column.style.setProperty('--metal', item.color);
    if (!item.children.length) {
      column.append(makeElement('span', 'extender-caption', 'Vazio'));
      return;
    }
    const stack = makeElement('ol', 'extender-stack');
    stack.setAttribute('aria-label', 'Contas do ' + label + ', de cima para baixo');
    item.children.forEach((child, i) => {
      appendPiece(stack, child, position + '.' + (i + 1), 'conta ' + (i + 1) + ' do ' + label, () => onSelect(index, i));
    });
    const height = Math.round(extenderHeight(item) * 10) / 10;
    const caption = makeElement('span', 'extender-caption', '≈ ' + measure.format(height) + ' mm');
    caption.title = 'Altura aproximada a partir do fio';
    column.append(stack, caption);
  });

  let hasShopLinks = false;
  let hasEstimates = false;
  for (const { model, color, quantity } of groups.values()) {
    if (model.estimated) hasEstimates = true;
    const row = document.createElement('tr');
    const modelCell = document.createElement('td');
    const modelLabel = makeElement('span', 'material-model');
    modelLabel.append(thumbnail('material-bead', model, color), model.name);
    modelCell.append(modelLabel);
    if (model.shopUrl) {
      hasShopLinks = true;
      modelCell.append(shopLink(model, model.listUrl || model.shopUrl));
    }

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
  sequence.classList.toggle('has-extenders', !!extenders);
  materials.replaceChildren(rows);
  document.getElementById('list-shop-note').hidden = !hasShopLinks;
  document.getElementById('sequence-help').textContent = extenders
    ? 'Siga o fio da esquerda para a direita. Monte cada extensor de cima para baixo. A altura indicada vai do fio até a ponta. Selecione uma peça para editá-la.'
    : 'Siga a sequência da esquerda para a direita. Selecione uma peça para editá-la.';
  document.getElementById('material-width').textContent = extenders ? 'Largura' : 'Largura no fio';
  const beads = count - extenders;
  const beadCount = beads + (beads === 1 ? ' conta' : ' contas');
  document.getElementById('list-count').textContent = extenders
    ? beadCount + ' · ' + extenders + (extenders === 1 ? ' extensor' : ' extensores')
    : beadCount;
  const total = measure.format(mm / 10) + (extenders ? ' cm ocupados no fio de ' : ' cm em contas de um fio de ') + measure.format(targetCm) + ' cm.';
  document.getElementById('list-total').textContent = (estimated ? '≈ ' : '') + total
    + (extenders ? ' A medida inclui as argolas e exclui as contas penduradas.' : '')
    + (hasEstimates ? ' Há medidas estimadas.' : '');
  for (const { canvas, model, color } of swatches) renderSwatch(canvas, model, color);
}
