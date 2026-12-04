const I18N = {
  en: {
    nav_sales: 'Sales Pipeline',
    nav_ir: 'Investor IR',
    nav_contacts: 'Contacts',
    nav_parser: 'Smart Note Parser',
    nav_activities: 'Activity Feed',
    btn_new_contact: '+ Contact',
    btn_new_deal: '+ New Deal',
    title_sales: 'Sales Pipeline',
    sub_sales: 'Track B2B leads, deals, and follow-ups without bloat.',
    title_fundraising: 'Investor IR Pipeline',
    sub_fundraising: 'Manage seed & pre-seed investor conversations, pitches, and diligence.',
    title_contacts: 'Contacts & Network',
    sub_contacts: 'Customers, design partners, investors, and advisors in one place.',
    title_parser: 'Smart Meeting Note Parser',
    sub_parser: 'Paste raw call or meeting notes to extract deal stage, value, and next steps.',
    title_activities: 'Activity Feed',
    sub_activities: 'Recent calls, emails, meetings, and open follow-up tasks.',
    kpi_pipeline: 'Open Pipeline',
    kpi_weighted: 'Weighted Forecast',
    kpi_overdue: 'Overdue Follow-ups',
    kpi_contacts: 'Total Contacts',
  },
  ko: {
    nav_sales: '영업 파이프라인',
    nav_ir: '투자자 IR',
    nav_contacts: '연락처',
    nav_parser: '스마트 노트 파서',
    nav_activities: '활동 피드',
    btn_new_contact: '+ 연락처',
    btn_new_deal: '+ 새 딜',
    title_sales: '영업 파이프라인',
    sub_sales: '초기 스타트업의 B2B 리드와 고객 딜을 가볍게 관리하세요.',
    title_fundraising: '투자자 IR 파이프라인',
    sub_fundraising: '프리시드·시드 VC 미팅, IR 피칭, 실사 현황을 한눈에 추적합니다.',
    title_contacts: '연락처 & 네트워크',
    sub_contacts: '고객, 디자인 파트너, 투자자, 어드바이저를 통합 관리합니다.',
    title_parser: '스마트 미팅 노트 파서',
    sub_parser: '미팅 메모나 이메일을 붙여넣으면 파이프라인·금액·다음 액션을 자동 추출합니다.',
    title_activities: '활동 피드',
    sub_activities: '최근 통화, 이메일, 미팅 기록과 팔로업 할 일을 확인합니다.',
    kpi_pipeline: '진행 중 파이프라인',
    kpi_weighted: '가중 예상 매출/투자',
    kpi_overdue: '기한 지난 팔로업',
    kpi_contacts: '전체 연락처',
  },
};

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
  activeDealId: null,
  parsedNote: null,
};

const $ = (sel) => document.querySelector(sel);

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatMoney(amount, currency = 'USD') {
  const num = Number(amount || 0);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency || 'USD',
    maximumFractionDigits: 0,
  }).format(num);
}

function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._timer);
  el._timer = setTimeout(() => el.classList.add('hidden'), 2600);
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function applyThemeAndLang() {
  document.documentElement.dataset.theme = state.theme;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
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

  const aiBadge = $('#aiStatusBadge');
  if (health.aiEnabled) {
    aiBadge.textContent = 'Claude AI Connected';
    aiBadge.classList.add('claude-active');
  } else {
    aiBadge.textContent = 'Offline Smart Mode';
    aiBadge.classList.remove('claude-active');
  }

  renderKpis();
  renderContent();
}

function renderKpis() {
  const d = state.dashboard;
  if (!d) return;
  const activePipe = state.view === 'fundraising' ? d.fundraising : d.sales;
  $('#kpiGrid').innerHTML = `
    <div class="kpi-card">
      <div class="kpi-label">${t('kpi_pipeline')}</div>
      <div class="kpi-value">${formatMoney(activePipe.totalPipeline)}</div>
      <div class="kpi-sub">${activePipe.openDeals} open deals</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${t('kpi_weighted')}</div>
      <div class="kpi-value">${formatMoney(activePipe.weightedForecast)}</div>
      <div class="kpi-sub">Closed: ${formatMoney(activePipe.closedValue)}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${t('kpi_overdue')}</div>
      <div class="kpi-value" style="color:${d.overdueCount > 0 ? 'var(--danger)' : 'inherit'}">${d.overdueCount}</div>
      <div class="kpi-sub">Due today: ${d.dueTodayCount}</div>
    </div>
    <div class="kpi-card">
      <div class="kpi-label">${t('kpi_contacts')}</div>
      <div class="kpi-value">${d.contactsCount}</div>
      <div class="kpi-sub">Sales + Investor network</div>
    </div>
  `;
}

