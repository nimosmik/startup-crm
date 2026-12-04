import { el, formatKrw } from '../../design-system/dom.js';
import {
  Button,
  Card,
  EmptyState,
  GradeBadge,
  ListRow,
  SegmentedControl,
} from '../../design-system/components/index.js';

const GRADE_OPTIONS = [
  { value: '', label: '전체' },
  { value: 'vip', label: 'VIP' },
  { value: 'regular', label: '단골' },
  { value: 'new', label: '신규' },
  { value: 'inactive', label: '휴면' },
];

const AVATAR_TONES = {
  vip: 'brand',
  regular: 'green',
  new: 'blue',
  inactive: 'grey',
};

export function CustomersView({
  customers,
  grade,
  onGradeChange,
  onNewCustomer,
  onOpenCustomer,
  onQuickReserve,
}) {
  const filterBar = el('div', { style: { marginBottom: '16px' } }, [
    SegmentedControl({
      options: GRADE_OPTIONS,
      value: grade,
      onChange: onGradeChange,
    }),
  ]);

  const body = customers.length
    ? el(
        'div',
        { className: 'ui-list' },
        customers.map((c) => {
          const metaParts = [
            c.phone || '연락처 미등록',
            `예약 ${c.reservation_count || 0}회`,
            c.total_spent > 0 ? `누적 ${formatKrw(c.total_spent)}` : '',
            c.last_reservation_date ? `최근 ${c.last_reservation_date}` : '',
            c.tags ? `#${c.tags}` : '',
          ].filter(Boolean);

          return ListRow({
            avatarText: c.name,
            avatarTone: AVATAR_TONES[c.grade] || 'brand',
            title: c.name,
            badge: GradeBadge(c.grade),
            subtitle: metaParts.join(' · '),
            onClick: () => onOpenCustomer(c.id),
            right: [
              Button({
                label: '+ 예약 잡기',
                variant: 'soft',
                size: 'sm',
                onClick: (e) => {
                  e.stopPropagation();
                  onQuickReserve(c);
                },
              }),
            ],
          });
        })
      )
    : EmptyState({
        icon: '👥',
        title: '등록된 고객이 없습니다',
        description: '첫 고객을 등록하거나 새 예약을 잡으면 자동으로 고객 카드가 만들어집니다.',
        actionLabel: '+ 새 고객 등록',
        onAction: onNewCustomer,
      });

  return Card({ children: [filterBar, body] });
}
