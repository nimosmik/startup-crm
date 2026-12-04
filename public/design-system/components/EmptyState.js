import { el } from '../dom.js';
import { Button } from './Button.js';

export function EmptyState({ icon = '📭', title, description = '', actionLabel = '', onAction } = {}) {
  return el('div', { className: 'tds-empty' }, [
    el('div', { className: 'tds-empty__icon' }, icon),
    el('h3', { className: 'tds-empty__title' }, title),
    description ? el('p', { className: 'tds-empty__desc' }, description) : null,
    actionLabel && onAction
      ? Button({ label: actionLabel, variant: 'weak', size: 'md', onClick: onAction })
      : null,
  ]);
}
