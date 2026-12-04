import { cn, el } from '../dom.js';

/**
 * Toss-style Button primitive.
 * @param {object} props
 * @param {'primary'|'weak'|'secondary'|'ghost'|'danger'} [props.variant='primary']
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
      className: cn('tds-btn', `tds-btn--${variant}`, `tds-btn--${size}`, className),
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
      className: cn('tds-icon-btn', className),
      onClick,
    },
    label
  );
}
