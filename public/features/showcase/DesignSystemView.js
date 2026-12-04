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
 * Interactive TDS-style Component Showcase for contributors & designers.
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
    title: 'Button Primitives',
    subtitle: 'Primary, Weak (Toss signature tinted blue), Secondary, Ghost, Danger & Sizes.',
    children: [
      el('div', { className: 'showcase-row' }, [
        Button({ label: 'Primary', variant: 'primary', onClick: () => showToast('Primary clicked') }),
        Button({ label: 'Weak (Tinted)', variant: 'weak', onClick: () => showToast('Weak clicked') }),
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
    subtitle: 'Soft pastel pills and interactive tab switcher.',
    children: [
      el('div', { className: 'showcase-row' }, [
        Badge({ label: 'Blue', tone: 'blue' }),
        Badge({ label: 'Green', tone: 'green' }),
        Badge({ label: 'Red', tone: 'red' }),
        Badge({ label: 'Yellow', tone: 'yellow' }),
        Badge({ label: 'Purple', tone: 'purple' }),
        CategoryBadge('investor'),
        DueBadge('2025-01-01'),
      ]),
      segHost,
    ],
  });

  const listRowCard = Card({
    title: 'ListRow (Toss 3-Slot Pattern)',
    subtitle: 'Avatar/Icon + Title/Badge/Subtitle + Right CTA slot.',
    children: [
      el('div', { className: 'tds-list' }, [
        ListRow({
          avatarText: 'Elena Rostova',
          avatarTone: 'purple',
          title: 'Elena Rostova',
          badge: CategoryBadge('investor'),
          subtitle: 'Seed Partner · Northstar Ventures · $750k Diligence',
          right: Button({ label: 'View', variant: 'weak', size: 'sm', onClick: () => showToast('ListRow action') }),
        }),
        ListRow({
          avatarText: 'Sarah Chen',
          avatarTone: 'blue',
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
    subtitle: 'KPI metrics and friendly zero-data guidance.',
    children: [
      el('div', { className: 'split-grid', style: { marginBottom: '12px' } }, [
        StatCard({ label: 'Weighted Pipeline', value: '$142,500', sub: '12 active deals' }),
        StatCard({ label: 'Overdue Follow-ups', value: '2', sub: 'Action needed today', tone: 'danger' }),
      ]),
      EmptyState({
        icon: '🚀',
        title: 'Clean Component Foundation',
        description: 'Zero npm dependencies — pure CSS tokens + ES Module primitives ready to scale.',
        actionLabel: 'Trigger Toast',
        onAction: () => showToast('TDS-style Toast feedback!'),
      }),
    ],
  });

  return el('div', { className: 'showcase-grid' }, [buttonsCard, badgesCard, listRowCard, feedbackCard]);
}
