import { formatMoney, mount } from './design-system/dom.js';
import { Badge, StatCard, showToast } from './design-system/components/index.js';
import { api } from './features/api.js';
import { createTranslator } from './features/i18n.js';
import { KanbanBoard } from './features/kanban/KanbanBoard.js';
import { ContactsView } from './features/contacts/ContactsView.js';
import { SmartParserView } from './features/parser/SmartParserView.js';
import { ActivityFeedView } from './features/activities/ActivityFeedView.js';
import { renderDealDrawer } from './features/deals/DealDrawer.js';
import { DesignSystemView } from './features/showcase/DesignSystemView.js';

const state = {
  view: 'sales',
  lang: localStorage.getItem('crm_lang') || 'en',
  theme: localStorage.getItem('crm_theme') || 'light',
  search: '',
  contactCategory: '',
  pipelines: {},
  dashboard: null,
  deals: [],
  contacts: [],
  activities: [],
  parsedNote: null,
};

const $ = (sel) => document.querySelector(sel);
const t = createTranslator(() => state.lang);

function applyShellMeta() {
  document.documentElement.dataset.theme = state.theme;
  document.querySelectorAll('[data-i18n]').forEach((node) => {
    node.textContent = t(node.dataset.i18n);
  });
  $('#pageTitle').textContent = t(`title_${state.view}`);
  $('#pageSubtitle').textContent = t(`sub_${state.view}`);
  const csvHref =
    state.view === 'sales' || state.view === 'fundraising'
      ? `/api/export/csv?pipeline=${state.view}`
      : '/api/export/csv';
  $('#exportCsvLink').setAttribute('href', csvHref);
}

async function refreshAll() {
  const [health, pipeData, dash, dealsData, contactsData, actsData] = await Promise.all([
    api('/api/health'),
    api('/api/pipelines'),
    api('/api/dashboard'),
    api(`/api/deals?q=${encodeURIComponent(state.search)}`),
    api(`/api/contacts?q=${encodeURIComponent(state.search)}&category=${encodeURIComponent(state.contactCategory)}`),
    api('/api/activities'),
  ]);

  state.pipelines = pipeData.pipelines;
  state.dashboard = dash;
  state.deals = dealsData.deals;
  state.contacts = contactsData.contacts;
  state.activities = actsData.activities;

  mount(
    $('#aiStatusSlot'),
    Badge({
      label: health.aiEnabled ? 'Claude AI Connected' : 'Offline Smart Mode',
      tone: health.aiEnabled ? 'green' : 'grey',
    })
  );

  renderKpis();
  renderView();
}

function renderKpis() {
  const kpiGrid = $('#kpiGrid');
  if (state.view === 'uikit' || !state.dashboard) {
    kpiGrid.classList.toggle('hidden', state.view === 'uikit');
    return;
  }
  kpiGrid.classList.remove('hidden');
  const d = state.dashboard;
  const activePipe = state.view === 'fundraising' ? d.fundraising : d.sales;

  mount(
    kpiGrid,
    StatCard({
      label: t('kpi_pipeline'),
      value: formatMoney(activePipe.totalPipeline),
      sub: `${activePipe.openDeals} open deals`,
    }),
    StatCard({
      label: t('kpi_weighted'),
      value: formatMoney(activePipe.weightedForecast),
      sub: `Closed: ${formatMoney(activePipe.closedValue)}`,
    }),
    StatCard({
      label: t('kpi_overdue'),
      value: String(d.overdueCount),
      sub: `Due today: ${d.dueTodayCount}`,
      tone: d.overdueCount > 0 ? 'danger' : 'default',
    }),
    StatCard({
      label: t('kpi_contacts'),
      value: String(d.contactsCount),
      sub: 'Sales + Investor network',
    })
  );
}

