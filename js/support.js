/* =========================================================
   SELERIA FARM — SUPPORT CENTER CLIENT SCRIPT
========================================================= */

const API_BASE_URL = '/api';

const TYPE_LABELS = {
  ALL: '전체',
  ETC: '기타',
  RECOVERY: '복구',
  EVENT: '이벤트',
  NOTICE: '공지',
  BUG: '버그',
  CASH: '캐시'
};

const STATUS_LABELS = {
  UNASSIGNED: '미처리',
  IN_PROGRESS: '처리중',
  ARCHIVED: '처리완료'
};

let currentUser = null;
let inquiries = [];
let selectedType = 'ALL';
let selectedInquiryId = null;

const el = {
  themeToggle: document.getElementById('themeToggle'),
  supportUserSubtitle: document.getElementById('supportUserSubtitle'),
  supportTabs: document.querySelectorAll('#supportTabs .support-tab-btn'),
  tabArchiveBtn: document.getElementById('tabArchiveBtn'),
  tabStatsBtn: document.getElementById('tabStatsBtn'),

  panelInquiries: document.getElementById('panelInquiries'),
  panelWrite: document.getElementById('panelWrite'),
  panelArchive: document.getElementById('panelArchive'),
  panelStats: document.getElementById('panelStats'),

  typeFilterRow: document.querySelectorAll('#typeFilterRow button'),
  ticketListContainer: document.getElementById('ticketListContainer'),
  ticketDetailContainer: document.getElementById('ticketDetailContainer'),

  newInquiryForm: document.getElementById('newInquiryForm'),
  inquiryTypeSelect: document.getElementById('inquiryTypeSelect'),
  inquiryContentInput: document.getElementById('inquiryContentInput'),
  writeInquiryMessage: document.getElementById('writeInquiryMessage'),
  submitInquiryBtn: document.getElementById('submitInquiryBtn'),

  archiveListContainer: document.getElementById('archiveListContainer'),
  statsMonthInput: document.getElementById('statsMonthInput'),
  statsGridContainer: document.getElementById('statsGridContainer')
};

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  bindEvents();
  await initSessionAndRoute();
});

function initTheme() {
  const savedTheme = localStorage.getItem('seleria_theme') || 'dark';
  document.body.setAttribute('data-theme', savedTheme);
  if (el.themeToggle) {
    el.themeToggle.textContent = savedTheme === 'dark' ? '☼' : '☾';
  }
}

async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    }
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    throw new Error(data.error || data.message || '요청 처리 중 오류가 발생했습니다.');
  }
  return data;
}

function bindEvents() {
  el.themeToggle?.addEventListener('click', () => {
    const next = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    localStorage.setItem('seleria_theme', next);
    el.themeToggle.textContent = next === 'dark' ? '☼' : '☾';
  });

  el.supportTabs.forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el.typeFilterRow.forEach((btn) => {
    btn.addEventListener('click', () => {
      el.typeFilterRow.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedType = btn.dataset.type || 'ALL';
      renderTicketList();
    });
  });

  el.newInquiryForm?.addEventListener('submit', handleCreateInquiry);

  el.statsMonthInput?.addEventListener('change', () => {
    loadMonthlyStats(el.statsMonthInput.value);
  });
}

async function initSessionAndRoute() {
  try {
    const me = await apiRequest('/me', { method: 'GET' });
    currentUser = me.loggedIn ? me.user : null;
  } catch {
    currentUser = null;
  }

  if (!currentUser) {
    el.supportUserSubtitle.innerHTML =
      '고객센터 이용을 위해 로그인이 필요합니다. <a href="/index.html" style="color:var(--accent);text-decoration:underline;">메인 페이지에서 로그인하기</a>';
    el.ticketListContainer.innerHTML = '<div class="empty-state">로그인 후 이용 가능합니다.</div>';
    el.submitInquiryBtn.disabled = true;
    return;
  }

  el.supportUserSubtitle.textContent = `${currentUser.nickname} (${currentUser.username}) · 등급: ${currentUser.roleName}`;

  if (currentUser.canViewArchive) {
    el.tabArchiveBtn.hidden = false;
  }
  if (currentUser.canViewStats) {
    el.tabStatsBtn.hidden = false;
  }

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  if (el.statsMonthInput) el.statsMonthInput.value = ym;

  const params = new URLSearchParams(window.location.search);
  const mode = params.get('mode');
  const tab = params.get('tab');
  const inquiryId = params.get('inquiryId');

  await loadInquiries();

  if (mode === 'write') {
    switchTab('write');
  } else if (tab === 'archive' && currentUser.canViewArchive) {
    switchTab('archive');
  } else if (tab === 'stats' && currentUser.canViewStats) {
    switchTab('stats');
  } else {
    switchTab('inquiries');
    if (inquiryId) {
      await openInquiryDetail(inquiryId);
    }
  }
}

