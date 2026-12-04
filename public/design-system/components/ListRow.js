import { cn, el, initials } from '../dom.js';

/**
 * Toss Signature 3-slot ListRow component:
 * [Left Avatar/Icon] [Title + Badge / Subtitle] [Right Actions/Meta]
 */
export function ListRow({
  avatarText = '',
  avatarTone = 'blue',
  title,
  badge = null,
  subtitle = '',
  right = [],
  bordered = true,
  done = false,
  onClick,
  className = '',
} = {}) {
  const avatarNode = avatarText
    ? el(
        'div',
        { className: cn('tds-avatar', avatarTone !== 'blue' && `tds-avatar--${avatarTone}`) },
        avatarText.length <= 2 ? avatarText : initials(avatarText)
      )
    : null;

  const left = el('div', { className: 'tds-list-row__left' }, [
    avatarNode,
    el('div', { className: 'tds-list-row__body' }, [
      el('div', { className: 'tds-list-row__title' }, [
        el('span', {}, title),
        badge,
      ]),
      subtitle ? el('div', { className: 'tds-list-row__subtitle' }, subtitle) : null,
    ]),
  ]);

  const rightItems = Array.isArray(right) ? right : [right];
  const rightNode = rightItems.filter(Boolean).length
    ? el('div', { className: 'tds-list-row__right' }, rightItems)
    : null;

  return el(
    'div',
    {
      className: cn(
        'tds-list-row',
        bordered && 'tds-list-row--bordered',
        onClick && 'tds-list-row--clickable',
        done && 'tds-list-row--done',
        className
      ),
      onClick,
    },
    [left, rightNode]
  );
}
