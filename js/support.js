/* =========================================================
   SELERIA FARM — SUPPORT CENTER CLIENT SCRIPT (FULL + R2)
========================================================= */

const API_BASE_URL = '/api';
const MAX_UPLOAD_FILES = 5;
const MAX_FILE_SIZE_MB = 5;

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

// R2 업로드 완료된 첨부파일 URL 목록 상태
let newInquiryAttachments = [];
let chatAttachments = [];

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
  injectNewInquiryAttachmentUI();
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
  const isFormData = options.body instanceof FormData;
  const headers = isFormData
    ? { ...(options.headers || {}) }
    : { 'Content-Type': 'application/json', ...(options.headers || {}) };

  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers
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

/* =========================
   R2 IMAGE UPLOAD HELPER
========================= */
function injectNewInquiryAttachmentUI() {
  if (!el.newInquiryForm || !el.submitInquiryBtn) return;
  if (document.getElementById('newInquiryAttachWrapper')) return;

  const wrapper = document.createElement('div');
  wrapper.id = 'newInquiryAttachWrapper';
  wrapper.style.marginTop = '1rem';
  wrapper.innerHTML = `
    <label style="display:block;font-size:0.82rem;color:var(--text-sub);margin-bottom:6px;">
      사진 첨부 (선택 · 최대 ${MAX_UPLOAD_FILES}장, 장당 ${MAX_FILE_SIZE_MB}MB 이하)
    </label>
    <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
      <input type="file" id="newInquiryFileInput" accept="image/*" multiple style="display:none;" />
      <button type="button" id="newInquirySelectFileBtn" class="mini-action-btn" style="padding:7px 14px;border-radius:6px;border:1px solid var(--card-border);background:var(--surface-elevated);color:var(--accent);font-size:0.8rem;">
        + 이미지 첨부하기
      </button>
      <span id="newInquiryUploadStatus" style="font-size:0.76rem;color:var(--text-muted);"></span>
    </div>
    <div id="newInquiryPreviewList" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;"></div>
  `;

  el.newInquiryForm.insertBefore(wrapper, el.submitInquiryBtn);

  const fileInput = document.getElementById('newInquiryFileInput');
  const selectBtn = document.getElementById('newInquirySelectFileBtn');
  const statusEl = document.getElementById('newInquiryUploadStatus');
  const previewEl = document.getElementById('newInquiryPreviewList');

  selectBtn.addEventListener('click', () => fileInput.click());
  fileInput.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    fileInput.value = '';
    if (files.length === 0) return;

    await uploadImagesToR2(files, newInquiryAttachments, statusEl, previewEl);
  });
}

async function uploadImagesToR2(files, targetArray, statusEl, previewEl) {
  if (targetArray.length + files.length > MAX_UPLOAD_FILES) {
    alert(`이미지는 최대 ${MAX_UPLOAD_FILES}장까지 첨부할 수 있습니다.`);
    return;
  }

  for (const file of files) {
    if (!file.type.startsWith('image/')) {
      alert(`이미지 파일만 업로드할 수 있습니다: ${file.name}`);
      continue;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      alert(`${MAX_FILE_SIZE_MB}MB 이하의 이미지만 업로드 가능합니다: ${file.name}`);
      continue;
    }

    try {
      if (statusEl) statusEl.textContent = `'${file.name}' 업로드 중...`;
      const formData = new FormData();
      formData.append('file', file);

      const res = await apiRequest('/upload/inquiry-image', {
        method: 'POST',
        body: formData
      });

      if (res.url) {
        targetArray.push({
          url: res.url,
          name: file.name
        });
      }
    } catch (err) {
      alert(`업로드 실패 (${file.name}): ${err.message}`);
    }
  }

  if (statusEl) {
    statusEl.textContent = targetArray.length > 0 ? `${targetArray.length}장 첨부됨` : '';
  }
  renderAttachmentPreviews(targetArray, previewEl, statusEl);
}

