import { cn, el } from '../dom.js';

/**
 * Seed UI Badge primitive.
 * @param {object} props
 * @param {'brand'|'blue'|'green'|'red'|'yellow'|'purple'|'grey'} [props.tone='brand']
 */
export function Badge({ label, tone = 'brand', className = '' } = {}) {
  return el('span', { className: cn('ui-badge', `ui-badge--${tone}`, className) }, label);
}

export function CategoryBadge(category) {
  const toneMap = {
    customer: 'brand',
    investor: 'purple',
    partner: 'green',
    advisor: 'yellow',
  };
  const label = category ? category.charAt(0).toUpperCase() + category.slice(1) : 'General';
  return Badge({ label, tone: toneMap[category] || 'grey' });
}

export function DueBadge(dateStr, { closed = false } = {}) {
  if (!dateStr) return null;
  const today = new Date().toISOString().slice(0, 10);
  let tone = 'grey';
  let prefix = 'Due';
  if (!closed) {
    if (dateStr < today) {
      tone = 'red';
      prefix = 'Overdue';
    } else if (dateStr === today) {
      tone = 'yellow';
      prefix = 'Today';
    }
  }
  return Badge({ label: `${prefix} · ${dateStr}`, tone });
}
