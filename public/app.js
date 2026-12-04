import { formatKrw, getTodayStr, mount } from './design-system/dom.js';
import { Badge, StatCard, showToast } from './design-system/components/index.js';
import { api } from './features/api.js';
import { ReservationsView } from './features/reservations/ReservationsView.js';
import { renderReservationDrawer } from './features/reservations/ReservationDrawer.js';
import { CustomersView } from './features/customers/CustomersView.js';
import { renderCustomerDrawer } from './features/customers/CustomerDrawer.js';
import { DesignSystemView } from './features/showcase/DesignSystemView.js';

const VIEW_META = {
  reservations: {
    title: '예약 관리',
    subtitle: '오늘 예약과 이번 주 일정을 한눈에 확인하고 상태를 빠르게 변경하세요.',
  },
  customers: {
    title: '고객 관리',
    subtitle: '고객 연락처, 등급, 누적 방문 기록과 상담 메모를 깔끔하게 관리합니다.',
  },
  uikit: {
    title: 'Seed UI — 디자인 시스템',
    subtitle: 'startup-crm을 구성하는 웜 코랄 오렌지 토큰과 제로 의존성 UI 컴포넌트입니다.',
  },
};

const state = {
  view: 'reservations',
  theme: localStorage.getItem('crm_theme') || 'light',
  search: '',
  resRange: 'upcoming',
  resStatus: '',
  resDate: '',
  customerGrade: '',
  dashboard: null,
  reservations: [],
  customers: [],
};

const $ = (sel) => document.querySelector(sel);

function applyShellMeta() {
  document.documentElement.dataset.theme = state.theme;
  $('#themeToggleBtn').textContent = state.theme === 'dark' ? '라이트 모드' : '다크 모드';
  const meta = VIEW_META[state.view] || VIEW_META.reservations;
  $('#pageTitle').textContent = meta.title;
  $('#pageSubtitle').textContent = meta.subtitle;
}

