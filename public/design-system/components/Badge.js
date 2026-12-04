import { cn, el } from '../dom.js';

/**
 * Soft-tinted TDS-style Badge primitive.
 * @param {object} props
 * @param {'blue'|'green'|'red'|'yellow'|'purple'|'grey'} [props.tone='blue']
 */
export function Badge({ label, tone = 'blue', className = '' } = {}) {
  return el('span', { className: cn('tds-badge', `tds-badge--${tone}`, className) }, label);
}

export function CategoryBadge(category) {
  const toneMap = {
    customer: 'blue',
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
