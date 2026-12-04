import { cn, el } from '../dom.js';

/**
 * Seed UI Button primitive.
 * @param {object} props
 * @param {'primary'|'soft'|'secondary'|'ghost'|'danger'} [props.variant='primary']
 * @param {'sm'|'md'|'lg'} [props.size='md']
 */
export function Button({
  label,
  variant = 'primary',
  size = 'md',
  type = 'button',
  disabled = false,
  className = '',
  onClick,
  dataset,
} = {}) {
  return el(
    'button',
    {
      type,
      disabled,
      className: cn('ui-btn', `ui-btn--${variant}`, `ui-btn--${size}`, className),
      onClick,
      dataset,
    },
    label
  );
}

export function IconButton({ label = '✕', ariaLabel = 'Action', onClick, className = '' } = {}) {
  return el(
    'button',
    {
      type: 'button',
      'aria-label': ariaLabel,
      className: cn('ui-icon-btn', className),
      onClick,
    },
    label
  );
}