function renderView() {
  applyShellMeta();
  const root = $('#contentArea');

  if (state.view === 'sales' || state.view === 'fundraising') {
    const pipelineDeals = state.deals.filter((d) => d.pipeline === state.view);
    mount(
      root,
      KanbanBoard({
        pipeline: state.pipelines[state.view],
        deals: pipelineDeals,
        onOpenDeal: openDealDrawer,
        onMoveStage: async (dealId, stage) => {
          try {
            await api(`/api/deals/${dealId}`, { method: 'PATCH', body: JSON.stringify({ stage }) });
            showToast(`Moved deal to ${stage}`);
            await refreshAll();
          } catch (err) {
            showToast(err.message);
          }
        },
      })
    );
    return;
  }

  if (state.view === 'contacts') {
    mount(
      root,
      ContactsView({
        contacts: state.contacts,
        category: state.contactCategory,
        onCategoryChange: (cat) => {
          state.contactCategory = cat;
          refreshAll();
        },
        onNewContact: () => openContactModal(),
        onEditContact: (contact) => openContactModal(contact),
        onDeleteContact: async (id) => {
          await api(`/api/contacts/${id}`, { method: 'DELETE' });
          showToast('Contact deleted');
          refreshAll();
        },
      })
    );
    return;
  }

  if (state.view === 'parser') {
    mount(
      root,
      SmartParserView({
        parsedNote: state.parsedNote,
        onParse: async (text) => {
          const { parsed } = await api('/api/ai/parse-note', {
            method: 'POST',
            body: JSON.stringify({ text }),
          });
          state.parsedNote = { ...parsed, rawText: text };
          renderView();
        },
        onCreateDealFromParsed: (parsed) => {
          openDealModal({
            title: parsed.summary.slice(0, 60) || 'New Deal from Note',
            pipeline: parsed.pipeline,
            stage: parsed.stage,
            value: parsed.value,
            next_action: parsed.nextAction,
            next_action_date: parsed.nextActionDate,
            notes: parsed.rawText,
          });
        },
      })
    );
    return;
  }

  if (state.view === 'activities') {
    mount(
      root,
      ActivityFeedView({
        activities: state.activities,
        onToggle: async (id) => {
          await api(`/api/activities/${id}/toggle`, { method: 'POST' });
          refreshAll();
        },
        onDelete: async (id) => {
          await api(`/api/activities/${id}`, { method: 'DELETE' });
          refreshAll();
        },
      })
    );
    return;
  }

  if (state.view === 'uikit') {
    mount(root, DesignSystemView());
  }
}

function populateStageOptions(pipelineKey, selectedStage) {
  const select = $('#dealStageSelect');
  const pipe = state.pipelines[pipelineKey] || state.pipelines.sales;
  if (!pipe) return;
  select.replaceChildren(
    ...pipe.stages.map((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = `${s.label} (${s.probability}%)`;
      opt.selected = s.id === selectedStage;
      return opt;
    })
  );
}

function populateContactOptions(selectedId) {
  const select = $('#dealContactSelect');
  const emptyOpt = document.createElement('option');
  emptyOpt.value = '';
  emptyOpt.textContent = '— None —';
  select.replaceChildren(
    emptyOpt,
    ...state.contacts.map((c) => {
      const opt = document.createElement('option');
      opt.value = String(c.id);
      opt.textContent = c.company ? `${c.name} (${c.company})` : c.name;
      opt.selected = String(c.id) === String(selectedId || '');
      return opt;
    })
  );
}

function openDealModal(deal = null) {
  const form = $('#dealForm');
  form.reset();
  const pipelineKey = deal?.pipeline || (state.view === 'fundraising' ? 'fundraising' : 'sales');
  $('#dealModalTitle').textContent = deal?.id ? 'Edit Deal' : 'New Deal';
  form.elements.id.value = deal?.id || '';
  form.elements.title.value = deal?.title || '';
  form.elements.pipeline.value = pipelineKey;
  populateStageOptions(pipelineKey, deal?.stage);
  populateContactOptions(deal?.contact_id);
  form.elements.value.value = deal?.value ?? 0;
  form.elements.probability.value = deal?.probability ?? '';
  form.elements.company.value = deal?.company || '';
  form.elements.next_action.value = deal?.next_action || '';
  form.elements.next_action_date.value = deal?.next_action_date || '';
  form.elements.owner.value = deal?.owner || 'Founder';
  form.elements.notes.value = deal?.notes || '';
  $('#dealModal').classList.remove('hidden');
}

