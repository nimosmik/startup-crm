import { el } from '../../design-system/dom.js';
import {
  Badge,
  Button,
  Card,
  CategoryBadge,
  DueBadge,
  EmptyState,
  ListRow,
  SegmentedControl,
  StatCard,
  showToast,
} from '../../design-system/components/index.js';

/**
 * Interactive Seed UI Component Showcase.
 */
export function DesignSystemView() {
  let demoSegment = 'all';
  const segHost = el('div', { className: 'showcase-row' });

  function renderSegment() {
    segHost.replaceChildren(
      SegmentedControl({
        value: demoSegment,
        options: [
          { value: 'all', label: 'All Deals' },
          { value: 'sales', label: 'Sales' },
          { value: 'ir', label: 'Investor IR' },
        ],
        onChange: (next) => {
          demoSegment = next;
          renderSegment();
          showToast(`Selected tab: ${next}`);
        },
      })
    );
  }
  renderSegment();

  const buttonsCard = Card({
    title: 'Button Primitives (ui-btn)',
    subtitle: 'Warm Coral Orange primary, soft tinted, secondary, ghost, danger & size scale.',
    children: [
      el('div', { className: 'showcase-row' }, [
        Button({ label: 'Primary', variant: 'primary', onClick: () => showToast('Primary clicked') }),
        Button({ label: 'Soft Coral', variant: 'soft', onClick: () => showToast('Soft clicked') }),
        Button({ label: 'Secondary', variant: 'secondary', onClick: () => showToast('Secondary clicked') }),
        Button({ label: 'Ghost', variant: 'ghost', onClick: () => showToast('Ghost clicked') }),
        Button({ label: 'Danger', variant: 'danger', onClick: () => showToast('Danger clicked') }),
      ]),
      el('div', { className: 'showcase-row' }, [
        Button({ label: 'Small', variant: 'primary', size: 'sm' }),
        Button({ label: 'Medium', variant: 'primary', size: 'md' }),
        Button({ label: 'Large CTA', variant: 'primary', size: 'lg' }),
        Button({ label: 'Disabled', variant: 'primary', disabled: true }),
      ]),
    ],
  });

  const badgesCard = Card({
    title: 'Badges & Segmented Control',
    subtitle: 'Soft semantic pills and pill-shaped tab switcher.',
    children: [
      el('div', { className: 'showcase-row' }, [
        Badge({ label: 'Coral Brand', tone: 'brand' }),
        Badge({ label: 'Green', tone: 'green' }),
        Badge({ label: 'Red', tone: 'red' }),
        Badge({ label: 'Amber', tone: 'yellow' }),
        Badge({ label: 'Purple', tone: 'purple' }),
        CategoryBadge('investor'),
        DueBadge('2025-01-01'),
      ]),
      segHost,
    ],
  });

  const listRowCard = Card({
    title: 'ListRow (3-Slot Pattern)',
    subtitle: 'Avatar/Icon + Title/Badge/Subtitle + Right CTA slot.',
    children: [
      el('div', { className: 'ui-list' }, [
        ListRow({
          avatarText: 'Elena Rostova',
          avatarTone: 'purple',
          title: 'Elena Rostova',
          badge: CategoryBadge('investor'),
          subtitle: 'Seed Partner · Northstar Ventures · $750k Diligence',
          right: Button({ label: 'View', variant: 'soft', size: 'sm', onClick: () => showToast('ListRow action') }),
        }),
        ListRow({
          avatarText: 'Sarah Chen',
          avatarTone: 'brand',
          title: 'Sarah Chen',
          badge: CategoryBadge('customer'),
          subtitle: 'VP of Engineering · Acme Labs · 25-seat Annual Plan',
          right: Badge({ label: '$18,000', tone: 'green' }),
        }),
      ]),
    ],
  });

  const feedbackCard = Card({
    title: 'StatCard & EmptyState',
    subtitle: 'KPI cards and zero-data guidance built with Seed UI.',
    children: [
      el('div', { className: 'split-grid', style: { marginBottom: '12px' } }, [
        StatCard({ label: 'Weighted Pipeline', value: '$142,500', sub: '12 active deals' }),
        StatCard({ label: 'Overdue Follow-ups', value: '2', sub: 'Action needed today', tone: 'danger' }),
      ]),
      EmptyState({
        icon: '🌱',
        title: 'Seed UI Foundation',
        description: 'Zero npm dependencies — Warm Coral tokens + modular ES primitives built for early-stage teams.',
        actionLabel: 'Trigger Toast',
        onAction: () => showToast('Seed UI Toast feedback!'),
      }),
    ],
  });

  return el('div', { className: 'showcase-grid' }, [buttonsCard, badgesCard, listRowCard, feedbackCard]);
}