function renderContent() {
  applyThemeAndLang();
  if (state.view === 'sales' || state.view === 'fundraising') {
    renderKanban(state.view);
  } else if (state.view === 'contacts') {
    renderContacts();
  } else if (state.view === 'parser') {
    renderParser();
  } else if (state.view === 'activities') {
    renderActivities();
  }
}

function renderKanban(pipelineKey) {
  const pipeline = state.pipelines[pipelineKey];
  if (!pipeline) return;
  const today = new Date().toISOString().slice(0, 10);
  const deals = state.deals.filter((d) => d.pipeline === pipelineKey);

  const colsHtml = pipeline.stages
    .map((stage) => {
      const stageDeals = deals.filter((d) => d.stage === stage.id);
      const sum = stageDeals.reduce((acc, item) => acc + Number(item.value || 0), 0);
      const cardsHtml = stageDeals
        .map((deal) => {
          let dueClass = '';
          if (deal.next_action_date && !['won', 'lost', 'closed', 'passed'].includes(deal.stage)) {
            if (deal.next_action_date < today) dueClass = 'overdue';
            else if (deal.next_action_date === today) dueClass = 'today';
          }
          return `
            <article class="deal-card" draggable="true" data-deal-id="${deal.id}">
              <div class="deal-card-title">${escapeHtml(deal.title)}</div>
              <div class="deal-card-meta">
                <span>${escapeHtml(deal.company || deal.contact_name || 'No company')}</span>
                <span class="deal-value">${formatMoney(deal.value, deal.currency)}</span>
              </div>
              <div class="deal-card-meta" style="margin-bottom:0">
                <span>${escapeHtml(deal.contact_name || 'Unassigned')}</span>
                <span>${deal.probability}%</span>
              </div>
              ${deal.next_action ? `<div class="deal-next-action">→ ${escapeHtml(deal.next_action)}</div>` : ''}
              ${deal.next_action_date ? `<span class="due-badge ${dueClass}">Due ${escapeHtml(deal.next_action_date)}</span>` : ''}
            </article>
          `;
        })
        .join('');

      return `
        <div class="kanban-col" data-stage="${stage.id}">
          <div class="kanban-col-header">
            <div class="kanban-col-title">
              <span>${escapeHtml(stage.label)}</span>
              <span class="count-badge">${stageDeals.length}</span>
            </div>
            <span class="kanban-col-sum">${formatMoney(sum)}</span>
          </div>
          ${cardsHtml}
        </div>
      `;
    })
    .join('');

  $('#contentArea').innerHTML = `<div class="kanban-board">${colsHtml}</div>`;

  // Bind drag-and-drop & card clicks
  document.querySelectorAll('.deal-card').forEach((card) => {
    card.addEventListener('click', () => openDealDrawer(Number(card.dataset.dealId)));
    card.addEventListener('dragstart', (e) => {
      card.classList.add('dragging');
      e.dataTransfer.setData('text/plain', card.dataset.dealId);
    });
    card.addEventListener('dragend', () => card.classList.remove('dragging'));
  });

  document.querySelectorAll('.kanban-col').forEach((col) => {
    col.addEventListener('dragover', (e) => {
      e.preventDefault();
      col.classList.add('drag-over');
    });
    col.addEventListener('dragleave', () => col.classList.remove('drag-over'));
    col.addEventListener('drop', async (e) => {
      e.preventDefault();
      col.classList.remove('drag-over');
      const dealId = Number(e.dataTransfer.getData('text/plain'));
      const newStage = col.dataset.stage;
      if (!dealId || !newStage) return;
      try {
        await api(`/api/deals/${dealId}`, {
          method: 'PATCH',
          body: JSON.stringify({ stage: newStage }),
        });
        showToast(`Moved deal to ${newStage}`);
        await refreshAll();
      } catch (err) {
        showToast(err.message);
      }
    });
  });
}

