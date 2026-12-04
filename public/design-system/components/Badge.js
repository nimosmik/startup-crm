import { cn, el } from '../dom.js';

/**
 * Seed UI Badge primitive.
 * @param {object} props
 * @param {'brand'|'blue'|'green'|'red'|'yellow'|'purple'|'grey'} [props.tone='brand']
 */
export function Badge({ label, tone = 'brand', className = '' } = {}) {
  return el('span', { className: cn('ui-badge', `ui-badge--${tone}`, className) }, label);
}

const STATUS_MAP = {
  pending: { label: '예약 대기', tone: 'yellow' },
  confirmed: { label: '예약 확정', tone: 'brand' },
  completed: { label: '방문 완료', tone: 'green' },
  cancelled: { label: '예약 취소', tone: 'grey' },
  noshow: { label: '노쇼', tone: 'red' },
};

const GRADE_MAP = {
  new: { label: '신규', tone: 'blue' },
  regular: { label: '단골', tone: 'green' },
  vip: { label: 'VIP', tone: 'brand' },
  inactive: { label: '휴면', tone: 'grey' },
};

export function StatusBadge(status) {
  const info = STATUS_MAP[status] || { label: status || '기타', tone: 'grey' };
  return Badge({ label: info.label, tone: info.tone });
}

export function GradeBadge(grade) {
  const info = GRADE_MAP[grade] || { label: grade || '신규', tone: 'blue' };
  return Badge({ label: info.label, tone: info.tone });
}