function renderAttachmentPreviews(targetArray, previewEl, statusEl) {
  if (!previewEl) return;
  if (targetArray.length === 0) {
    previewEl.innerHTML = '';
    return;
  }

  previewEl.innerHTML = targetArray
    .map(
      (item, idx) => `
      <div style="position:relative;width:72px;height:72px;border-radius:8px;overflow:hidden;border:1px solid var(--card-border);background:var(--surface-elevated);">
        <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.name || '첨부이미지')}" style="width:100%;height:100%;object-fit:cover;" />
        <button type="button" data-idx="${idx}" class="remove-attach-btn" title="삭제"
          style="position:absolute;top:2px;right:2px;width:20px;height:20px;border-radius:50%;border:0;background:rgba(0,0,0,0.72);color:#fff;font-size:12px;line-height:1;">
          ×
        </button>
      </div>
    `
    )
    .join('');

  previewEl.querySelectorAll('.remove-attach-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.idx);
      targetArray.splice(idx, 1);
      if (statusEl) {
        statusEl.textContent = targetArray.length > 0 ? `${targetArray.length}장 첨부됨` : '';
      }
      renderAttachmentPreviews(targetArray, previewEl, statusEl);
    });
  });
}

function renderMessageAttachmentsHtml(attachments) {
  if (!Array.isArray(attachments) || attachments.length === 0) return '';
  const imgs = attachments
    .map((att) => {
      const url = typeof att === 'string' ? att : att?.url;
      if (!url) return '';
      return `
        <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer"
           style="display:inline-block;width:110px;height:110px;border-radius:8px;overflow:hidden;border:1px solid var(--card-border);">
          <img src="${escapeHtml(url)}" alt="첨부 이미지" style="width:100%;height:100%;object-fit:cover;" loading="lazy" />
        </a>
      `;
    })
    .join('');

  return imgs
    ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">${imgs}</div>`
    : '';
}

