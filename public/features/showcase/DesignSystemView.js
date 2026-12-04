import { el } from '../../design-system/dom.js';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  GradeBadge,
  ListRow,
  SegmentedControl,
  StatCard,
  StatusBadge,
  showToast,
} from '../../design-system/components/index.js';

/**
 * Interactive Seed UI Component Showcase (Korean-first).
 */
export function DesignSystemView() {
  let demoSegment = 'today';
  const segHost = el('div', { className: 'showcase-row' });

  function renderSegment() {
    segHost.replaceChildren(
      SegmentedControl({
        value: demoSegment,
        options: [
          { value: 'today', label: '오늘' },
          { value: 'week', label: '이번 주' },
          { value: 'all', label: '전체 예약' },
        ],
        onChange: (next) => {
          demoSegment = next;
          renderSegment();
          showToast(`선택된 탭: ${next}`);
        },
      })
    );
  }
  renderSegment();

  const buttonsCard = Card({
    title: 'Button 컴포넌트 (ui-btn)',
    subtitle: '웜 코랄 오렌지(#EA580C) 메인 버튼, 소프트 틴트, 보조, 고스트, 위험 버튼과 3단계 크기.',
    children: [
      el('div', { className: 'showcase-row' }, [
        Button({ label: '기본 버튼', variant: 'primary', onClick: () => showToast('기본 버튼 클릭') }),
        Button({ label: '소프트 코랄', variant: 'soft', onClick: () => showToast('소프트 버튼 클릭') }),
        Button({ label: '보조 버튼', variant: 'secondary', onClick: () => showToast('보조 버튼 클릭') }),
        Button({ label: '고스트', variant: 'ghost', onClick: () => showToast('고스트 버튼 클릭') }),
        Button({ label: '삭제 / 위험', variant: 'danger', onClick: () => showToast('위험 버튼 클릭') }),
      ]),
      el('div', { className: 'showcase-row' }, [
        Button({ label: '작게 (sm)', variant: 'primary', size: 'sm' }),
        Button({ label: '보통 (md)', variant: 'primary', size: 'md' }),
        Button({ label: '크게 (lg)', variant: 'primary', size: 'lg' }),
        Button({ label: '비활성', variant: 'primary', disabled: true }),
      ]),
    ],
  });

  const badgesCard = Card({
    title: '상태·등급 배지 & 세그먼트 탭',
    subtitle: '예약 상태, 고객 등급 배지와 알약형 세그먼트 전환기.',
    children: [
      el('div', { className: 'showcase-row' }, [
        StatusBadge('pending'),
        StatusBadge('confirmed'),
        StatusBadge('completed'),
        StatusBadge('cancelled'),
        StatusBadge('noshow'),
      ]),
      el('div', { className: 'showcase-row' }, [
        GradeBadge('vip'),
        GradeBadge('regular'),
        GradeBadge('new'),
        GradeBadge('inactive'),
      ]),
      segHost,
    ],
  });

  const listRowCard = Card({
    title: 'ListRow (3-슬롯 리스트 행)',
    subtitle: '시간/아바타 + 고객명·배지·서브텍스트 + 우측 금액/빠른 액션 슬롯.',
    children: [
      el('div', { className: 'ui-list' }, [
        ListRow({
          avatarText: '10:30',
          avatarTone: 'brand',
          title: '김지민님',
          badge: StatusBadge('confirmed'),
          subtitle: '1:1 맞춤 컨설팅 (60분) · 담당 대표 · 010-2341-8890',
          right: [
            Badge({ label: '120,000원', tone: 'green' }),
            Button({ label: '완료', variant: 'soft', size: 'sm', onClick: () => showToast('예약 완료 처리 예시') }),
          ],
        }),
        ListRow({
          avatarText: '최유진',
          avatarTone: 'brand',
          title: '최유진',
          badge: GradeBadge('vip'),
          subtitle: '010-7743-1920 · 예약 4회 · 누적 540,000원',
          right: Button({ label: '+ 예약 잡기', variant: 'soft', size: 'sm', onClick: () => showToast('빠른 예약 예시') }),
        }),
      ]),
    ],
  });

  const feedbackCard = Card({
    title: 'StatCard & EmptyState',
    subtitle: '대시보드 핵심 지표 카드와 빈 화면 안내 컴포넌트.',
    children: [
      el('div', { className: 'split-grid', style: { marginBottom: '12px' } }, [
        StatCard({ label: '오늘 예약', value: '3건', sub: '확정 2건 · 대기 1건' }),
        StatCard({ label: '이번 주 예상 매출', value: '445,000원', sub: '확정 + 완료 합산' }),
      ]),
      EmptyState({
        icon: '🌱',
        title: 'Seed UI 디자인 시스템',
        description: '외부 패키지 의존성 없이 빠르게 확장할 수 있는 한국어 고객·예약 관리 UI 기반입니다.',
        actionLabel: '토스트 알림 테스트',
        onAction: () => showToast('Seed UI 토스트 알림이 정상 동작합니다!'),
      }),
    ],
  });

  return el('div', { className: 'showcase-grid' }, [buttonsCard, badgesCard, listRowCard, feedbackCard]);
}