function switchTab(tabName) {
  el.supportTabs.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  el.panelInquiries.hidden = tabName !== 'inquiries';
  el.panelWrite.hidden = tabName !== 'write';
  el.panelArchive.hidden = tabName !== 'archive';
  el.panelStats.hidden = tabName !== 'stats';

  if (tabName === 'inquiries') {
    loadInquiries();
  } else if (tabName === 'archive') {
    loadArchiveInquiries();
  } else if (tabName === 'stats') {
    loadMonthlyStats(el.statsMonthInput.value);
  }
}

function formatInquiryTitle(item) {
  const typeText = TYPE_LABELS[item.inquiryType] || item.inquiryType;
  let title = `[${typeText}] - ${item.authorGamertag}님의 문의입니다.`;
  if (item.handlingMode === 'CO_HANDLE' && item.primaryHandlerName && item.gmHandlerName) {
    title += ` < 담당자 : ${item.primaryHandlerName}, ${item.gmHandlerName} >`;
  } else if (item.primaryHandlerName) {
    title += ` < 담당자 : ${item.primaryHandlerName} >`;
  } else if (item.gmHandlerName) {
    title += ` < 담당자 : ${item.gmHandlerName} >`;
  }
  return title;
}

async function loadInquiries() {
  if (!currentUser) return;
  try {
    const data = await apiRequest('/inquiries', { method: 'GET' });
    inquiries = Array.isArray(data.inquiries) ? data.inquiries : [];
    renderTicketList();
  } catch (err) {
    el.ticketListContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

function renderTicketList() {
  const filtered = inquiries.filter((item) => {
    if (selectedType === 'ALL') return true;
    return item.inquiryType === selectedType;
  });

  if (filtered.length === 0) {
    el.ticketListContainer.innerHTML = '<div class="empty-state">표시할 문의가 없습니다.</div>';
    return;
  }

  el.ticketListContainer.innerHTML = filtered
    .map((item) => {
      const isActive = item.id === selectedInquiryId ? 'active' : '';
      return `
        <div class="ticket-card ${isActive}" data-id="${escapeHtml(item.id)}">
          <div class="ticket-card-top">
            <span class="ticket-type-badge">${escapeHtml(TYPE_LABELS[item.inquiryType] || item.inquiryType)}</span>
            <span class="ticket-status-badge">${escapeHtml(STATUS_LABELS[item.status] || item.status)}</span>
          </div>
          <div class="ticket-card-title">${escapeHtml(formatInquiryTitle(item))}</div>
          <span class="ticket-card-date">${formatDateTime(item.createdAt)}</span>
        </div>
      `;
    })
    .join('');

  el.ticketListContainer.querySelectorAll('.ticket-card').forEach((card) => {
    card.addEventListener('click', () => openInquiryDetail(card.dataset.id));
  });
}

async function openInquiryDetail(inquiryId) {
  selectedInquiryId = inquiryId;
  renderTicketList();
  el.ticketDetailContainer.innerHTML = '<div class="empty-state">문의 상세 내역을 불러오는 중...</div>';

  try {
    const data = await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}`, { method: 'GET' });
    const item = data.inquiry;
    const messages = Array.isArray(data.messages) ? data.messages : [];
    const role = (currentUser.role || 'USER').toUpperCase();
    const isStaff = role === 'MANAGER' || role === 'GM';

    const staffBarHtml = isStaff && item.status !== 'ARCHIVED'
      ? `
        <div class="staff-control-bar">
          <div style="font-size:0.78rem;color:var(--text-sub);">
            처리 방식: <strong>${item.handlingMode === 'CO_HANDLE' ? '공동 처리' : '단독 처리'}</strong>
          </div>
          <div class="staff-control-actions">
            <button type="button" class="mini-action-btn" id="assignSoloBtn">단독 처리 배정</button>
            <button type="button" class="mini-action-btn" id="assignCoBtn">공동 처리 배정</button>
            <button type="button" class="mini-action-btn complete-btn" id="completeInquiryBtn">처리 완료 (아카이브 이관)</button>
          </div>
        </div>
      `
      : '';

    const messagesHtml = messages.length === 0
      ? '<div class="empty-state" style="padding:1.25rem;margin-bottom:1rem;">아직 등록된 답변이 없습니다.</div>'
      : `<div class="thread-list">${messages.map((m) => `
          <div class="thread-msg ${m.senderRole !== 'USER' && m.senderRole !== 'GUIDE' ? 'is-staff' : ''}">
            <div class="thread-msg-head">
              <strong>${escapeHtml(m.senderNickname)} (${escapeHtml(m.senderRole)})</strong>
              <span>${formatDateTime(m.createdAt)}</span>
            </div>
            <div class="thread-msg-body