function openContactModal(contact = null) {
  const form = $('#contactForm');
  form.reset();
  $('#contactModalTitle').textContent = contact?.id ? 'Edit Contact' : 'New Contact';
  form.elements.id.value = contact?.id || '';
  form.elements.name.value = contact?.name || '';
  form.elements.email.value = contact?.email || '';
  form.elements.company.value = contact?.company || '';
  form.elements.role.value = contact?.role || '';
  form.elements.category.value = contact?.category || 'customer';
  form.elements.tags.value = contact?.tags || '';
  form.elements.notes.value = contact?.notes || '';
  $('#contactModal').classList.remove('hidden');
}

async function openDealDrawer(dealId) {
  const { deal } = await api(`/api/deals/${dealId}`);
  const backdropEl = $('#dealDrawer');
  renderDealDrawer({
    backdropEl,
    deal,
    onClose: () => backdropEl.classList.add('hidden'),
    onEdit: (target) => {
      backdropEl.classList.add('hidden');
      openDealModal(target);
    },
    onDelete: async (id) => {
      await api(`/api/deals/${id}`, { method: 'DELETE' });
      backdropEl.classList.add('hidden');
      showToast('Deal deleted');
      refreshAll();
    },
    onDraftFollowup: async (id) => {
      const { draft } = await api(`/api/deals/${id}/draft-followup`, { method: 'POST' });
      return draft;
    },
    onAddActivity: async (payload) => {
      await api('/api/activities', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Activity logged');
      await openDealDrawer(deal.id);
      await refreshAll();
    },
    onToggleActivity: async (actId, parentDealId) => {
      await api(`/api/activities/${actId}/toggle`, { method: 'POST' });
      await openDealDrawer(parentDealId);
      await refreshAll();
    },
  });
}

// Global shell bindings
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
    btn.classList.add('active');
    state.view = btn.dataset.view;
    renderKpis();
    renderView();
  });
});

$('#newDealBtn').addEventListener('click', () => openDealModal());
$('#newContactBtn').addEventListener('click', () => openContactModal());
$('#dealPipelineSelect').addEventListener('change', (e) => populateStageOptions(e.target.value));

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => $(`#${btn.dataset.closeModal}`).classList.add('hidden'));
});

['dealModal', 'contactModal', 'dealDrawer'].forEach((id) => {
  const elNode = $(`#${id}`);
  elNode.addEventListener('click', (e) => {
    if (e.target === elNode) elNode.classList.add('hidden');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['dealModal', 'contactModal', 'dealDrawer'].forEach((id) => $(`#${id}`).classList.add('hidden'));
  }
});

$('#dealForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const id = fd.get('id');
  const payload = Object.fromEntries(fd.entries());
  delete payload.id;
  try {
    if (id) {
      await api(`/api/deals/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Deal updated');
    } else {
      await api('/api/deals', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Deal created');
    }
    $('#dealModal').classList.add('hidden');
    await refreshAll();
  } catch (err) {
    showToast(err.message);
  }
});

$('#contactForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const id = fd.get('id');
  const payload = Object.fromEntries(fd.entries());
  delete payload.id;
  try {
    if (id) {
      await api(`/api/contacts/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('Contact updated');
    } else {
      await api('/api/contacts', { method: 'POST', body: JSON.stringify(payload) });
      showToast('Contact created');
    }
    $('#contactModal').classList.add('hidden');
    await refreshAll();
  } catch (err) {
    showToast(err.message);
  }
});

let searchTimer;
$('#globalSearch').addEventListener('input', (e) => {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    state.search = e.target.value.trim();
    refreshAll();
  }, 180);
});

$('#langToggleBtn').addEventListener('click', () => {
  state.lang = state.lang === 'en' ? 'ko' : 'en';
  localStorage.setItem('crm_lang', state.lang);
  renderKpis();
  renderView();
});

$('#themeToggleBtn').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('crm_theme', state.theme);
  applyShellMeta();
});

applyShellMeta();
refreshAll().catch((err) => showToast(err.message));
