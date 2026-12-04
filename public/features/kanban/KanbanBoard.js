import { el, formatMoney } from '../../design-system/dom.js';
import { Badge, DueBadge } from '../../design-system/components/index.js';

function DealCard({ deal, onOpen }) {
  const isClosed = ['won', 'lost', 'closed', 'passed'].includes(deal.stage);
  const card = el(
    'article',
    {
      className: 'deal-card',
      draggable: true,
      dataset: { dealId: String(deal.id) },
      onClick: () => onOpen(deal.id),
      onDragstart: (e) => {
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', String(deal.id));
      },
      onDragend: () => card.classList.remove('dragging'),
    },
    [
      el('div', { className: 'deal-card__title' }, deal.title),
      el('div', { className: 'deal-card__row' }, [
        el('span', {}, deal.company || deal.contact_name || 'No company'),
        el('span', { className: 'deal-card__amount' }, formatMoney(deal.value, deal.currency)),
      ]),
      el('div', { className: 'deal-card__row' }, [
        el('span', {}, deal.contact_name || 'Unassigned'),
        Badge({ label: `${deal.probability}%`, tone: deal.probability >= 75 ? 'green' : 'brand' }),
      ]),
      deal.next_action ? el('div', { className: 'deal-card__next' }, `→ ${deal.next_action}`) : null,
      deal.next_action_date
        ? el('div', {}, DueBadge(deal.next_action_date, { closed: isClosed }))
        : null,
    ]
  );
  return card;
}

export function KanbanBoard({ pipeline, deals, onOpenDeal, onMoveStage }) {
  if (!pipeline) return el('div');

  const cols = pipeline.stages.map((stage) => {
    const stageDeals = deals.filter((d) => d.stage === stage.id);
    const sum = stageDeals.reduce((acc, item) => acc + Number(item.value || 0), 0);

    const col = el(
      'div',
      {
        className: 'kanban-col',
        dataset: { stage: stage.id },
        onDragover: (e) => {
          e.preventDefault();
          col.classList.add('drag-over');
        },
        onDragleave: () => col.classList.remove('drag-over'),
        onDrop: (e) => {
          e.preventDefault();
          col.classList.remove('drag-over');
          const dealId = Number(e.dataTransfer.getData('text/plain'));
          if (dealId) onMoveStage(dealId, stage.id);
        },
      },
      [
        el('div', { className: 'kanban-col__header' }, [
          el('div', { className: 'kanban-col__title' }, [
            el('span', {}, stage.label),
            Badge({ label: String(stageDeals.length), tone: 'grey' }),
          ]),
          el('span', { className: 'kanban-col__sum' }, formatMoney(sum)),
        ]),
        ...stageDeals.map((deal) => DealCard({ deal, onOpen: onOpenDeal })),
      ]
    );
    return col;
  });

  return el('div', { className: 'kanban-board' }, cols);
}
