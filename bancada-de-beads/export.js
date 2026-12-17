import { extenderHeight, strandSize } from './beads.js';
import { drawLine, drawNeck } from './previews.js';

const formatNumber = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 });
const cm = value => formatNumber.format(value) + ' cm';
const modal = document.querySelector('#modal');
const content = document.querySelector('#dialog-content');
const modalTitle = document.querySelector('#dialog-title');
const downloadIcon = '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>';

let generation = 0;
let activeUrl;
function releasePreview() {
  generation++;
  if (activeUrl) URL.revokeObjectURL(activeUrl);
  activeUrl = undefined;
}

document.querySelector('#close-modal').addEventListener('click', () => modal.close());
modal.addEventListener('close', () => {
  if (!modal.open) releasePreview();
});
modal.addEventListener('click', event => {
  if (event.target !== modal) return;
  const bounds = modal.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) modal.close();
});

function lineHeight(items, minimum) {
  const longest = items.reduce((max, item) => Math.max(max, extenderHeight(item)), 0);
  return Math.max(minimum, Math.min(1440, Math.ceil(136 + 9 * longest)));
}

const labels = { line: 'Fio de montagem', neck: 'No pescoço · Frente', back: 'No pescoço · Costas' };
const filenames = { line: 'em-linha', neck: 'no-pescoco', back: 'de-costas' };

function picture(items, targetCm, neckCm, view, threadColor) {
  const neckView = view !== 'line';
  const canvas = document.createElement('canvas');
  canvas.width = 1440;
  canvas.height = neckView ? 1090 : lineHeight(items, 322) + 288;
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = '#fffbf6';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#54413e';
  ctx.font = '500 64px "Cormorant Garamond", Georgia, serif';
  ctx.fillText('Bancada de Beads', 52, 91);
  ctx.fillStyle = '#9e546b';
  ctx.textAlign = 'right';
  ctx.font = '26px system-ui, sans-serif';
  ctx.fillText(labels[view], w - 52, 82);
  ctx.textAlign = 'left';

  const stage = document.createElement('canvas');
  stage.width = w - 104;
  stage.height = h - 288;
  if (neckView) drawNeck(stage, items, targetCm, neckCm, threadColor, view === 'back');
  else drawLine(stage, items, -1, targetCm, { exporting: true, threadColor });
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(52, 130, stage.width, stage.height, 18);
  ctx.clip();
  ctx.drawImage(stage, 52, 130);
  ctx.restore();
  ctx.strokeStyle = '#e6d8cb';
  ctx.lineWidth = 2;
  ctx.stroke();

  const { mm, estimated } = strandSize(items);
  const used = (estimated ? '≈ ' : '') + cm(mm / 10);
  const count = items.reduce((n, item) => n + 1 + (item.children?.length || 0), 0);
  const measures = [['Comprimento-alvo', cm(targetCm)], ['Ocupado no fio', used], ['Total de peças', String(count)]];
  if (neckView) measures.push(['Pescoço', cm(neckCm)]);
  const colWidth = (w - 104) / measures.length;
  measures.forEach(([label, value], i) => {
    const x = 54 + i * colWidth;
    ctx.font = '24px system-ui, sans-serif';
    ctx.fillStyle = '#816f66';
    ctx.fillText(label, x, h - 99);
    ctx.font = '500 46px "Cormorant Garamond", Georgia, serif';
    ctx.fillStyle = '#563e39';
    ctx.fillText(value, x, h - 48);
  });
  return canvas;
}

function open(items, targetCm, neckCm, expanded, threadColor, backView) {
  releasePreview();
  modal.dataset.imageMode = expanded ? 'expanded' : 'export';
  modalTitle.textContent = expanded ? 'Prévia ampliada' : 'Exportar imagem';
  modal.setAttribute('aria-labelledby', 'dialog-title');
  content.innerHTML = `<div class="image-views" role="group" aria-label="Vista da imagem">
      <button type="button" data-view="line">Fio em linha</button>
      <button type="button" data-view="neck">Frente</button>
      <button type="button" data-view="back">Costas</button>
    </div>
    <div class="image-preview"></div>
    <div class="image-actions"><span class="image-dimensions"></span><a class="primary image-download" aria-disabled="true">${downloadIcon} Baixar PNG</a></div>
    <p class="image-status" role="status"></p>`;
  const viewButtons = [...content.querySelectorAll('[data-view]')];
  const preview = content.querySelector('.image-preview');
  const link = content.querySelector('.image-download');
  const dimensions = content.querySelector('.image-dimensions');
  const status = content.querySelector('.image-status');
  let current;
  function render(view) {
    const token = ++generation;
    current = view;
    status.textContent = '';
    for (const button of viewButtons) button.setAttribute('aria-pressed', String(button.dataset.view === view));
    const canvas = picture(items, targetCm, neckCm, view, threadColor);
    let display = canvas;
    if (expanded) {
      display = document.createElement('canvas');
      display.width = 1280;
      display.height = view !== 'line' ? 960 : lineHeight(items, 410);
      if (view !== 'line') drawNeck(display, items, targetCm, neckCm, threadColor, view === 'back');
      else drawLine(display, items, -1, targetCm, { exporting: true, threadColor });
    }
    display.setAttribute('role', 'img');
    display.setAttribute('aria-label', labels[view] + ', comprimento-alvo de ' + cm(targetCm));
    preview.replaceChildren(display);
    dimensions.textContent = expanded
      ? 'Alvo ' + cm(targetCm) + (view !== 'line' ? ' · Pescoço ' + cm(neckCm) : '')
      : `PNG · ${formatNumber.format(canvas.width)} × ${formatNumber.format(canvas.height)} px`;
    link.removeAttribute('href');
    link.setAttribute('aria-disabled', 'true');
    link.download = `bancada-de-beads-${filenames[view]}-${targetCm}cm.png`;
    canvas.toBlob(blob => {
      if (token !== generation) return;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
      activeUrl = blob ? URL.createObjectURL(blob) : undefined;
      link.href = activeUrl || canvas.toDataURL('image/png');
      link.removeAttribute('aria-disabled');
    }, 'image/png');
  }
  for (const button of viewButtons) button.addEventListener('click', () => render(button.dataset.view));
  link.addEventListener('click', event => {
    if (!link.hasAttribute('href')) {
      event.preventDefault();
      return;
    }
    status.textContent = 'Download da imagem iniciado.';
  });
  if (!modal.open) modal.showModal();
  render(backView ? 'back' : expanded ? 'neck' : 'line');
  if (document.fonts && !document.fonts.check('500 64px "Cormorant Garamond"')) {
    document.fonts.load('500 64px "Cormorant Garamond"').then(() => {
      if (modal.open && link.isConnected) render(current);
    }).catch(() => {});
  }
}

export function openExport(items, targetCm, neckCm, threadColor, backView) {
  open(items, targetCm, neckCm, false, threadColor, backView);
}

export function openNeck(items, targetCm, neckCm, threadColor, backView) {
  open(items, targetCm, neckCm, true, threadColor, backView);
}
