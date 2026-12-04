import { cn, el, initials } from '../dom.js';

/**
 * Seed UI 3-slot ListRow component:
 * [Left Avatar/Icon] [Title + Badge / Subtitle] [Right Actions/Meta]
 */
export function ListRow({
  avatarText = '',
  avatarTone = 'brand',
  title,
  badge = null,
  subtitle = '',
  right = [],
  bordered = true,
  done = false,
  onClick,
  className = '',
} = {}) {
  const isTime = /^\d{2}:\d{2}$/.test(avatarText);
  const avatarNode = avatarText
    ? el(
        'div',
        {
          className: cn('ui-avatar', avatarTone !== 'brand' && `ui-avatar--${avatarTone}`),
          style: isTime ? { width: '54px', fontSize: '12.5px', fontVariantNumeric: 'tabular-nums' } : undefined,
        },
        isTime || avatarText.length <= 2 ? avatarText : initials(avatarText)
      )
    : null;

  const left = el('div', { className: 'ui-list-row__left' }, [
    avatarNode,
    el('div', { className: 'ui-list-row__body' }, [
      el('div', { className: 'ui-list-row__title' }, [
        el('span', {}, title),
        badge,
      ]),
      subtitle ? el('div', { className: 'ui-list-row__subtitle' }, subtitle) : null,
    ]),
  ]);

  const rightItems = Array.isArray(right) ? right : [right];
  const rightNode = rightItems.filter(Boolean).length
    ? el('div', { className: 'ui-list-row__right' }, rightItems)
    : null;

  return el(
    'div',
    {
      className: cn(
        'ui-list-row',
        bordered && 'ui-list-row--bordered',
        onClick && 'ui-list-row--clickable',
        done && 'ui-list-row--done',
        className
      ),
      onClick,
    },
    [left, rightNode]
  );
}
