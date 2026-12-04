import { el, formatMoney, mount } from '../../design-system/dom.js';
import { Badge, Button, IconButton, ListRow, showToast } from '../../design-system/components/index.js';

export function renderDealDrawer({
  backdropEl,
  deal,
  onClose,
  onEdit,
  onDelete,
  onDraftFollowup,
  onAddActivity,
  onToggleActivity,
}) {
  const draftContainer = el('div');
  const draftBtn = Button({
    label: '✨ Draft Follow-up Email',
    variant: 'weak',
    size: 'md',
    onClick: async () => {
      draftBtn.disabled = true;
      draftBtn.textContent = 'Drafting...';
      try {
        const draft = await onDraftFollowup(deal.id);
        mount(
          draftContainer,
          el('div', { className: 'draft-box' }, [
            el('strong', {}, `Subject: ${draft.subject}\n\n`),
            draft.body,
          ]),
          el(
            'div',
            {
              style: {
                marginTop: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              },
            },
            [
              Badge({ label: `Generated via ${draft.mode}`, tone: draft.mode === 'claude' ? 'green' : 'grey' }),
              Button({
                label: 'Copy Email',
                variant: 'secondary',
                size: 'sm',
                onClick: () => {
                  navigator.clipboard?.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
                  showToast('Copied follow-up email');
                },
              }),
            ]
          )
        );
      } finally {
        draftBtn.disabled = false;
        draftBtn.textContent = '✨ Draft Follow-up Email';
      }
    },
  });

  const typeSelect = el('select', { className: 'tds-select', name: 'type' }, [
    el('option', { value: 'note' }, 'Note'),
    el('option', { value: 'call' }, 'Call'),
    el('option', { value: 'email' }, 'Email'),
    el('option', { value: 'meeting' }, 'Meeting'),
  ]);
  const dueInput = el('input', { className: 'tds-input', type: 'date', name: 'due_date' });
  const summaryInput = el('input', {
    className: 'tds-input',
    type: 'text',
    name: 'summary',
    required: true,
    placeholder: 'e.g. Sent updated pitch deck & pricing',
  });

  const actForm = el(
    'form',
    {
      className: 'form-grid',
      onSubmit: async (e) => {
        e.preventDefault();
        await onAddActivity({
          deal_id: deal.id,
          contact_id: deal.contact_id,
          type: typeSelect.value,
          summary: summaryInput.value,
          due_date: dueInput.value,
        });
      },
    },
    [
      el('label', { className: 'tds-field' }, [el('span', { className: 'tds-field__label' }, 'Type'), typeSelect]),
      el('label', { className: 'tds-field' }, [el('span', { className: 'tds-field__label' }, 'Due Date'), dueInput]),
      el('label', { className: 'tds-field span-2' }, [
        el('span', { className: 'tds-field__label' }, 'Summary *'),
        summaryInput,
      ]),
      el('div', { className: 'span-2' }, [
        Button({ label: 'Add Activity', variant: 'primary', size: 'sm', type: 'submit' }),
      ]),
    ]
  );

  const activities = deal.activities || [];
  const timeline = activities.length
    ? el(
        'div',
        { className: 'tds-list' },
        activities.map((a) =>
          ListRow({
            title: a.summary,
            badge: Badge({ label: a.type, tone: 'blue' }),
            subtitle: a.details || (a.due_date ? `Due ${a.due_date}` : ''),
            done: Boolean(a.completed),
            right: Button({
              label: a.completed ? 'Undo' : 'Done',
              variant: a.completed ? 'ghost' : 'weak',
              size: 'sm',
              onClick: () => onToggleActivity(a.id, deal.id),
            }),
          })
        )
      )
    : el('p', { style: { color: 'var(--text-tertiary)', fontSize: '13px' } }, 'No activities logged yet.');

  const drawer = el('div', { className: 'tds-drawer', role: 'dialog', 'aria-modal': 'true' }, [
    el('div', { className: 'tds-drawer__header' }, [
      el('div', {}, [
        Badge({
          label: deal.pipeline === 'fundraising' ? 'Investor IR' : 'Sales',
          tone: deal.pipeline === 'fundraising' ? 'purple' : 'blue',
        }),
        el('h2', { className: 'tds-drawer__title' }, deal.title),
      ]),
      el('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, [
        Button({ label: 'Edit', variant: 'weak', size: 'sm', onClick: () => onEdit(deal) }),
        Button({ label: 'Delete', variant: 'danger', size: 'sm', onClick: () => onDelete(deal.id) }),
        IconButton({ ariaLabel: 'Close', onClick: onClose }),
      ]),
    ]),
    el('div', { className: 'meta-grid' }, [
      metaField('Value', formatMoney(deal.value, deal.currency)),
      metaField('Stage / Prob', `${deal.stage} (${deal.probability}%)`),
      metaField('Company', deal.company || '—'),
      metaField('Contact', deal.contact_name || '—'),
      metaField(
        'Next Action',
        `${deal.next_action || '—'}${deal.next_action_date ? ` (${deal.next_action_date})` : ''}`,
        true
      ),
      metaField('Notes', deal.notes || '—', true),
    ]),
    el('div', { className: 'drawer-section' }, [
      el('h3', {}, 'Follow-up Email Assistant'),
      draftBtn,
      draftContainer,
    ]),
    el('div', { className: 'drawer-section' }, [el('h3', {}, 'Log Activity'), actForm]),
    el('div', { className: 'drawer-section' }, [el('h3', {}, `Timeline (${activities.length})`), timeline]),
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
