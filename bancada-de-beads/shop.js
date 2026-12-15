import { icon } from './icons.js';
import { widthLabel } from './beads.js';

export function shopLink(model, url = model.shopUrl) {
  const link = document.createElement('a');
  link.className = 'shop-link';
  link.href = url;
  link.target = '_blank';
  link.rel = 'sponsored nofollow noopener';
  link.title = model.pack || model.name;
  const description = [model.name, model.width && widthLabel(model), model.pack].filter(Boolean).join(' · ');
  link.setAttribute('aria-label', 'Ver na SHEIN · ' + description + ' (link de afiliada, nova aba)');
  link.innerHTML = icon('cart') + '<span>Ver na SHEIN</span>';
  return link;
}