/* =========================
   EVENTS & ROUTING
========================= */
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
    if (el.submitInquiryBtn) el.submitInquiryBtn.disabled = true;
    return;
  }

  el.supportUserSubtitle.textContent = `${currentUser.nickname} (${currentUser.username}) · 등급: ${currentUser.roleName}`;

  if (currentUser.canViewArchive && el.tabArchiveBtn) {
    el.tabArchiveBtn.hidden = false;
  }
  if (currentUser.canViewStats && el.tabStatsBtn) {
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

  if (el.panelInquiries) el.panelInquiries.hidden = tabName !== 'inquiries';
  if (el.panelWrite) el.panelWrite.hidden = tabName !== 'write';
  if (el.panelArchive) el.panelArchive.hidden = tabName !== 'archive';
  if (el.panelStats) el.panelStats.hidden = tabName !== 'stats';

  if (tabName === 'inquiries') {
    loadInquiries();
  } else if (tabName === 'archive') {
    loadArchiveInquiries();
  } else if (tabName === 'stats') {
    loadMonthlyStats(el.statsMonthInput?.value);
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

/* =========================
   INQUIRY LIST & DETAIL
========================= */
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
  chatAttachments = [];
  renderTicketList();
  el.ticketDetailContainer.innerHTML = '<div class="empty-state">문의 상세 내역을 불러오는 중...</div>';

  try {
    const [detailData, msgData] = await Promise.all([
      apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}`, { method: 'GET' }),
      apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/messages`, { method: 'GET' })
    ]);

    const item = detailData.inquiry;
    const messages = Array.isArray(msgData.messages) ? msgData.messages : [];
    const role = (currentUser.role || 'USER').toUpperCase();
    const isMaster = Boolean(currentUser.isMasterGM) || String(currentUser.username || '').toLowerCase() === 'hwarin1824';
    const isGM = role === 'GM' || isMaster;
    const isManager = role === 'MANAGER';
    const isStaff = isGM || isManager;

    const canClaim =
      isStaff &&
      item.status !== 'ARCHIVED' &&
      (!item.primaryHandlerId || (isGM && item.primaryHandlerId !== currentUser.id));

    const staffBarHtml =
      isStaff && item.status !== 'ARCHIVED'
        ? `
          <div class="staff-control-bar" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;padding:12px 14px;margin-bottom:14px;border-radius:10px;background:var(--surface-elevated);border:1px solid var(--card-border);">
            <div style="font-size:0.78rem;color:var(--text-sub);">
              현재 담당: <strong>${escapeHtml(item.primaryHandlerName || item.gmHandlerName || '미배정')}</strong>
            </div>
            <div class="staff-control-actions" style="display:flex;gap:8px;flex-wrap:wrap;">
              ${canClaim ? `<button type="button" class="mini-action-btn" id="claimInquiryBtn">담당하기</button>` : ''}
              ${isManager ? `<button type="button" class="mini-action-btn" id="callGmBtn">GM 호출</button>` : ''}
              ${isGM ? `<button type="button" class="mini-action-btn complete-btn" id="completeInquiryBtn">처리 완료 (기록지 이관)</button>` : ''}
              ${isMaster ? `<button type="button" class="mini-action-btn" id="deleteInquiryMasterBtn" style="border-color:var(--danger);color:var(--danger);">영구 삭제</button>` : ''}
            </div>
          </div>
        `
        : '';

    const messagesHtml =
      messages.length === 0
        ? '<div class="empty-state" style="padding:1.25rem;margin-bottom:1rem;">아직 등록된 답변이 없습니다.</div>'
        : `<div class="thread-list" style="display:flex;flex-direction:column;gap:10px;margin-bottom:1.25rem;">${messages
            .map((m) => {
              const isStaffMsg = m.senderRole !== 'USER' && m.senderRole !== 'GUIDE';
              return `
                <div class="thread-msg ${isStaffMsg ? 'is-staff' : ''}" style="padding:12px 14px;border-radius:10px;background:var(--surface-elevated);border:1px solid var(--card-border);">
                  <div class="thread-msg-head" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;font-size:0.76rem;">
                    <strong style="color:${isStaffMsg ? 'var(--accent)' : 'var(--text-main)'};">
                      ${escapeHtml(m.senderNickname)} (${escapeHtml(m.senderRole)})
                    </strong>
                    <span style="color:var(--text-muted);">${formatDateTime(m.createdAt)}</span>
                  </div>
                  <div class="thread-msg-body" style="font-size:0.86rem;color:var(--text-main);white-space:pre-wrap;word-break:break-word;">${escapeHtml(m.message || '')}</div>
                  ${renderMessageAttachmentsHtml(m.attachments)}
                </div>
              `;
            })
            .join('')}</div>`;

    const replyFormHtml =
      item.status !== 'ARCHIVED' && item.canSpeakChat
        ? `
          <form id="replyMessageForm" style="display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:1px solid var(--card-border);">
            <textarea id="replyMessageInput" rows="3" placeholder="추가 문의 내용 또는 답변을 입력하세요..."
              style="width:100%;padding:10px 12px;border-radius:8px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);font-size:0.86rem;resize:vertical;"></textarea>
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <div style="display:flex;align-items:center;gap:8px;">
                <input type="file" id="chatFileInput" accept="image/*" multiple style="display:none;" />
                <button type="button" id="chatSelectFileBtn" class="mini-action-btn"
                  style="padding:6px 12px;border-radius:6px;border:1px solid var(--card-border);background:var(--surface-elevated);color:var(--accent);font-size:0.76rem;">
                  + 사진 첨부
                </button>
                <span id="chatUploadStatus" style="font-size:0.74rem;color:var(--text-muted);"></span>
              </div>
              <button type="submit" id="sendReplyBtn" class="submit-button" style="margin-top:0;padding:0.55rem 1.4rem;font-size:0.8rem;">
                메시지 전송
              </button>
            </div>
            <div id="chatPreviewList" style="display:flex;gap:8px;flex-wrap:wrap;"></div>
          </form>
        `
        : `<div class="form-hint">현재 상태에서는 채팅을 입력할 수 없습니다.</div>`;

    el.ticketDetailContainer.innerHTML = `
      <div class="ticket-detail-head" style="padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--card-border);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="ticket-type-badge">${escapeHtml(TYPE_LABELS[item.inquiryType] || item.inquiryType)}</span>
          <span class="ticket-status-badge">${escapeHtml(STATUS_LABELS[item.status] || item.status)}</span>
        </div>
        <h3 style="font-size:1.05rem;color:var(--text-main);margin-bottom:4px;">${escapeHtml(formatInquiryTitle(item))}</h3>
        <small style="color:var(--text-muted);font-size:0.74rem;">접수일시: ${formatDateTime(item.createdAt)}</small>
      </div>
      ${staffBarHtml}
      ${messagesHtml}
      ${replyFormHtml}
    `;

    bindDetailActions(inquiryId);
  } catch (err) {
    el.ticketDetailContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

function bindDetailActions(inquiryId) {
  document.getElementById('deleteInquiryMasterBtn')?.addEventListener('click', async (e) => {
    if (!confirm('정말로 이 문의를 영구 삭제하시겠습니까?\n(채팅 내역과 첨부된 사진까지 모두 삭제되며 복구할 수 없습니다.)')) {
      return;
    }
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}`, {
        method: 'DELETE'
      });
      alert(res.message || '문의가 영구 삭제되었습니다.');
      selectedInquiryId = null;
      el.ticketDetailContainer.innerHTML = '<div class="empty-state">문의가 삭제되었습니다.</div>';
      await loadInquiries();
    } catch (err) {
      alert(err.message);
      btn.disabled = false;
    }
  });

  document.getElementById('callGmBtn')?.addEventListener('click', async (e) => {
    if (!confirm('모든 GM에게 지원 호출 알림을 전송하시겠습니까?')) return;
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/call-gm`, {
        method: 'POST'
      });
      alert(res.message || 'GM 호출 알림이 발송되었습니다.');
    } catch (err) {
      alert(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  document.getElementById('completeInquiryBtn')?.addEventListener('click', async (e) => {
    if (!confirm('이 문의를 처리 완료하고 GM 비공개 기록지로 이관하시겠습니까?')) return;
    const btn = e.currentTarget;
    btn.disabled = true;
    try {
      const res = await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/complete`, {
        method: 'POST'
      });
      alert(`${res.message}\n기록 번호: ${res.archiveNumber}`);
      selectedInquiryId = null;
      el.ticketDetailContainer.innerHTML = '<div class="empty-state">처리가 완료되어 비공개 기록지로 이관되었습니다.</div>';
      await loadInquiries();
    } catch (err) {
      alert(err.message);
      btn.disabled = false;
    }
  });

  const chatFileInput = document.getElementById('chatFileInput');
  const chatSelectFileBtn = document.getElementById('chatSelectFileBtn');
  const chatUploadStatus = document.getElementById('chatUploadStatus');
  const chatPreviewList = document.getElementById('chatPreviewList');

  chatSelectFileBtn?.addEventListener('click', () => chatFileInput?.click());
  chatFileInput?.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    chatFileInput.value = '';
    if (files.length === 0) return;
    await uploadImagesToR2(files, chatAttachments, chatUploadStatus, chatPreviewList);
  });

  document.getElementById('replyMessageForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('replyMessageInput');
    const sendBtn = document.getElementById('sendReplyBtn');
    const message = input.value.trim();

    if (!message && chatAttachments.length === 0) {
      alert('메시지 내용을 입력하거나 사진을 첨부해 주세요.');
      return;
    }

    sendBtn.disabled = true;
    try {
      await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/messages`, {
        method: 'POST',
        body: JSON.stringify({
          message,
          attachments: chatAttachments.map((a) => a.url)
        })
      });
      chatAttachments = [];
      await openInquiryDetail(inquiryId);
    } catch (err) {
      alert(err.message);
      sendBtn.disabled = false;
    }
  });
}

/* =========================
   CREATE NEW INQUIRY
========================= */
async function handleCreateInquiry(e) {
  e.preventDefault();
  if (!currentUser) return;

  const inquiryType = el.inquiryTypeSelect?.value || 'ETC';
  const content = el.inquiryContentInput?.value.trim() || '';

  if (!content) {
    setFormMessage(el.writeInquiryMessage, '문의 내용을 입력해 주세요.');
    return;
  }

  el.submitInquiryBtn.disabled = true;
  setFormMessage(el.writeInquiryMessage, '문의를 등록하는 중입니다...', 'info');

  try {
    const res = await apiRequest('/inquiries', {
      method: 'POST',
      body: JSON.stringify({
        inquiryType,
        content,
        attachments: newInquiryAttachments.map((a) => a.url)
      })
    });

    el.newInquiryForm.reset();
    newInquiryAttachments = [];
    const statusEl = document.getElementById('newInquiryUploadStatus');
    const previewEl = document.getElementById('newInquiryPreviewList');
    if (statusEl) statusEl.textContent = '';
    if (previewEl) previewEl.innerHTML = '';

    setFormMessage(el.writeInquiryMessage, '');
    switchTab('inquiries');
    if (res.inquiry?.id) {
      await openInquiryDetail(res.inquiry.id);
    }
  } catch (err) {
    setFormMessage(el.writeInquiryMessage, err.message);
  } finally {
    el.submitInquiryBtn.disabled = false;
  }
}

/* =========================
   GM ARCHIVE & MONTHLY STATS
========================= */
async function loadArchiveInquiries() {
  if (!el.archiveListContainer) return;
  el.archiveListContainer.innerHTML = '<div class="empty-state">비공개 기록지를 불러오는 중...</div>';

  try {
    const data = await apiRequest('/archives', { method: 'GET' });
    const list = Array.isArray(data.archives) ? data.archives : [];
    const canDelete =
      Boolean(data.canEditOrDelete) ||
      Boolean(currentUser?.isMasterGM) ||
      String(currentUser?.username || '').toLowerCase() === 'hwarin1824';

    if (list.length === 0) {
      el.archiveListContainer.innerHTML = '<div class="empty-state">보관된 비공개 기록지가 없습니다.</div>';
      return;
    }

    el.archiveListContainer.innerHTML = list
      .map(
        (item) => `
          <div class="ticket-card" style="cursor:default;">
            <div class="ticket-card-top">
              <span class="ticket-type-badge">${escapeHtml(item.archiveNumber)}</span>
              <span class="ticket-status-badge">${escapeHtml(item.inquiryTypeLabel)}</span>
            </div>
            <div class="ticket-card-title">${escapeHtml(item.title)}</div>
            <div style="font-size:0.78rem;color:var(--text-sub);margin-top:4px;">
              작성자: ${escapeHtml(item.authorGamertag)} · 완료자: ${escapeHtml(item.completedByName)}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;gap:8px;">
              <span class="ticket-card-date" style="margin-top:0;">완료일시: ${formatDateTime(item.completedAt)}</span>
              ${
                canDelete
                  ? `<button type="button" class="mini-action-btn delete-archive-btn" data-archive-no="${escapeHtml(item.archiveNumber)}"
                       style="padding:4px 10px;border-radius:6px;border:1px solid var(--danger);background:transparent;color:var(--danger);font-size:0.74rem;">
                       기록지 영구 삭제
                     </button>`
                  : ''
              }
            </div>
          </div>
        `
      )
      .join('');

    el.archiveListContainer.querySelectorAll('.delete-archive-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const archiveNo = btn.dataset.archiveNo;
        if (
          !confirm(
            `정말로 비공개 기록지 [${archiveNo}]를 영구 삭제하시겠습니까?\n(원본 문의, 채팅 내역, 첨부 이미지까지 모두 삭제되며 복구할 수 없습니다.)`
          )
        ) {
          return;
        }

        btn.disabled = true;
        try {
          const res = await apiRequest(`/archives/${encodeURIComponent(archiveNo)}`, {
            method: 'DELETE'
          });
          alert(res.message || '기록지가 영구 삭제되었습니다.');
          await loadArchiveInquiries();
        } catch (err) {
          alert(err.message);
          btn.disabled = false;
        }
      });
    });
  } catch (err) {
    el.archiveListContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}