function renderContacts() {
  const categories = ['', 'customer', 'investor', 'partner', 'advisor'];
  const chips = categories
    .map((cat) => {
      const label = cat ? cat.charAt(0).toUpperCase() + cat.slice(1) : 'All';
      const active = state.contactCategory === cat ? 'active' : '';
      return `<button class="filter-chip ${active}" data-cat="${cat}" type="button">${label}</button>`;
    })
    .join('');

  const rows = state.contacts
    .map(
      (c) => `
      <tr>
        <td><strong>${escapeHtml(c.name)}</strong><div style="font-size:11.5px;color:var(--text-muted)">${escapeHtml(c.role)}</div></td>
        <td>${escapeHtml(c.company)}</td>
        <td>${escapeHtml(c.email)}</td>
        <td><span class="pill ${escapeHtml(c.category)}">${escapeHtml(c.category)}</span></td>
        <td>${escapeHtml(c.tags)}</td>
        <td>
          <button class="btn-ghost btn-sm" data-edit-contact="${c.id}" type="button">Edit</button>
          <button class="btn-danger btn-sm" data-del-contact="${c.id}" type="button">Del</button>
        </td>
      </tr>
    `
    )
    .join('');

  $('#contentArea').innerHTML = `
    <div class="panel">
      <div class="filter-bar">${chips}</div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Company</th>
              <th>Email</th>
              <th>Category</th>
              <th>Tags</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${rows || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">No contacts found.</td></tr>'}
          </tbody>
        </table>
      </div>
    </div>
  `;

  document.querySelectorAll('[data-cat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.contactCategory = btn.dataset.cat;
      refreshAll();
    });
  });
  document.querySelectorAll('[data-edit-contact]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const contact = state.contacts.find((c) => c.id === Number(btn.dataset.editContact));
      if (contact) openContactModal(contact);
    });
  });
  document.querySelectorAll('[data-del-contact]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/contacts/${btn.dataset.delContact}`, { method: 'DELETE' });
      showToast('Contact deleted');
      refreshAll();
    });
  });
}

function renderParser() {
  const sampleNote =
    'Had a great partner pitch with Alex at Summit Ventures (alex@summit.vc) about our $500k seed check. They asked for data room access and cohort retention metrics. Follow up tomorrow with the deck.';
  const parsed = state.parsedNote;

  $('#contentArea').innerHTML = `
    <div class="parser-grid">
      <div class="panel">
        <h3 style="margin-top:0">Paste Raw Meeting / Call Note</h3>
        <textarea id="rawNoteInput" class="parser-textarea" placeholder="Paste rough notes from a customer call or investor pitch...">${escapeHtml(sampleNote)}</textarea>
        <div style="margin-top:12px;display:flex;gap:8px">
          <button class="btn-primary" id="runParseBtn" type="button">Extract Deal & Next Step</button>
        </div>
      </div>
      <div class="panel">
        <h3 style="margin-top:0">Extracted CRM Fields</h3>
        ${
          parsed
            ? `
          <div class="meta-grid">
            <div class="meta-item"><span>Pipeline</span><strong>${escapeHtml(parsed.pipeline)}</strong></div>
            <div class="meta-item"><span>Suggested Stage</span><strong>${escapeHtml(parsed.stage)}</strong></div>
            <div class="meta-item"><span>Detected Value</span><strong>${formatMoney(parsed.value, parsed.currency)}</strong></div>
            <div class="meta-item"><span>Follow-up Date</span><strong>${escapeHtml(parsed.nextActionDate || 'Not detected')}</strong></div>
            <div class="meta-item" style="grid-column:span 2"><span>Emails</span><strong>${escapeHtml(parsed.emails.join(', ') || 'None')}</strong></div>
            <div class="meta-item" style="grid-column:span 2"><span>Next Action</span><strong>${escapeHtml(parsed.nextAction || 'None')}</strong></div>
          </div>
          <div style="margin-top:16px">
            <button class="btn-primary" id="createFromParsedBtn" type="button">Create Deal from Extracted Note</button>
          </div>
        `
            : `<p style="color:var(--text-muted);font-size:13px">Click "Extract Deal & Next Step" to automatically detect Sales vs. Investor IR, stage, deal size, emails, and follow-up date.</p>`
        }
      </div>
    </div>
  `;

  $('#runParseBtn').addEventListener('click', async () => {
    const text = $('#rawNoteInput').value;
    const data = await api('/api/ai/parse-note', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    state.parsedNote = { ...data.parsed, rawText: text };
    renderParser();
  });

  if (parsed && $('#createFromParsedBtn')) {
    $('#createFromParsedBtn').addEventListener('click', () => {
      openDealModal({
        title: parsed.summary.slice(0, 60) || 'New Deal from Note',
        pipeline: parsed.pipeline,
        stage: parsed.stage,
        value: parsed.value,
        next_action: parsed.nextAction,
        next_action_date: parsed.nextActionDate,
        notes: parsed.rawText,
      });
    });
  }
}

function renderActivities() {
  const listHtml = state.activities
    .map(
      (a) => `
      <div class="activity-item ${a.completed ? 'done' : ''}">
        <div>
          <span class="pill">${escapeHtml(a.type)}</span>
          <strong style="margin-left:6px">${escapeHtml(a.summary)}</strong>
          <div style="font-size:12px;color:var(--text-muted);margin-top:4px">
            ${escapeHtml(a.deal_title || '')} ${a.contact_name ? `· ${escapeHtml(a.contact_name)}` : ''} ${a.due_date ? `· Due ${escapeHtml(a.due_date)}` : ''}
          </div>
          ${a.details ? `<div style="font-size:12.5px;margin-top:4px">${escapeHtml(a.details)}</div>` : ''}
        </div>
        <div style="display:flex;gap:6px;align-items:flex-start">
          <button class="btn-ghost btn-sm" data-toggle-act="${a.id}" type="button">${a.completed ? 'Undo' : 'Done'}</button>
          <button class="btn-danger btn-sm" data-del-act="${a.id}" type="button">✕</button>
        </div>
      </div>
    `
    )
    .join('');

  $('#contentArea').innerHTML = `
    <div class="panel">
      ${listHtml || '<p style="color:var(--text-muted)">No activities logged yet.</p>'}
    </div>
  `;

  document.querySelectorAll('[data-toggle-act]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/activities/${btn.dataset.toggleAct}/toggle`, { method: 'POST' });
      refreshAll();
    });
  });
  document.querySelectorAll('[data-del-act]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await api(`/api/activities/${btn.dataset.delAct}`, { method: 'DELETE' });
      refreshAll();
    });
  });
}

