import { el, formatDateKr, formatKrw, mount } from '../../design-system/dom.js';
import { Badge, Button, IconButton, StatusBadge, showToast } from '../../design-system/components/index.js';

const STATUS_ACTIONS = [
  { id: 'pending', label: '대기' },
  { id: 'confirmed', label: '확정' },
  { id: 'completed', label: '방문 완료' },
  { id: 'cancelled', label: '취소' },
  { id: 'noshow', label: '노쇼' },
];

export function renderReservationDrawer({
  backdropEl,
  reservation,
  onClose,
  onEdit,
  onDelete,
  onChangeStatus,
  onGenerateMessage,
  onOpenCustomer,
}) {
  const msgContainer = el('div');
  const msgBtn = Button({
    label: '💬 예약 안내·리마인드 문자 만들기',
    variant: 'soft',
    size: 'md',
    onClick: async () => {
      msgBtn.disabled = true;
      msgBtn.textContent = '문구 생성 중...';
      try {
        const draft = await onGenerateMessage(reservation.id);
        mount(
          msgContainer,
          el('div', { className: 'draft-box' }, draft.message),
          el(
            'div',
            { style: { marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
            [
              Badge({
                label: draft.mode === 'claude' ? 'Claude AI 작성' : '기본 템플릿',
                tone: draft.mode === 'claude' ? 'green' : 'grey',
              }),
              Button({
                label: '문자 복사하기',
                variant: 'primary',
                size: 'sm',
                onClick: () => {
                  navigator.clipboard?.writeText(draft.message);
                  showToast('안내 문구를 클립보드에 복사했습니다');
                },
              }),
            ]
          )
        );
      } finally {
        msgBtn.disabled = false;
        msgBtn.textContent = '💬 예약 안내·리마인드 문자 만들기';
      }
    },
  });

  const drawer = el('div', { className: 'ui-drawer', role: 'dialog', 'aria-modal': 'true' }, [
    el('div', { className: 'ui-drawer__header' }, [
      el('div', {}, [
        StatusBadge(reservation.status),
        el('h2', { className: 'ui-drawer__title' }, `${reservation.customer_name}님 예약`),
      ]),
      el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, [
        Button({ label: '수정', variant: 'soft', size: 'sm', onClick: () => onEdit(reservation) }),
        Button({ label: '삭제', variant: 'danger', size: 'sm', onClick: () => onDelete(reservation.id) }),
        IconButton({ ariaLabel: '닫기', onClick: onClose }),
      ]),
    ]),

    el('div', { className: 'meta-grid' }, [
      metaField('예약 일시', `${formatDateKr(reservation.reservation_date)} ${reservation.reservation_time}`),
      metaField('소요 시간 / 금액', `${reservation.duration_min}분 · ${formatKrw(reservation.price)}`),
      metaField('서비스 항목', reservation.service_name, true),
      metaField('연락처', reservation.customer_phone || '—'),
      metaField('담당자', reservation.staff || '미지정'),
      metaField('메모', reservation.memo || '—', true),
    ]),

    reservation.customer_id
      ? el('div', { style: { marginTop: '14px' } }, [
          Button({
            label: '👤 이 고객의 전체 이력 보기',
            variant: 'secondary',
            size: 'sm',
            onClick: () => onOpenCustomer(reservation.customer_id),
          }),
        ])
      : null,

    el('div', { className: 'drawer-section' }, [
      el('h3', {}, '예약 상태 변경'),
      el(
        'div',
        { style: { display: 'flex', flexWrap: 'wrap', gap: '6px' } },
        STATUS_ACTIONS.map((st) =>
          Button({
            label: st.label,
            variant: reservation.status === st.id ? 'primary' : 'secondary',
            size: 'sm',
            onClick: () => onChangeStatus(reservation.id, st.id),
          })
        )
      ),
    ]),

    el('div', { className: 'drawer-section' }, [
      el('h3', {}, '고객 안내 메시지'),
      msgBtn,
      msgContainer,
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
