import { cn, el } from '../dom.js';

export function Card({ title = '', subtitle = '', interactive = false, className = '', onClick, children = [] } = {}) {
  const header =
    title || subtitle
      ? el('div', { style: { marginBottom: '12px' } }, [
          title ? el('h3', { style: { margin: 0, fontSize: '16px', fontWeight: 700, letterSpacing: '-0.02em' } }, title) : null,
          subtitle ? el('p', { style: { margin: '4px 0 0', fontSize: '13px', color: 'var(--text-tertiary)' } }, subtitle) : null,
        ])
      : null;

  return el(
    'div',
    {
      className: cn('tds-card', interactive && 'tds-card--interactive', className),
      onClick,
    },
    [header, ...(Array.isArray(children) ? children : [children])]
  );
}

export function StatCard({ label, value, sub = '', tone = 'default' } = {}) {
  return el('div', { className: 'tds-stat-card' }, [
    el('div', { className: 'tds-stat-card__label' }, label),
    el(
      'div',
      {
        className: cn('tds-stat-card__value', tone === 'danger' && 'tds-stat-card__value--danger'),
      },
      value
    ),
    sub ? el('div', { className: 'tds-stat-card__sub' }, sub) : null,
  ]);
}