async function refreshAll() {
  const resParams = new URLSearchParams();
  if (state.search) resParams.set('q', state.search);
  if (state.resStatus) resParams.set('status', state.resStatus);
  if (state.resDate) resParams.set('date', state.resDate);
  else if (state.resRange) resParams.set('range', state.resRange);

  const custParams = new URLSearchParams();
  if (state.search) custParams.set('q', state.search);
  if (state.customerGrade) custParams.set('grade', state.customerGrade);

  const [health, dash, resData, custData] = await Promise.all([
    api('/api/health'),
    api('/api/dashboard'),
    api(`/api/reservations?${resParams.toString()}`),
    api(`/api/customers?${custParams.toString()}`),
  ]);

  state.dashboard = dash;
  state.reservations = resData.reservations;
  state.customers = custData.customers;

  mount(
    $('#aiStatusSlot'),
    Badge({
      label: health.aiEnabled ? 'Claude 문자 생성 연동됨' : '로컬 오프라인 모드',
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

  mount(
    kpiGrid,
    StatCard({
      label: '오늘 예약',
      value: `${d.todayCount}건`,
      sub: `확정·완료 ${d.todayConfirmed}건`,
    }),
    StatCard({
      label: '이번 주 예정',
      value: `${d.weekUpcoming}건`,
      sub: d.pendingCount > 0 ? `확정 대기 ${d.pendingCount}건` : '대기 중인 예약 없음',
      tone: d.pendingCount > 0 ? 'danger' : 'default',
    }),
    StatCard({
      label: '확정·완료 매출',
      value: formatKrw(d.expectedRevenue),
      sub: '전체 확정 + 방문 완료 합계',
    }),
    StatCard({
      label: '등록 고객',
      value: `${d.totalCustomers}명`,
      sub: `단골·VIP ${d.vipCount}명`,
    })
  );
}

function renderView() {
  applyShellMeta();
  const root = $('#contentArea');

  if (state.view === 'reservations') {
    mount(
      root,
      ReservationsView({
        reservations: state.reservations,
        range: state.resRange,
        status: state.resStatus,
        dateFilter: state.resDate,
        onRangeChange: (val) => {
          state.resRange = val;
          refreshAll();
        },
        onStatusChange: (val) => {
          state.resStatus = val;
          refreshAll();
        },
        onDateChange: (val) => {
          state.resDate = val;
          refreshAll();
        },
        onNewReservation: () => openReservationModal(),
        onOpenReservation: openReservationDrawer,
        onQuickStatus: async (id, nextStatus) => {
          await api(`/api/reservations/${id}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: nextStatus }),
          });
          showToast(nextStatus === 'confirmed' ? '예약을 확정했습니다' : '방문 완료 처리했습니다');
          refreshAll();
        },
      })
    );
    return;
  }

  if (state.view === 'customers') {
    mount(
      root,
      CustomersView({
        customers: state.customers,
        grade: state.customerGrade,
        onGradeChange: (val) => {
          state.customerGrade = val;
          refreshAll();
        },
        onNewCustomer: () => openCustomerModal(),
        onOpenCustomer: openCustomerDrawer,
        onQuickReserve: (customer) =>
          openReservationModal({
            customer_id: customer.id,
            customer_name: customer.name,
            customer_phone: customer.phone,
          }),
      })
    );
    return;
  }

  if (state.view === 'uikit') {
    mount(root, DesignSystemView());
  }
}

function populateCustomerSelect(selectedId) {
  const select = $('#resCustomerSelect');
  const blank = document.createElement('option');
  blank.value = '';
  blank.textContent = '— 신규 고객 직접 입력 —';
  select.replaceChildren(
    blank,
    ...state.customers.map((c) => {
      const opt = document.createElement('option');
      opt.value = String(c.id);
      opt.textContent = c.phone ? `${c.name} (${c.phone})` : c.name;
      opt.selected = String(c.id) === String(selectedId || '');
      return opt;
    })
  );
}

function openReservationModal(reservation = null) {
  const form = $('#reservationForm');
  form.reset();
  $('#reservationModalTitle').textContent = reservation?.id ? '예약 수정' : '새 예약 등록';
  populateCustomerSelect(reservation?.customer_id);
  form.elements.id.value = reservation?.id || '';
  form.elements.customer_name.value = reservation?.customer_name || '';
  form.elements.customer_phone.value = reservation?.customer_phone || '';
  form.elements.service_name.value = reservation?.service_name || '';
  form.elements.reservation_date.value = reservation?.reservation_date || getTodayStr();
  form.elements.reservation_time.value = reservation?.reservation_time || '10:00';
  form.elements.duration_min.value = reservation?.duration_min ?? 60;
  form.elements.price.value = reservation?.price ?? 0;
  form.elements.status.value = reservation?.status || 'confirmed';
  form.elements.staff.value = reservation?.staff || '';
  form.elements.memo.value = reservation?.memo || '';
  $('#reservationModal').classList.remove('hidden');
}

function openCustomerModal(customer = null) {
  const form = $('#customerForm');
  form.reset();
  $('#customerModalTitle').textContent = customer?.id ? '고객 정보 수정' : '새 고객 등록';
  form.elements.id.value = customer?.id || '';
  form.elements.name.value = customer?.name || '';
  form.elements.phone.value = customer?.phone || '';
  form.elements.email.value = customer?.email || '';
  form.elements.grade.value = customer?.grade || 'new';
  form.elements.tags.value = customer?.tags || '';
  form.elements.memo.value = customer?.memo || '';
  $('#customerModal').classList.remove('hidden');
}

async function openReservationDrawer(id) {
  const { reservation } = await api(`/api/reservations/${id}`);
  const backdropEl = $('#detailDrawer');
  renderReservationDrawer({
    backdropEl,
    reservation,
    onClose: () => backdropEl.classList.add('hidden'),
    onEdit: (target) => {
      backdropEl.classList.add('hidden');
      openReservationModal(target);
    },
    onDelete: async (resId) => {
      await api(`/api/reservations/${resId}`, { method: 'DELETE' });
      backdropEl.classList.add('hidden');
      showToast('예약을 삭제했습니다');
      refreshAll();
    },
    onChangeStatus: async (resId, nextStatus) => {
      await api(`/api/reservations/${resId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast('예약 상태를 변경했습니다');
      await openReservationDrawer(resId);
      await refreshAll();
    },
    onGenerateMessage: async (resId) => {
      const { draft } = await api(`/api/reservations/${resId}/message`, { method: 'POST' });
      return draft;
    },
    onOpenCustomer: (customerId) => openCustomerDrawer(customerId),
  });
}

async function openCustomerDrawer(id) {
  const { customer } = await api(`/api/customers/${id}`);
  const backdropEl = $('#detailDrawer');
  renderCustomerDrawer({
    backdropEl,
    customer,
    onClose: () => backdropEl.classList.add('hidden'),
    onEdit: (target) => {
      backdropEl.classList.add('hidden');
      openCustomerModal(target);
    },
    onDelete: async (custId) => {
      await api(`/api/customers/${custId}`, { method: 'DELETE' });
      backdropEl.classList.add('hidden');
      showToast('고객을 삭제했습니다');
      refreshAll();
    },
    onNewReservationForCustomer: (cust) => {
      backdropEl.classList.add('hidden');
      openReservationModal({
        customer_id: cust.id,
        customer_name: cust.name,
        customer_phone: cust.phone,
      });
    },
    onOpenReservation: (resId) => openReservationDrawer(resId),
    onAddNote: async (custId, payload) => {
      await api(`/api/customers/${custId}/notes`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      showToast('메모를 저장했습니다');
      await openCustomerDrawer(custId);
    },
    onDeleteNote: async (noteId, custId) => {
      await api(`/api/notes/${noteId}`, { method: 'DELETE' });
      showToast('메모를 삭제했습니다');
      await openCustomerDrawer(custId);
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

$('#newReservationBtn').addEventListener('click', () => openReservationModal());
$('#newCustomerBtn').addEventListener('click', () => openCustomerModal());

$('#resCustomerSelect').addEventListener('change', (e) => {
  const selected = state.customers.find((c) => String(c.id) === e.target.value);
  const form = $('#reservationForm');
  if (selected) {
    form.elements.customer_name.value = selected.name || '';
    form.elements.customer_phone.value = selected.phone || '';
  }
});

document.querySelectorAll('[data-close-modal]').forEach((btn) => {
  btn.addEventListener('click', () => $(`#${btn.dataset.closeModal}`).classList.add('hidden'));
});

['reservationModal', 'customerModal', 'detailDrawer'].forEach((id) => {
  const elNode = $(`#${id}`);
  elNode.addEventListener('click', (e) => {
    if (e.target === elNode) elNode.classList.add('hidden');
  });
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    ['reservationModal', 'customerModal', 'detailDrawer'].forEach((id) => $(`#${id}`).classList.add('hidden'));
  }
});

$('#reservationForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const id = fd.get('id');
  const payload = Object.fromEntries(fd.entries());
  delete payload.id;
  try {
    if (id) {
      await api(`/api/reservations/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('예약을 수정했습니다');
    } else {
      await api('/api/reservations', { method: 'POST', body: JSON.stringify(payload) });
      showToast('새 예약을 등록했습니다');
    }
    $('#reservationModal').classList.add('hidden');
    await refreshAll();
  } catch (err) {
    showToast(err.message);
  }
});

$('#customerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const id = fd.get('id');
  const payload = Object.fromEntries(fd.entries());
  delete payload.id;
  try {
    if (id) {
      await api(`/api/customers/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
      showToast('고객 정보를 수정했습니다');
    } else {
      await api('/api/customers', { method: 'POST', body: JSON.stringify(payload) });
      showToast('새 고객을 등록했습니다');
    }
    $('#customerModal').classList.add('hidden');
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

$('#themeToggleBtn').addEventListener('click', () => {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('crm_theme', state.theme);
  applyShellMeta();
});

applyShellMeta();
refreshAll().catch((err) => showToast(err.message));
