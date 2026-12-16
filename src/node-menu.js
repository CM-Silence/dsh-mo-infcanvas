import { inputFor, MEDIA, modelForLink, sourceIssue, TYPES } from '../lib/graph.js';
import { firstPort, roles, specFor, toolInput } from '../lib/tools.js';

// Keep the same catalogue for browsing, searching and dropping a wire.
const groups = [
  ['nodes', 'ai'], ['sources', 'image'], ['processors', 'text'],
  ['dataTools', 'branch'], ['localMedia', 'resize']
];
const entries = [
  ...MEDIA.map(kind => ({key:kind+'Node', group:'nodes', kind, role:'generate', icon:kind})),
  ...TYPES.map(kind => ({key:kind+'Source', group:'sources', kind, role:'source', icon:kind})),
  ...['join','format',...roles].map(role => {
    const spec = specFor({role});
    return {key:role, group:spec?.group || 'processors', kind:spec?.kind || 'text', role, icon:role};
  })
];

function accepts(editor, pin) {
  if (!pin) return () => true;
  const node = editor.getNode(pin.id);
  if (!node) return () => false;
  if (pin.side === 'in') {
    const input = inputFor(node, pin.kind, editor.catalog, pin.port, editor.graph);
    if (!input || editor.edgesFor(pin).length >= input.max) return () => false;
    return ({kind, role}) => kind === pin.kind && (kind === 'text' || role === 'source' || input.local);
  }
  return ({kind, role}) => {
    const spec = specFor({role});
    if (spec) return !sourceIssue(node, toolInput(spec, pin.kind, firstPort(spec, pin.kind)));
    if (role === 'join' || role === 'format') return pin.kind === 'text';
    return role === 'generate' && !!modelForLink(editor.catalog, kind, node);
  };
}

export function nodeGroups(editor, pin) {
  const allowed = entries.filter(accepts(editor, pin));
  return groups.map(([key,icon]) => ({key, icon, rows:allowed.filter(row => row.group === key)}))
    .filter(group => group.rows.length);
}

export function searchRows(rows, query, t) {
  const terms = query.toLowerCase().trim().split(/\s+/);
  return rows.filter(row => {
    const media = specFor(row)?.media;
    const content = [t(row.key), row.key, row.role, row.kind, row.group && t(row.group),
      media, media && t(media), row.alias].join(' ').toLowerCase();
    return terms.every(term => content.includes(term));
  });
}

// Coordinates are relative to the board. The page can be scrolled horizontally
// inside a narrow DSH panel, so only the visible portion may receive a popup.
export function placeMenu({x,y}, {left,top,width,height}, preferredHeight) {
  const gap = 6;
  const w = Math.min(240, Math.max(1, width - 2 * gap));
  const maxHeight = Math.max(1, height - 2 * gap);
  const minX = left + gap, maxX = left + width - gap - w;
  const minY = top + gap, maxY = top + maxHeight + gap - preferredHeight;
  const anchor = Math.max(minX, Math.min(x, maxX));
  const compact = width < 2 * w + gap * 2 + 8;
  // Choose the side that moves the anchor least. The main panel stays put
  // across filtering and submenu changes, including at the bottom right.
  const right = Math.min(anchor, maxX - w);
  const reverse = Math.max(anchor, minX + w);
  const flip = !compact && anchor - right > reverse - anchor;
  const panelTop = Math.max(minY,Math.min(y,maxY));
  return {left:compact ? anchor : flip ? reverse : right, top:panelTop,
    width:w, maxHeight, compact, flip, panelHeight:Math.min(410,top+height-gap-panelTop)};
}
