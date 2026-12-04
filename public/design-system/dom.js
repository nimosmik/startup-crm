/**
 * Minimal zero-dependency DOM & formatting utilities for Seed UI components.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}

export function formatKrw(amount) {
  const num = Number(amount || 0);
  return `${num.toLocaleString('ko-KR')}원`;
}

export function initials(name) {
  const clean = String(name || '?').trim();
  if (!clean) return '?';
  // Korean names look cleanest with the first character or last 2 characters
  if (/[가-힣]/.test(clean)) {
    return clean.length >= 3 ? clean.slice(-2) : clean;
  }
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
}

export function getTodayStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDateKr(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(y, m - 1, d);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  const today = getTodayStr();
  const suffix = dateStr === today ? ' · 오늘' : '';
  return `${m}월 ${d}일 (${days[dt.getDay()]})${suffix}`;
}

/**
 * Create a DOM element declaratively:
 * el('button', { className: 'ui-btn', onClick: fn }, ['저장'])
 */
export function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  for (const [key, val] of Object.entries(props || {})) {
    if (val === undefined || val === null || val === false) continue;
    if (key === 'className') {
      node.className = val;
    } else if (key === 'dataset' && typeof val === 'object') {
      Object.assign(node.dataset, val);
    } else if (key === 'style' && typeof val === 'object') {
      Object.assign(node.style, val);
    } else if (key.startsWith('on') && typeof val === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), val);
    } else if (key in node && key !== 'list') {
      node[key] = val;
    } else {
      node.setAttribute(key, String(val));
    }
  }
  const items = Array.isArray(children) ? children : [children];
  for (const child of items) {
    if (child === null || child === undefined || child === false) continue;
    if (typeof child === 'string' || typeof child === 'number') {
      node.appendChild(document.createTextNode(String(child)));
    } else if (child instanceof Node) {
      node.appendChild(child);
    }
  }
  return node;
}

export function mount(container, ...nodes) {
  container.replaceChildren(...nodes.filter(Boolean));
}
