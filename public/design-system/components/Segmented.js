import { cn, el } from '../dom.js';

/**
 * Pill-shaped SegmentedControl for crisp filter / view switching.
 */
export function SegmentedControl({ options = [], value = '', onChange, className = '' } = {}) {
  return el(
    'div',
    { className: cn('tds-segmented', className), role: 'tablist' },
    options.map((opt) =>
      el(
        'button',
        {
          type: 'button',
          role: 'tab',
          'aria-selected': String(opt.value === value),
          className: cn('tds-segmented__item', opt.value === value && 'is-active'),
          onClick: () => onChange && onChange(opt.value),
        },
        opt.label
      )
    )
  );
}
