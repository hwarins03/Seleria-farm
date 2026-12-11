/* =========================================================
   SELERIA FARM — NOTICE & EVENT BOARD SCRIPT (js/board.js)
========================================================= */

const API_BASE_URL = '/api';
const BOARD_TYPE = document.body.dataset.boardType || 'notice';
const ENDPOINT_BASE = BOARD_TYPE === 'event' ? '/events' : '/notices';

let currentUser = null;
let posts = [];
let selectedCategory = 'ALL';
let selectedPostId = null;

const el = {
  themeToggle: document.getElementById('themeToggle'),
  boardUserSubtitle: document.getElementById('boardUserSubtitle'),
  tabListBtn: document.getElementById('tabListBtn'),
  tabWriteBtn: document.getElementById('tabWriteBtn'),
  panelList: document.getElementById('panelList'),
  panelWrite: document.getElementById('panelWrite'),
  categoryFilterRow: document.querySelectorAll('#categoryFilterRow button'),
  postListContainer: document.getElementById('postListContainer'),
  postDetailContainer: document.getElementById('postDetailContainer'),

  writeForm: document.getElementById('postWriteForm'),
  writeFormTitle: document.getElementById('writeFormTitle'),
  editPostIdInput: document.getElementById('editPostIdInput'),
  postCategorySelect: document.getElementById('postCategorySelect'),
  postTitleInput: document.getElementById('postTitleInput'),
  postScheduledInput: document.getElementById('postScheduledInput'),
  postContentInput: document.getElementById('postContentInput'),
  writeMessage: document.getElementById('writeMessage'),
  submitPostBtn: document.getElementById('submitPostBtn'),
  cancelEditBtn: document.getElementById('cancelEditBtn')
};

document.addEventListener('DOMContentLoaded', async () => {
  initTheme();
  bindEvents();
  await initSession();
  await loadPosts();
});

function initTheme() {
  const saved = localStorage.getItem('seleria_theme') || 'dark';
  document.body.setAttribute('data-theme', saved);
  if (el.themeToggle) el.themeToggle.textContent = saved === 'dark' ? '☼' : '☾';
}

async function apiRequest(endpoint, options = {}) {
  const res = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  let data = {};
  try { data = await res.json(); } catch { data = {}; }
  if (!res.ok) throw new Error(data.error || data.message || '요청 처리 중 오류가 발생했습니다.');
  return data;
}

function isStaff() {
  if (!currentUser) return false;
  const role = (currentUser.role || '').toUpperCase();
  return role === 'MANAGER' || role === 'GM' || Boolean(currentUser.isMasterGM);
}

function bindEvents() {
  el.themeToggle?.addEventListener('click', () => {
    const next = document.body.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    document.body.setAttribute('data-theme', next);
    localStorage.setItem('seleria_theme', next);
    el.themeToggle.textContent = next === 'dark' ? '☼' : '☾';
  });

  el.tabListBtn?.addEventListener('click', () => switchTab('list'));
  el.tabWriteBtn?.addEventListener('click', () => {
    resetWriteForm();
    switchTab('write');
  });

  el.categoryFilterRow.forEach((btn) => {
    btn.addEventListener('click', () => {
      el.categoryFilterRow.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      selectedCategory = btn.dataset.category || 'ALL';
      renderPostList();
    });
  });

  el.writeForm?.addEventListener('submit', handleSavePost);
  el.cancelEditBtn?.addEventListener('click', () => {
    resetWriteForm();
    switchTab('list');
  });
}

async function initSession() {
  try {
    const me = await apiRequest('/me', { method: 'GET' });
    currentUser = me.loggedIn ? me.user : null;
  } catch {
    currentUser = null;
  }

  if (currentUser) {
    el.boardUserSubtitle.textContent = `${currentUser.nickname} (${currentUser.username}) · 등급: ${currentUser.roleName}`;
    if (isStaff() && el.tabWriteBtn) {
      el.tabWriteBtn.hidden = false;
    }
  } else {
    el.boardUserSubtitle.innerHTML =
      '열람은 누구나 가능하며, 댓글 작성은 <a href="/index.html" style="color:var(--accent);text-decoration:underline;">로그인</a> 후 이용 가능합니다.';
  }
}

function switchTab(tab) {
  el.tabListBtn?.classList.toggle('active', tab === 'list');
  el.tabWriteBtn?.classList.toggle('active', tab === 'write');
  if (el.panelList) el.panelList.hidden = tab !== 'list';
  if (el.panelWrite) el.panelWrite.hidden = tab !== 'write';
}

