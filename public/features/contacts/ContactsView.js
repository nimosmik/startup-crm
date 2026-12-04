import { el } from '../../design-system/dom.js';
import {
  Button,
  Card,
  CategoryBadge,
  EmptyState,
  ListRow,
  SegmentedControl,
} from '../../design-system/components/index.js';

const CATEGORY_OPTIONS = [
  { value: '', label: 'All' },
  { value: 'customer', label: 'Customer' },
  { value: 'investor', label: 'Investor' },
  { value: 'partner', label: 'Partner' },
  { value: 'advisor', label: 'Advisor' },
];

const AVATAR_TONES = {
  customer: 'brand',
  investor: 'purple',
  partner: 'green',
  advisor: 'grey',
};

export function ContactsView({ contacts, category, onCategoryChange, onNewContact, onEditContact, onDeleteContact }) {
  const filterBar = el('div', { style: { marginBottom: '16px' } }, [
    SegmentedControl({
      options: CATEGORY_OPTIONS,
      value: category,
      onChange: onCategoryChange,
    }),
  ]);

  const body = contacts.length
    ? el(
        'div',
        { className: 'ui-list' },
        contacts.map((c) => {
          const metaParts = [c.role, c.company, c.email, c.tags ? `#${c.tags}` : ''].filter(Boolean);
          return ListRow({
            avatarText: c.name,
            avatarTone: AVATAR_TONES[c.category] || 'brand',
            title: c.name,
            badge: CategoryBadge(c.category),
            subtitle: metaParts.join(' · ') || 'No additional details',
            right: [
              Button({
                label: 'Edit',
                variant: 'soft',
                size: 'sm',
                onClick: () => onEditContact(c),
              }),
              Button({
                label: 'Delete',
                variant: 'danger',
                size: 'sm',
                onClick: () => onDeleteContact(c.id),
              }),
            ],
          });
        })
      )
    : EmptyState({
        icon: '👥',
        title: 'No contacts yet',
        description: 'Add your first customer, design partner, or investor to start tracking relationships.',
        actionLabel: '+ Add Contact',
        onAction: onNewContact,
      });

  return Card({ children: [filterBar, body] });
}
