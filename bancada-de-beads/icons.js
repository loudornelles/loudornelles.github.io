const paths = {
  extender: '<path d="M2 5h4m6 0h4M9 8v3m0 5v2M19 9v6m-3-3h6"/><circle cx="9" cy="5" r="3"/><circle cx="9" cy="13.5" r="2.5"/><circle cx="9" cy="20" r="2"/>',
  cart: '<path d="M2.5 4h2.8l2.5 11h10.9l2.6-8H6.1M8 15l-1.2 2h12"/><circle cx="9" cy="20" r="1.2"/><circle cx="18" cy="20" r="1.2"/>',
  instagram: '<rect x="2.5" y="2.5" width="19" height="19" rx="5.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="17.7" cy="6.4" r="1.2" fill="currentColor" stroke="none"/>',
  tiktok: '<path d="M13 3h3a5.4 5.4 0 0 0 5 5v3a8.5 8.5 0 0 1-5-1.8v6a6.3 6.3 0 1 1-6.3-6.3h.5V12a3.3 3.3 0 1 0 2.8 3.2Z" fill="currentColor" stroke="none"/>',
  new: '<path d="M13 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9zM13 3v6h6M9 15h6m-3-3v6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  list: '<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M9 2v4m6-4v4m-5 4h6m-6 4h6m-6 3h4M7 10h.1M7 14h.1"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  string: '<path d="M2 7q1 7 4 7m14-1q2-2 2-6"/><circle cx="6.5" cy="13" r="2.6"/><circle cx="12" cy="16" r="3.1"/><circle cx="17.7" cy="13.2" r="2.6"/>',
  beads: '<circle cx="7" cy="9" r="4"/><circle cx="16.5" cy="6.5" r="3.4"/><circle cx="14" cy="16.5" r="4.7"/><path d="M6.1 7.9h.2m9.5-2.3h.2m-3.3 9.6h.3"/>',
  neck: '<path d="M8 3v3c0 2-1.1 4-3 5.1L3 12.3v6.2C5.6 20.2 9 21 12 21s6.4-.8 9-2.5v-6.2l-2-1.2C17.1 10 16 8 16 6V3M7.1 9.6c.8 3 2.7 5.4 4.9 6.8 2.2-1.4 4.1-3.8 4.9-6.8"/><circle cx="12" cy="17" r="1.2"/>',
  sliders: '<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  undo: '<path d="M9 5 4 10l5 4M4 10h10a6 6 0 0 1 0 12" transform="translate(0 -2)"/>',
  mirror: '<path d="M12 2v3m0 3v3m0 3v3m0 3v2M8.5 6.5l-6 11h6zM15.5 6.5l6 11h-6z"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',
  expand:'<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9h.01"/>',
  swap:'<path d="M4 8h15l-4-4m5 12H5l4 4"/>',
  left:'<path d="M20 12H4m6-6-6 6 6 6"/>',right:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
  trash:'<path d="M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  pipette:'<path d="m14 7 3-3a2.2 2.2 0 0 1 3 3l-3 3m-5-5 7 7m-5-4L5 17l-1 4 4-1 9-9"/>'
};
export const icon = name => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">' + paths[name] + '</svg>';
export function insertIcons() {
  document.querySelectorAll('[data-icon]').forEach(node => { node.outerHTML = icon(node.dataset.icon); });
}
