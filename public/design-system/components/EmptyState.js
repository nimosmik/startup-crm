import { el } from '../dom.js';
import { Button } from './Button.js';

export function EmptyState({ icon = '🌱', title, description = '', actionLabel = '', onAction } = {}) {
  return el('div', { className: 'ui-empty' }, [
    el('div', { className: 'ui-empty__icon' }, icon),
    el('h3', { className: 'ui-empty__title' }, title),
    description ? el('p', { className: 'ui-empty__desc' }, description) : null,
    actionLabel && onAction
      ? Button({ label: actionLabel, variant: 'soft', size: 'md', onClick: onAction })
      : null,
  ]);
}
