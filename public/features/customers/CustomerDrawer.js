import { el, formatDateKr, formatKrw, mount } from '../../design-system/dom.js';
import {
  Badge,
  Button,
  GradeBadge,
  IconButton,
  ListRow,
  StatusBadge,
} from '../../design-system/components/index.js';

const NOTE_TYPE_LABELS = {
  consult: '상담',
  visit: '방문',
  call: '통화',
  memo: '메모',
};

export function renderCustomerDrawer({
  backdropEl,
  customer,
  onClose,
  onEdit,
  onDelete,
  onNewReservationForCustomer,
  onOpenReservation,
  onAddNote,
  onDeleteNote,
}) {
  const typeSelect = el('select', { className: 'ui-select', name: 'type' }, [
    el('option', { value: 'memo' }, '일반 메모'),
    el('option', { value: 'consult' }, '상담 기록'),
    el('option', { value: 'visit' }, '방문 특이사항'),
    el('option', { value: 'call' }, '전화 통화'),
  ]);
  const contentInput = el('input', {
    className: 'ui-input',
    type: 'text',
    name: 'content',
    required: true,
    placeholder: '예: 오전 시간대 선호, 주차 안내 요청',
  });

  const noteForm = el(
    'form',
    {
      className: 'form-grid',
      onSubmit: async (e) => {
        e.preventDefault();
        await onAddNote(customer.id, {
          type: typeSelect.value,
          content: contentInput.value,
        });
      },
    },
    [
      el('label', { className: 'ui-field' }, [el('span', { className: 'ui-field__label' }, '유형'), typeSelect]),
      el('label', { className: 'ui-field' }, [el('span', { className: 'ui-field__label' }, '내용 *'), contentInput]),
      el('div', { className: 'span-2' }, [
        Button({ label: '메모 추가', variant: 'primary', size: 'sm', type: 'submit' }),
      ]),
    ]
  );

  const reservations = customer.reservations || [];
  const resList = reservations.length
    ? el(
        'div',
        { className: 'ui-list' },
        reservations.map((r) =>
          ListRow({
            title: `${formatDateKr(r.reservation_date)} ${r.reservation_time}`,
            badge: StatusBadge(r.status),
            subtitle: `${r.service_name}${r.price > 0 ? ` · ${formatKrw(r.price)}` : ''}`,
            onClick: () => onOpenReservation(r.id),
          })
        )
      )
    : el('p', { style: { color: 'var(--text-tertiary)', fontSize: '13px' } }, '아직 예약 이력이 없습니다.');

  const notes = customer.notes || [];
  const noteList = notes.length
    ? el(
        'div',
        { className: 'ui-list' },
        notes.map((n) =>
          ListRow({
            title: n.content,
            badge: Badge({ label: NOTE_TYPE_LABELS[n.type] || n.type, tone: 'grey' }),
            subtitle: n.created_at,
            right: Button({
              label: '✕',
              variant: 'danger',
              size: 'sm',
              onClick: () => onDeleteNote(n.id, customer.id),
            }),
          })
        )
      )
    : el('p', { style: { color: 'var(--text-tertiary)', fontSize: '13px' } }, '등록된 상담·방문 메모가 없습니다.');

  const drawer = el('div', { className: 'ui-drawer', role: 'dialog', 'aria-modal': 'true' }, [
    el('div', { className: 'ui-drawer__header' }, [
      el('div', {}, [
        GradeBadge(customer.grade),
        el('h2', { className: 'ui-drawer__title' }, customer.name),
      ]),
      el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, [
        Button({ label: '수정', variant: 'soft', size: 'sm', onClick: () => onEdit(customer) }),
        Button({ label: '삭제', variant: 'danger', size: 'sm', onClick: () => onDelete(customer.id) }),
        IconButton({ ariaLabel: '닫기', onClick: onClose }),
      ]),
    ]),

    el('div', { className: 'meta-grid' }, [
      metaField('연락처', customer.phone || '—'),
      metaField('이메일', customer.email || '—'),
      metaField('태그', customer.tags || '—', true),
      metaField('기본 메모', customer.memo || '—', true),
    ]),

    el('div', { style: { marginTop: '14px' } }, [
      Button({
        label: '+ 이 고객으로 새 예약 잡기',
        variant: 'primary',
        size: 'md',
        onClick: () => onNewReservationForCustomer(customer),
      }),
    ]),

    el('div', { className: 'drawer-section' }, [
      el('h3', {}, `예약 이력 (${reservations.length}건)`),
      resList,
    ]),

    el('div', { className: 'drawer-section' }, [
      el('h3', {}, '상담·특이사항 메모 남기기'),
      noteForm,
    ]),

    el('div', { className: 'drawer-section' }, [
      el('h3', {}, `메모 히스토리 (${notes.length}건)`),
      noteList,
    ]),
  ]);

  mount(backdropEl, drawer);
  backdropEl.classList.remove('hidden');
}

function metaField(label, value, span2 = false) {
  return el('div', { className: span2 ? 'span-2' : '' }, [
    el('span', { className: 'meta-item__label' }, label),
    el('div', { style: { fontWeight: 600, fontSize: '14px' } }, value),
  ]);
}