function populateStageOptions(pipelineKey, selectedStage) {
  const select = $('#dealStageSelect');
  const pipe = state.pipelines[pipelineKey] || state.pipelines.sales;
  if (!pipe) return;
  select.innerHTML = pipe.stages
    .map((s) => `<option value="${s.id}" ${s.id === selectedStage ? 'selected' : ''}>${escapeHtml(s.label)} (${s.probability}%)</option>`)
    .join('');
}

function populateContactOptions(selectedId) {
  const select = $('#dealContactSelect');
  select.innerHTML =
    '<option value="">— None —</option>' +
    state.contacts
      .map(
        (c) =>
          `<option value="${c.id}" ${String(c.id) === String(selectedId || '') ? 'selected' : ''}>${escapeHtml(c.name)}${c.company ? ` (${escapeHtml(c.company)})` : ''}</option>`
      )
      .join('');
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
  state.activeDealId = dealId;
  const { deal } = await api(`/api/deals/${dealId}`);
  $('#drawerPipelinePill').textContent = deal.pipeline === 'fundraising' ? 'Investor IR' : 'Sales';
  $('#drawerTitle').textContent = deal.title;

  const actsHtml = (deal.activities || [])
    .map(
      (a) => `
      <div class="activity-item ${a.completed ? 'done' : ''}">
        <div>
          <span class="pill">${escapeHtml(a.type)}</span>
          <strong style="margin-left:6px">${escapeHtml(a.summary)}</strong>
          ${a.details ? `<div style="font-size:12px;color:var(--text-muted);margin-top:4px">${escapeHtml(a.details)}</div>` : ''}
        </div>
        <button class="btn-ghost btn-sm" data-drawer-toggle-act="${a.id}" type="button">${a.completed ? 'Undo' : 'Done'}</button>
      </div>
    `
    )
    .join('');

  $('#drawerBody').innerHTML = `
    <div class="meta-grid">
      <div class="meta-item"><span>Value</span><strong>${formatMoney(deal.value, deal.currency)}</strong></div>
      <div class="meta-item"><span>Stage / Prob</span><strong>${escapeHtml(deal.stage)} (${deal.probability}%)</strong></div>
      <div class="meta-item"><span>Company</span><strong>${escapeHtml(deal.company || '—')}</strong></div>
      <div class="meta-item"><span>Contact</span><strong>${escapeHtml(deal.contact_name || '—')}</strong></div>
      <div class="meta-item" style="grid-column:span 2"><span>Next Action</span><strong>${escapeHtml(deal.next_action || '—')} ${deal.next_action_date ? `(${escapeHtml(deal.next_action_date)})` : ''}</strong></div>
      <div class="meta-item" style="grid-column:span 2"><span>Notes</span><div>${escapeHtml(deal.notes || '—')}</div></div>
    </div>

    <div class="drawer-section">
      <h3>Follow-up Email Assistant</h3>
      <button class="btn-secondary btn-sm" id="draftFollowupBtn" type="button">✨ Draft Follow-up Email</button>
      <div id="followupDraftContainer"></div>
    </div>

    <div class="drawer-section">
      <h3>Log Activity</h3>
      <form id="drawerActivityForm" class="form-grid">
        <label class="field">
          <span>Type</span>
          <select name="type">
            <option value="note">Note</option>
            <option value="call">Call</option>
            <option value="email">Email</option>
            <option value="meeting">Meeting</option>
          </select>
        </label>
        <label class="field">
          <span>Due Date</span>
          <input type="date" name="due_date" />
        </label>
        <label class="field span-2">
          <span>Summary *</span>
          <input type="text" name="summary" required placeholder="e.g. Sent updated pitch deck" />
        </label>
        <div class="span-2">
          <button class="btn-primary btn-sm" type="submit">Add Activity</button>
        </div>
      </form>
    </div>

    <div class="drawer-section">
      <h3>Timeline (${(deal.activities || []).length})</h3>
      ${actsHtml || '<p style="color:var(--text-muted);font-size:12.5px">No activities yet.</p>'}
    </div>
  `;

  $('#drawerEditBtn').onclick = () => {
    $('#dealDrawer').classList.add('hidden');
    openDealModal(deal);
  };
  $('#drawerDeleteBtn').onclick = async () => {
    await api(`/api/deals/${deal.id}`, { method: 'DELETE' });
    $('#dealDrawer').classList.add('hidden');
    showToast('Deal deleted');
    refreshAll();
  };
  $('#draftFollowupBtn').onclick = async () => {
    const btn = $('#draftFollowupBtn');
    btn.disabled = true;
    btn.textContent = 'Drafting...';
    try {
      const { draft } = await api(`/api/deals/${deal.id}/draft-followup`, { method: 'POST' });
      $('#followupDraftContainer').innerHTML = `
        <div class="draft-box"><strong>Subject:</strong> ${escapeHtml(draft.subject)}\n\n${escapeHtml(draft.body)}</div>
        <div style="margin-top:8px;display:flex;justify-content:space-between;align-items:center">
          <span style="font-size:11px;color:var(--text-muted)">Generated via ${escapeHtml(draft.mode)}</span>
          <button class="btn-ghost btn-sm" id="copyDraftBtn" type="button">Copy Email</button>
        </div>
      `;
      $('#copyDraftBtn').onclick = () => {
        navigator.clipboard?.writeText(`Subject: ${draft.subject}\n\n${draft.body}`);
        showToast('Copied follow-up draft');
      };
    } finally {
      btn.disabled = false;
      btn.textContent = '✨ Draft Follow-up Email';
    }
  };
  $('#drawerActivityForm').onsubmit = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    await api('/api/activities', {
      method: 'POST',
      body: JSON.stringify({
        deal_id: deal.id,
        contact_id: deal.contact_id,
        type: fd.get('type'),
        summary: fd.get('summary'),
        due_date: fd.get('due_date'),
      }),
    });
    showToast('Activity logged');
    await openDealDrawer(deal.id);
    await refreshAll();
  };
  document.querySelectorAll('[data-drawer-toggle-act]').forEach((btn) => {
    btn.onclick = async () => {
      await api(`/api/activities/${btn.dataset.drawerToggleAct}/toggle`, { method: 'POST' });
      await openDealDrawer(deal.id);
      await refreshAll();
    };
  });

  $('#dealDrawer').classList.remove('hidden');
}

// Global Event Listeners
document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach((n) => n.classList.remove('active'));
    btn.classList.add('active');
    state.view = btn.dataset.view;
    renderKpis();
    renderContent();
  });
});

$('#newDealBtn').addEventListener('click', () => openDealModal());
$('#newContactBtn').addEventListener('click', () => openContactModal());
$('#dealPipelineSelect').addEventListener('change', (e) => populateStageOptions(e.target.value));

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => $(`#${btn.dataset.closeModal}`).classList.add('hidden'));
});
$('#drawerCloseBtn').addEventListener('click', () => $('#dealDrawer').classList.add('hidden'));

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
  renderContent();
});

$('#themeToggleBtn').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('crm_theme', state.theme);
  applyThemeAndLang();
});

applyThemeAndLang();
refreshAll().catch((err) => showToast(err.message));