async function loadMonthlyStats(yearMonth) {
  if (!el.statsGridContainer || !yearMonth) return;
  el.statsGridContainer.innerHTML = '<div class="empty-state">집계 데이터를 불러오는 중...</div>';

  try {
    const data = await apiRequest(`/stats/monthly?month=${encodeURIComponent(yearMonth)}`, {
      method: 'GET'
    });
    const items = Array.isArray(data.items) ? data.items : [];

    if (items.length === 0) {
      el.statsGridContainer.innerHTML = '<div class="empty-state">해당 월의 운영진 실적 데이터가 없습니다.</div>';
      return;
    }

    el.statsGridContainer.innerHTML = items
      .map(
        (op) => `
          <div class="content-card">
            <span>${escapeHtml(op.role)}</span>
            <h3>${escapeHtml(op.operatorName)}</h3>
            <p style="margin-bottom:8px;">(${escapeHtml(op.gamertag)})</p>
            <strong style="font-size:1.3rem;color:var(--accent);">${Number(op.handledCount || 0)}건</strong>
          </div>
        `
      )
      .join('');
  } catch (err) {
    el.statsGridContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

/* =========================
   UTILITIES
========================= */
function setFormMessage(target, text, type = 'error') {
  if (!target) return;
  target.textContent = text;
  target.dataset.type = type;
}

function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

