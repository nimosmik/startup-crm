import { el, formatDateKr, formatKrw } from '../../design-system/dom.js';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ListRow,
  SegmentedControl,
  StatusBadge,
} from '../../design-system/components/index.js';

const RANGE_OPTIONS = [
  { value: 'today', label: '오늘' },
  { value: 'week', label: '이번 주' },
  { value: 'upcoming', label: '예정 전체' },
  { value: '', label: '전체 내역' },
];

const STATUS_OPTIONS = [
  { value: '', label: '전체 상태' },
  { value: 'pending', label: '예약 대기' },
  { value: 'confirmed', label: '예약 확정' },
  { value: 'completed', label: '방문 완료' },
  { value: 'cancelled', label: '취소' },
  { value: 'noshow', label: '노쇼' },
];

export function ReservationsView({
  reservations,
  range,
  status,
  dateFilter,
  onRangeChange,
  onStatusChange,
  onDateChange,
  onNewReservation,
  onOpenReservation,
  onQuickStatus,
}) {
  const controls = el(
    'div',
    {
      style: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '10px',
        marginBottom: '18px',
      },
    },
    [
      SegmentedControl({
        options: RANGE_OPTIONS,
        value: dateFilter ? '__custom' : range,
        onChange: (val) => {
          onDateChange('');
          onRangeChange(val);
        },
      }),
      el('div', { style: { display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' } }, [
        el(
          'select',
          {
            className: 'ui-select',
            style: { width: '132px', padding: '7px 10px', fontSize: '13px' },
            value: status,
            onChange: (e) => onStatusChange(e.target.value),
          },
          STATUS_OPTIONS.map((opt) =>
            el('option', { value: opt.value, selected: opt.value === status }, opt.label)
          )
        ),
        el('input', {
          className: 'ui-input',
          type: 'date',
          style: { width: '154px', padding: '7px 10px', fontSize: '13px' },
          value: dateFilter,
          onChange: (e) => onDateChange(e.target.value),
        }),
        dateFilter
          ? Button({ label: '날짜 초기화', variant: 'ghost', size: 'sm', onClick: () => onDateChange('') })
          : null,
      ]),
    ]
  );

  if (!reservations.length) {
    return Card({
      children: [
        controls,
        EmptyState({
          icon: '📅',
          title: '조건에 맞는 예약이 없습니다',
          description: '새 예약을 등록하거나 상단 날짜·상태 필터를 변경해 보세요.',
          actionLabel: '+ 새 예약 등록',
          onAction: onNewReservation,
        }),
      ],
    });
  }

  // Group reservations by date
  const grouped = new Map();
  for (const r of reservations) {
    const key = r.reservation_date || '날짜 미정';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(r);
  }

  const sections = [];
  for (const [dateKey, items] of grouped.entries()) {
    const daySum = items
      .filter((r) => r.status === 'confirmed' || r.status === 'completed')
      .reduce((acc, r) => acc + Number(r.price || 0), 0);

    sections.push(
      el('div', { style: { marginBottom: '20px' } }, [
        el(
          'div',
          {
            style: {
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
              padding: '0 4px',
            },
          },
          [
            el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px' } }, [
              el('strong', { style: { fontSize: '14.5px' } }, formatDateKr(dateKey)),
              Badge({ label: `${items.length}건`, tone: 'grey' }),
            ]),
            daySum > 0
              ? el('span', { style: { fontSize: '12.5px', color: 'var(--text-tertiary)', fontWeight: 600 } }, `예상 ${formatKrw(daySum)}`)
              : null,
          ]
        ),
        el(
          'div',
          { className: 'ui-list' },
          items.map((r) => {
            const subParts = [
              r.service_name,
              `${r.duration_min || 60}분`,
              r.staff ? `담당 ${r.staff}` : '',
              r.customer_phone || '',
              r.memo ? `메모: ${r.memo}` : '',
            ].filter(Boolean);

            const quickBtns = [];
            if (r.status === 'pending') {
              quickBtns.push(
                Button({
                  label: '확정',
                  variant: 'soft',
                  size: 'sm',
                  onClick: (e) => {
                    e.stopPropagation();
                    onQuickStatus(r.id, 'confirmed');
                  },
                })
              );
            } else if (r.status === 'confirmed') {
              quickBtns.push(
                Button({
                  label: '완료',
                  variant: 'soft',
                  size: 'sm',
                  onClick: (e) => {
                    e.stopPropagation();
                    onQuickStatus(r.id, 'completed');
                  },
                })
              );
            }

            return ListRow({
              avatarText: r.reservation_time,
              avatarTone: r.status === 'completed' ? 'green' : r.status === 'cancelled' || r.status === 'noshow' ? 'grey' : 'brand',
              title: `${r.customer_name}님`,
              badge: StatusBadge(r.status),
              subtitle: subParts.join(' · '),
              done: r.status === 'cancelled',
              onClick: () => onOpenReservation(r.id),
              right: [
                r.price > 0
                  ? el('strong', { style: { fontSize: '13.5px', marginRight: '4px' } }, formatKrw(r.price))
                  : null,
                ...quickBtns,
              ],
            });
          })
        ),
      ])
    );
  }

  return Card({ children: [controls, ...sections] });
}