async function loadPosts() {
  try {
    const data = await apiRequest(ENDPOINT_BASE, { method: 'GET' });
    posts = Array.isArray(data.posts) ? data.posts : [];
    renderPostList();
    if (selectedPostId && posts.some((p) => p.id === selectedPostId)) {
      await openPostDetail(selectedPostId);
    }
  } catch (err) {
    el.postListContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

function renderPostList() {
  const filtered = posts.filter((p) => selectedCategory === 'ALL' || p.category === selectedCategory);
  if (filtered.length === 0) {
    el.postListContainer.innerHTML = '<div class="empty-state">등록된 게시글이 없습니다.</div>';
    return;
  }

  el.postListContainer.innerHTML = filtered
    .map((item) => {
      const activeClass = item.id === selectedPostId ? 'active' : '';
      const schedBadge = item.isScheduled
        ? `<span style="padding:2px 8px;border-radius:999px;background:rgba(232,165,184,0.18);color:var(--danger);font-size:0.7rem;font-weight:700;">예약중 (${formatDateTime(item.scheduledAt)})</span>`
        : '';
      return `
        <div class="ticket-card ${activeClass}" data-id="${escapeHtml(item.id)}">
          <div class="ticket-card-top">
            <span class="ticket-type-badge">${escapeHtml(item.categoryLabel)}</span>
            ${schedBadge}
          </div>
          <div class="ticket-card-title">${escapeHtml(item.title)}</div>
          <span class="ticket-card-date">${escapeHtml(item.authorName)} · ${formatDateTime(item.publishedAt)}</span>
        </div>
      `;
    })
    .join('');

  el.postListContainer.querySelectorAll('.ticket-card').forEach((card) => {
    card.addEventListener('click', () => openPostDetail(card.dataset.id));
  });
}
async function openPostDetail(postId) {
  selectedPostId = postId;
  renderPostList();

  const post = posts.find((p) => p.id === postId);
  if (!post) return;

  el.postDetailContainer.innerHTML = '<div class="empty-state">게시글과 댓글을 불러오는 중...</div>';

  try {
    const commentData = await apiRequest(`${ENDPOINT_BASE}/${encodeURIComponent(postId)}/comments`, { method: 'GET' });
    const comments = Array.isArray(commentData.comments) ? commentData.comments : [];

    const staffButtonsHtml = isStaff()
      ? `
        <div style="display:flex;gap:8px;">
          <button type="button" id="editPostBtn" class="mini-action-btn" style="padding:5px 12px;border-radius:6px;border:1px solid var(--accent);background:transparent;color:var(--accent);font-size:0.76rem;">수정</button>
          <button type="button" id="deletePostBtn" class="mini-action-btn" style="padding:5px 12px;border-radius:6px;border:1px solid var(--danger);background:transparent;color:var(--danger);font-size:0.76rem;">삭제</button>
        </div>
      `
      : '';

    const commentsHtml = comments.length === 0
      ? '<div class="empty-state" style="padding:1.2rem;margin-bottom:1rem;">첫 번째 댓글을 남겨보세요.</div>'
      : `<div style="display:flex;flex-direction:column;gap:8px;margin-bottom:1rem;">${comments
          .map((c) => `
            <div style="padding:10px 14px;border-radius:8px;background:var(--surface-elevated);border:1px solid var(--card-border);">
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;margin-bottom:4px;">
                <strong style="color:var(--accent);">${escapeHtml(c.authorNickname)} (${escapeHtml(c.authorRole)})</strong>
                <div style="display:flex;align-items:center;gap:8px;">
                  <span style="color:var(--text-muted);">${formatDateTime(c.createdAt)}</span>
                  ${c.canDelete ? `<button type="button" class="del-comment-btn" data-cid="${escapeHtml(c.id)}" style="border:0;background:transparent;color:var(--danger);font-size:0.74rem;">삭제</button>` : ''}
                </div>
              </div>
              <div style="font-size:0.85rem;color:var(--text-main);white-space:pre-wrap;word-break:break-word;">${escapeHtml(c.content)}</div>
            </div>
          `)
          .join('')}</div>`;

    const commentFormHtml = currentUser
      ? `
        <form id="commentForm" style="display:flex;gap:8px;margin-top:8px;">
          <input type="text" id="commentInput" placeholder="댓글을 입력하세요 (USER는 삭제 불가 · GUIDE는 본인 댓글 삭제 가능)" maxlength="2000" required
            style="flex:1;padding:10px 12px;border-radius:8px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);font-size:0.84rem;" />
          <button type="submit" class="submit-button" style="margin-top:0;padding:0 18px;font-size:0.8rem;">등록</button>
        </form>
      `
      : '<div class="form-hint">댓글을 작성하려면 먼저 로그인해 주세요.</div>';

    const scheduledNotice = post.isScheduled ? ' (예약 대기중)' : '';

    el.postDetailContainer.innerHTML = `
      <div style="padding-bottom:14px;margin-bottom:14px;border-bottom:1px solid var(--card-border);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
          <span class="ticket-type-badge">${escapeHtml(post.categoryLabel)}</span>
          ${staffButtonsHtml}
        </div>
        <h3 style="font-size:1.2rem;color:var(--text-main);margin-bottom:6px;">${escapeHtml(post.title)}</h3>
        <small style="font-size:0.75rem;color:var(--text-muted);">
          작성자: ${escapeHtml(post.authorName)} · 게시일: ${formatDateTime(post.publishedAt)}${scheduledNotice}
        </small>
      </div>
      <div style="font-size:0.9rem;color:var(--text-sub);white-space:pre-wrap;word-break:break-word;line-height:1.8;min-height:140px;margin-bottom:2rem;">${escapeHtml(post.content)}</div>
      <div style="padding-top:1.25rem;border-top:1px solid var(--card-border);">
        <h4 style="font-size:0.88rem;color:var(--accent);margin-bottom:10px;">댓글 (${comments.length})</h4>
        ${commentsHtml}
        ${commentFormHtml}
      </div>
    `;

    bindDetailEvents(post);
  } catch (err) {
    el.postDetailContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

function bindDetailEvents(post) {
  document.getElementById('editPostBtn')?.addEventListener('click', () => {
    el.writeFormTitle.textContent = '게시글 수정';
    el.editPostIdInput.value = post.id;
    el.postCategorySelect.value = post.category;
    el.postTitleInput.value = post.title;
    el.postContentInput.value = post.content;
    if (post.scheduledAt && el.postScheduledInput) {
      const localDt = new Date(new Date(post.scheduledAt).getTime() + 9 * 60 * 60 * 1000).toISOString().slice(0, 16);
      el.postScheduledInput.value = localDt;
    } else if (el.postScheduledInput) {
      el.postScheduledInput.value = '';
    }
    el.submitPostBtn.textContent = '수정 완료';
    if (el.cancelEditBtn) el.cancelEditBtn.hidden = false;
    switchTab('write');
  });

  document.getElementById('deletePostBtn')?.addEventListener('click', async () => {
    if (!confirm('이 게시글을 삭제하시겠습니까? (삭제 기록은 최초 관리자에게 보관됩니다.)')) return;
    try {
      const res = await apiRequest(`${ENDPOINT_BASE}/${encodeURIComponent(post.id)}`, { method: 'DELETE' });
      alert(res.message || '삭제되었습니다.');
      selectedPostId = null;
      el.postDetailContainer.innerHTML = '<div class="empty-state">좌측 목록에서 게시글을 선택하세요.</div>';
      await loadPosts();
    } catch (err) {
      alert(err.message);
    }
  });

  document.getElementById('commentForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('commentInput');
    const content = input.value.trim();
    if (!content) return;
    try {
      await apiRequest(`${ENDPOINT_BASE}/${encodeURIComponent(post.id)}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content })
      });
      await openPostDetail(post.id);
    } catch (err) {
      alert(err.message);
    }
  });

  el.postDetailContainer.querySelectorAll('.del-comment-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (!confirm('댓글을 삭제하시겠습니까?')) return;
      try {
        await apiRequest(`${ENDPOINT_BASE}/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(btn.dataset.cid)}`, {
          method: 'DELETE'
        });
        await openPostDetail(post.id);
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

async function handleSavePost(e) {
  e.preventDefault();
  const editId = el.editPostIdInput?.value || '';
  const category = el.postCategorySelect.value;
  const title = el.postTitleInput.value.trim();
  const content = el.postContentInput.value.trim();
  const rawScheduled = el.postScheduledInput?.value || '';
  const scheduledAt = rawScheduled ? new Date(`${rawScheduled}:00+09:00`).toISOString() : '';

  el.submitPostBtn.disabled = true;
  try {
    const endpoint = editId ? `${ENDPOINT_BASE}/${encodeURIComponent(editId)}` : ENDPOINT_BASE;
    const method = editId ? 'PUT' : 'POST';
    const res = await apiRequest(endpoint, {
      method,
      body: JSON.stringify({ category, title, content, scheduledAt })
    });
    alert(res.message || '저장되었습니다.');
    resetWriteForm();
    switchTab('list');
    selectedPostId = res.post?.id || editId;
    await loadPosts();
  } catch (err) {
    if (el.writeMessage) el.writeMessage.textContent = err.message;
  } finally {
    el.submitPostBtn.disabled = false;
  }
}

function resetWriteForm() {
  el.writeForm?.reset();
  if (el.editPostIdInput) el.editPostIdInput.value = '';
  if (el.writeFormTitle) el.writeFormTitle.textContent = '새 게시글 작성 (즉시 또는 예약발송)';
  if (el.submitPostBtn) el.submitPostBtn.textContent = '등록하기';
  if (el.cancelEditBtn) el.cancelEditBtn.hidden = true;
  if (el.writeMessage) el.writeMessage.textContent = '';
}

function formatDateTime(value) {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('ko-KR', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
