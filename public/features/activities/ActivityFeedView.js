import { el } from '../../design-system/dom.js';
import { Badge, Button, Card, EmptyState, ListRow } from '../../design-system/components/index.js';

const TYPE_ICONS = {
  call: '📞',
  email: '✉️',
  meeting: '🤝',
  note: '📝',
};

const TYPE_TONES = {
  call: 'green',
  email: 'blue',
  meeting: 'purple',
  note: 'grey',
};

export function ActivityFeedView({ activities, onToggle, onDelete }) {
  if (!activities.length) {
    return Card({
      children: [
        EmptyState({
          icon: '🕒',
          title: 'No activities logged yet',
          description: 'Open any deal card to log calls, emails, meetings, and follow-up reminders.',
        }),
      ],
    });
  }

  const list = el(
    'div',
    { className: 'tds-list' },
    activities.map((a) => {
      const subParts = [a.deal_title, a.contact_name, a.due_date ? `Due ${a.due_date}` : '', a.details].filter(Boolean);
      return ListRow({
        avatarText: TYPE_ICONS[a.type] || '📝',
        avatarTone: TYPE_TONES[a.type] || 'grey',
        title: a.summary,
        badge: Badge({ label: a.type, tone: TYPE_TONES[a.type] || 'grey' }),
        subtitle: subParts.join(' · '),
        done: Boolean(a.completed),
        right: [
          Button({
            label: a.completed ? 'Undo' : 'Done',
            variant: a.completed ? 'ghost' : 'weak',
            size: 'sm',
            onClick: () => onToggle(a.id),
          }),
          Button({
            label: '✕',
            variant: 'danger',
            size: 'sm',
            onClick: () => onDelete(a.id),
          }),
        ],
      });
    })
  );

  return Card({ children: [list] });
}
