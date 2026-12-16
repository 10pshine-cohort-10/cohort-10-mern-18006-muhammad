const ALLOWED_TAGS = new Set([
  'P',
  'BR',
  'STRONG',
  'B',
  'EM',
  'I',
  'U',
  'S',
  'STRIKE',
  'H1',
  'H2',
  'H3',
  'UL',
  'OL',
  'LI',
  'BLOCKQUOTE',
  'CODE',
  'PRE',
  'HR',
  'A',
  'DIV',
  'SPAN',
  'IMG',
]);

const SAFE_URL_RE = /^(https?:|mailto:|\/|#)/i;
const SAFE_IMAGE_URL_RE = /^(https?:\/\/|\/uploads\/)/i;

export function sanitizeHtml(dirtyHtml) {
  if (!dirtyHtml || typeof dirtyHtml !== 'string') return '';

  if (typeof DOMParser === 'undefined') {
    return dirtyHtml
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '');
  }

  const doc = new DOMParser().parseFromString(dirtyHtml, 'text/html');

  function cleanNode(node) {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === 1) {
        if (!ALLOWED_TAGS.has(child.tagName)) {
          if (
            child.tagName === 'SCRIPT' ||
            child.tagName === 'STYLE' ||
            child.tagName === 'IFRAME'
          ) {
            child.remove();
            continue;
          }
          cleanNode(child);
          const frag = doc.createDocumentFragment();
          while (child.firstChild) {
            frag.appendChild(child.firstChild);
          }
          child.replaceWith(frag);
          continue;
        }

        const safeHref =
          child.tagName === 'A' ? child.getAttribute('href') || '' : '';
        const safeImageSrc =
          child.tagName === 'IMG' ? child.getAttribute('src') || '' : '';
        const imageAlt =
          child.tagName === 'IMG' ? child.getAttribute('alt') || '' : '';

        for (const attr of Array.from(child.attributes)) {
          child.removeAttribute(attr.name);
        }

        if (child.tagName === 'IMG') {
          if (!SAFE_IMAGE_URL_RE.test(safeImageSrc.trim())) {
            child.remove();
            continue;
          }
          child.setAttribute('src', safeImageSrc.trim());
          child.setAttribute('alt', imageAlt);
          child.setAttribute('loading', 'lazy');
        }

        if (child.tagName === 'A' && SAFE_URL_RE.test(safeHref.trim())) {
          child.setAttribute('href', safeHref.trim());
          child.setAttribute('target', '_blank');
          child.setAttribute('rel', 'noopener noreferrer');
        }

        cleanNode(child);
      } else if (child.nodeType !== 3) {
        child.remove();
      }
    }
  }

  cleanNode(doc.body);
  return doc.body.innerHTML;
}

export function htmlToPlainText(html) {
  if (!html || typeof html !== 'string') return '';
  if (typeof DOMParser === 'undefined') {
    return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return (doc.body.textContent || '').replace(/\s+/g, ' ').trim();
}
