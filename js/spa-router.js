/* =========================================================
   SELERIA FARM — UNIFIED SPA ROUTER (js/spa-router.js)
========================================================= */
(function () {
  const SPA_VIEWS = ['home', 'notices', 'support', 'events', 'guide', 'staff-guide', 'admin'];
  let activeView = 'home';

  document.addEventListener('DOMContentLoaded', () => {
    bindSpaNavigation();
    bindMainJsHooks();
    const initialHash = window.location.hash.replace('#', '');
    const startView = SPA_VIEWS.includes(initialHash) ? initialHash : 'home';
    switchSpaView(startView, false);
  });

  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    if (SPA_VIEWS.includes(hash) && hash !== activeView) {
      switchSpaView(hash, false);
    }
  });

  function bindSpaNavigation() {
    document.addEventListener('click', (e) => {
      const trigger = e.target.closest('[data-spa-view]');
      if (!trigger) return;
      e.preventDefault();
      const targetView = trigger.dataset.spaView;
      if (SPA_VIEWS.includes(targetView)) {
        document.getElementById('mainNav')?.classList.remove('active');
        switchSpaView(targetView, true);
      }
    });

    const supportBtn = document.getElementById('supportBtn');
    if (supportBtn) {
      supportBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopImmediatePropagation();
        switchSpaView('support', true);
      }, true);
    }
  }

  function bindMainJsHooks() {
    if (typeof window.updateAuthUI === 'function') {
      const origUpdate = window.updateAuthUI;
      window.updateAuthUI = function () {
        origUpdate.apply(this, arguments);
        syncActiveSpaView();
      };
    }
  }

  window.switchSpaView = function (viewName, pushHash = true) {
    if (!SPA_VIEWS.includes(viewName)) viewName = 'home';
    activeView = viewName;

    SPA_VIEWS.forEach((v) => {
      const el = document.getElementById(`view-${v}`);
      if (el) el.hidden = v !== viewName;
    });

    document.querySelectorAll('#mainNav a[data-spa-view]').forEach((a) => {
      a.classList.toggle('active', a.dataset.spaView === viewName);
    });

    if (pushHash && window.location.hash !== `#${viewName}`) {
      history.replaceState(null, '', `#${viewName}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    syncActiveSpaView();
  };

  async function syncActiveSpaView() {
    if (activeView === 'home') await renderHomeNoticePreview();
    else if (activeView === 'notices') await renderSpaBoard('notice', 'spaNoticeRoot');
    else if (activeView === 'events') await renderSpaBoard('event', 'spaEventRoot');
    else if (activeView === 'support') await renderSpaSupport('spaSupportRoot');
    else if (activeView === 'staff-guide') renderSpaStaffGuide();
    else if (activeView === 'admin') await renderSpaAdmin();
  }

  function getUserSafe() {
    return typeof currentUser !== 'undefined' ? currentUser : null;
  }

  function isStaffSafe(user) {
    if (!user) return false;
    const role = (user.role || '').toUpperCase();
    return role === 'MANAGER' || role === 'GM' || Boolean(user.isMasterGM);
  }

  function isMasterSafe(user) {
    if (!user) return false;
    return Boolean(user.isMasterGM) || String(user.username || '').toLowerCase() === 'hwarin1824';
  }

  function makeEl(tag, styles, text) {
    const el = document.createElement(tag);
    if (styles) el.style.cssText = styles;
    if (text !== undefined) el.textContent = text;
    return el;
  }

  async function renderHomeNoticePreview() {
    const container = document.getElementById('homeNoticePreviewList');
    if (!container) return;
    try {
      const data = await apiRequest('/notices', { method: 'GET' });
      const list = (Array.isArray(data.posts) ? data.posts : []).slice(0, 3);
      if (list.length === 0) {
        container.innerHTML = '<div class="empty-state">등록된 공지사항이 없습니다.</div>';
        return;
      }
      container.innerHTML = '';
      list.forEach((n) => {
        const card = makeEl('div', 'padding:1.25rem 1.5rem;');
        card.className = 'content-card clickable-card';
        card.dataset.spaView = 'notices';
        const top = makeEl('div', 'display:flex;justify-content:space-between;margin-bottom:4px;');
        top.appendChild(makeEl('span', 'font-size:0.74rem;font-weight:700;color:var(--accent);', `[${n.categoryLabel}]`));
        top.appendChild(makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', formatDate(n.publishedAt)));
        card.appendChild(top);
        card.appendChild(makeEl('h3', 'margin:0.2rem 0;font-size:1rem;', n.title));
        card.appendChild(makeEl('p', 'font-size:0.84rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;', n.content));
        container.appendChild(card);
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }

  function renderSpaStaffGuide() {
    const user = getUserSafe();
    const role = (user?.role || '').toUpperCase();
    const allowed = Boolean(user && (role === 'GUIDE' || role === 'MANAGER' || role === 'GM' || isMasterSafe(user)));
    const subEl = document.getElementById('spaGuideSubtitle');
    const blockEl = document.getElementById('spaGuideBlocked');
    const contentEl = document.getElementById('spaGuideContent');
    if (!subEl || !blockEl || !contentEl) return;

    if (!allowed) {
      subEl.textContent = '접근이 제한된 공간입니다.';
      blockEl.hidden = false;
      contentEl.hidden = true;
      return;
    }
    subEl.textContent = `${user.nickname} (${user.username}) · 등급: ${user.roleName}`;
    blockEl.hidden = true;
    contentEl.hidden = false;
  }

  async function renderSpaAdmin() {
    const user = getUserSafe();
    const allowed = isStaffSafe(user);
    const subEl = document.getElementById('spaAdminSubtitle');
    const blockEl = document.getElementById('spaAdminBlocked');
    const contentEl = document.getElementById('spaAdminContent');
    const auditSec = document.getElementById('spaMasterAuditSection');
    if (!subEl || !blockEl || !contentEl) return;

    if (!allowed) {
      subEl.textContent = '접근이 제한된 공간입니다.';
      blockEl.hidden = false;
      contentEl.hidden = true;
      return;
    }
    subEl.textContent = `${user.nickname} (${user.username}) · 등급: ${user.roleName}`;
    blockEl.hidden = true;
    contentEl.hidden = false;

    if (isMasterSafe(user) && auditSec) {
      auditSec.hidden = false;
      await loadSpaAuditLogs();
      document.getElementById('spaRefreshAuditBtn').onclick = loadSpaAuditLogs;
      document.getElementById('spaClearAllAuditBtn').onclick = async () => {
        if (!confirm('모든 감사 로그를 일괄 영구 삭제하시겠습니까?')) return;
        await apiRequest('/audit-logs', { method: 'DELETE' });
        await loadSpaAuditLogs();
      };
    } else if (auditSec) {
      auditSec.hidden = true;
    }
  }

  async function loadSpaAuditLogs() {
    const container = document.getElementById('spaAuditLogListContainer');
    if (!container) return;
    container.innerHTML = '<div class="empty-state">감사 로그를 불러오는 중...</div>';
    try {
      const data = await apiRequest('/audit-logs', { method: 'GET' });
      const logs = Array.isArray(data.logs) ? data.logs : [];
      if (logs.length === 0) {
        container.innerHTML = '<div class="empty-state">기록된 감사 로그가 없습니다.</div>';
        return;
      }
      container.innerHTML = '';
      logs.forEach((log) => {
        const card = makeEl('div', 'margin-bottom:10px;padding:1.2rem;');
        card.className = 'content-card';
        const top = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;');
        top.appendChild(makeEl('span', 'font-size:0.76rem;font-weight:700;color:var(--accent);', `[${log.action}] ${log.targetType}`));
        const right = makeEl('div', 'display:flex;align-items:center;gap:10px;');
        right.appendChild(makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', new Date(log.createdAt).toLocaleString('ko-KR')));
        const delBtn = makeEl('button', 'border:1px solid var(--danger);background:transparent;color:var(--danger);border-radius:6px;padding:2px 8px;font-size:0.72rem;', '삭제');
        delBtn.type = 'button';
        delBtn.onclick = async () => {
          if (!confirm('이 감사 로그를 영구 삭제하시겠습니까?')) return;
          await apiRequest(`/audit-logs/${encodeURIComponent(log.id)}`, { method: 'DELETE' });
          await loadSpaAuditLogs();
        };
        right.appendChild(delBtn);
        top.appendChild(right);
        card.appendChild(top);
        card.appendChild(makeEl('div', 'font-size:0.84rem;color:var(--text-main);margin-bottom:4px;', `수행자: ${log.actorName} (${log.actorRole}) · 대상 ID: ${log.targetId}`));
        card.appendChild(makeEl('pre', 'font-size:0.74rem;color:var(--text-sub);background:var(--input-bg);padding:8px 10px;border-radius:6px;overflow-x:auto;white-space:pre-wrap;', JSON.stringify(log.detail, null, 2)));
        container.appendChild(card);
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }

     const spaBoardState = {
    notice: { posts: new Array(), category: 'ALL', selectedId: null, tab: 'list' },
    event: { posts: new Array(), category: 'ALL', selectedId: null, tab: 'list' }
  };

  async function renderSpaBoard(boardType, rootId) {
    const root = document.getElementById(rootId);
    if (!root) return;
    const user = getUserSafe();
    const staff = isStaffSafe(user);
    const endpointBase = boardType === 'event' ? '/events' : '/notices';
    const state = spaBoardState[boardType];

    const categories = boardType === 'event'
      ? [{ k: 'ALL', l: '전체' }, { k: 'INGAME', l: '인게임이벤트' }, { k: 'WEB', l: '홈페이지이벤트' }, { k: 'SEASON', l: '시즌이벤트' }]
      : [{ k: 'ALL', l: '전체' }, { k: 'GENERAL', l: '전체공지' }, { k: 'POLICY', l: '서버운영방침' }, { k: 'PATCH', l: '패치노트' }];

    root.innerHTML = '';
    const tabRow = makeEl('div', 'display:flex;justify-content:center;gap:10px;margin-bottom:1.5rem;');
    const listTabBtn = makeEl('button', '', '목록 및 상세');
    listTabBtn.type = 'button';
    listTabBtn.className = `notice-cat-btn ${state.tab === 'list' ? 'active' : ''}`;
    listTabBtn.onclick = () => { state.tab = 'list'; renderSpaBoard(boardType, rootId); };
    tabRow.appendChild(listTabBtn);

    if (staff) {
      const writeTabBtn = makeEl('button', '', '+ 새 글 작성 / 예약');
      writeTabBtn.type = 'button';
      writeTabBtn.className = `notice-cat-btn ${state.tab === 'write' ? 'active' : ''}`;
      writeTabBtn.onclick = () => { state.tab = 'write'; renderSpaBoard(boardType, rootId); };
      tabRow.appendChild(writeTabBtn);
    }
    root.appendChild(tabRow);

    if (state.tab === 'write' && staff) {
      const form = makeEl('form', '');
      form.className = 'notice-write-box';
      const titleStrong = makeEl('strong', '', '새 게시글 작성 (즉시 또는 예약발송)');
      titleStrong.id = `${boardType}FormTitle`;
      const editIdInput = makeEl('input', '');
      editIdInput.type = 'hidden';
      editIdInput.id = `${boardType}EditId`;

      const catSelect = makeEl('select', '');
      catSelect.id = `${boardType}CatSelect`;
      categories.filter((c) => c.k !== 'ALL').forEach((c) => {
        const opt = makeEl('option', '', c.l);
        opt.value = c.k;
        catSelect.appendChild(opt);
      });

      const titleInput = makeEl('input', '');
      titleInput.type = 'text';
      titleInput.id = `${boardType}TitleInput`;
      titleInput.placeholder = '제목을 입력하세요';
      titleInput.required = true;

      const schedInput = makeEl('input', '');
      schedInput.type = 'datetime-local';
      schedInput.id = `${boardType}SchedInput`;

      const contentArea = makeEl('textarea', '');
      contentArea.id = `${boardType}ContentInput`;
      contentArea.rows = 8;
      contentArea.placeholder = '내용을 입력하세요 (예약일시 비워두면 즉시 등록)';
      contentArea.required = true;

      const btnRow = makeEl('div', 'display:flex;gap:10px;');
      const submitBtn = makeEl('button', 'flex:1;', '등록하기');
      submitBtn.type = 'submit';
      submitBtn.id = `${boardType}SubmitBtn`;
      submitBtn.className = 'submit-button';

      const cancelBtn = makeEl('button', '', '취소');
      cancelBtn.type = 'button';
      cancelBtn.className = 'header-button';
      cancelBtn.onclick = () => { state.tab = 'list'; renderSpaBoard(boardType, rootId); };

      btnRow.append(submitBtn, cancelBtn);
      form.append(titleStrong, editIdInput, catSelect, titleInput, schedInput, contentArea, btnRow);

      form.onsubmit = async (e) => {
        e.preventDefault();
        const editId = editIdInput.value;
        const scheduledAt = schedInput.value ? new Date(`${schedInput.value}:00+09:00`).toISOString() : '';
        try {
          const res = await apiRequest(editId ? `${endpointBase}/${encodeURIComponent(editId)}` : endpointBase, {
            method: editId ? 'PUT' : 'POST',
            body: JSON.stringify({ category: catSelect.value, title: titleInput.value.trim(), content: contentArea.value.trim(), scheduledAt })
          });
          alert(res.message || '저장되었습니다.');
          state.tab = 'list';
          state.selectedId = res.post?.id || editId;
          await renderSpaBoard(boardType, rootId);
        } catch (err) { alert(err.message); }
      };
      root.appendChild(form);
      return;
    }

    const catRow = makeEl('div', 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:1.25rem;');
    categories.forEach((c) => {
      const btn = makeEl('button', '', c.l);
      btn.type = 'button';
      btn.className = `notice-cat-btn ${state.category === c.k ? 'active' : ''}`;
      btn.onclick = () => { state.category = c.k; renderSpaBoard(boardType, rootId); };
      catRow.appendChild(btn);
    });
    root.appendChild(catRow);

    const grid = makeEl('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;align-items:start;');
    const listBox = makeEl('div', '');
    listBox.id = `${boardType}ListBox`;
    listBox.innerHTML = '<div class="empty-state">게시글 목록을 불러오는 중...</div>';

    const detailBox = makeEl('div', 'padding:1.75rem;border-radius:14px;background:var(--card-bg);border:1px solid var(--card-border);');
    detailBox.id = `${boardType}DetailBox`;
    detailBox.innerHTML = '<div class="empty-state">목록에서 게시글을 선택해 주세요.</div>';

    grid.append(listBox, detailBox);
    root.appendChild(grid);

    try {
      const data = await apiRequest(endpointBase, { method: 'GET' });
      state.posts = Array.isArray(data.posts) ? data.posts : new Array();
      drawSpaBoardList(boardType, rootId);
      if (state.selectedId && state.posts.some((p) => p.id === state.selectedId)) {
        await drawSpaBoardDetail(boardType, rootId, state.selectedId);
      }
    } catch (err) {
      listBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
   
  function drawSpaBoardList(boardType, rootId) {
    const state = spaBoardState[boardType];
    const listBox = document.getElementById(`${boardType}ListBox`);
    if (!listBox) return;

    const filtered = state.posts.filter((p) => state.category === 'ALL' || p.category === state.category);
    if (filtered.length === 0) {
      listBox.innerHTML = '<div class="empty-state">등록된 게시글이 없습니다.</div>';
      return;
    }

    listBox.innerHTML = '';
    filtered.forEach((item) => {
      const card = makeEl('div', 'padding:14px 16px;margin-bottom:10px;cursor:pointer;');
      card.className = 'content-card';
      if (item.id === state.selectedId) {
        card.style.borderColor = 'var(--accent)';
        card.style.background = 'var(--surface-elevated)';
      }
      const top = makeEl('div', 'display:flex;justify-content:space-between;margin-bottom:4px;');
      top.appendChild(makeEl('span', 'font-size:0.74rem;font-weight:700;color:var(--accent);', `[${item.categoryLabel}]`));
      if (item.isScheduled) {
        top.appendChild(makeEl('span', 'padding:2px 8px;border-radius:999px;background:rgba(232,165,184,0.18);color:var(--danger);font-size:0.7rem;font-weight:700;', '예약중'));
      }
      card.append(top, makeEl('h4', 'font-size:0.94rem;color:var(--text-main);margin-bottom:4px;', item.title), makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', `${item.authorName} · ${new Date(item.publishedAt).toLocaleString('ko-KR')}`));
      card.onclick = () => drawSpaBoardDetail(boardType, rootId, item.id);
      listBox.appendChild(card);
    });
  }

  async function drawSpaBoardDetail(boardType, rootId, postId) {
    const state = spaBoardState[boardType];
    state.selectedId = postId;
    drawSpaBoardList(boardType, rootId);

    const post = state.posts.find((p) => p.id === postId);
    const detailBox = document.getElementById(`${boardType}DetailBox`);
    if (!post || !detailBox) return;

    const user = getUserSafe();
    const staff = isStaffSafe(user);
    const endpointBase = boardType === 'event' ? '/events' : '/notices';
    detailBox.innerHTML = '<div class="empty-state">불러오는 중...</div>';

    try {
      const cData = await apiRequest(`${endpointBase}/${encodeURIComponent(postId)}/comments`, { method: 'GET' });
      const comments = Array.isArray(cData.comments) ? cData.comments : new Array();
      detailBox.innerHTML = '';

      const head = makeEl('div', 'padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--card-border);');
      const topRow = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;');
      topRow.appendChild(makeEl('span', 'font-size:0.76rem;font-weight:700;color:var(--accent);', `[${post.categoryLabel}]`));

      if (staff) {
        const btnGroup = makeEl('div', 'display:flex;gap:8px;');
        const editBtn = makeEl('button', '', '수정');
        editBtn.type = 'button';
        editBtn.className = 'notice-cat-btn';
        editBtn.onclick = () => {
          state.tab = 'write';
          renderSpaBoard(boardType, rootId).then(() => {
            document.getElementById(`${boardType}FormTitle`).textContent = '게시글 수정';
            document.getElementById(`${boardType}EditId`).value = post.id;
            document.getElementById(`${boardType}CatSelect`).value = post.category;
            document.getElementById(`${boardType}TitleInput`).value = post.title;
            document.getElementById(`${boardType}ContentInput`).value = post.content;
            document.getElementById(`${boardType}SubmitBtn`).textContent = '수정 완료';
          });
        };
        const delBtn = makeEl('button', 'border-color:var(--danger);color:var(--danger);', '삭제');
        delBtn.type = 'button';
        delBtn.className = 'notice-cat-btn';
        delBtn.onclick = async () => {
          if (!confirm('이 게시글을 삭제하시겠습니까?')) return;
          await apiRequest(`${endpointBase}/${encodeURIComponent(post.id)}`, { method: 'DELETE' });
          state.selectedId = null;
          await renderSpaBoard(boardType, rootId);
        };
        btnGroup.append(editBtn, delBtn);
        topRow.appendChild(btnGroup);
      }

      head.append(topRow, makeEl('h3', 'font-size:1.2rem;color:var(--text-main);margin-bottom:4px;', post.title), makeEl('small', 'font-size:0.74rem;color:var(--text-muted);', `${post.authorName} · ${new Date(post.publishedAt).toLocaleString('ko-KR')}`));
      detailBox.append(head, makeEl('div', 'font-size:0.9rem;color:var(--text-sub);white-space:pre-wrap;line-height:1.8;min-height:120px;margin-bottom:1.5rem;', post.content));

      const commentWrap = makeEl('div', 'padding-top:1rem;border-top:1px solid var(--card-border);');
      commentWrap.appendChild(makeEl('h4', 'font-size:0.88rem;color:var(--accent);margin-bottom:10px;', `댓글 (${comments.length})`));

      comments.forEach((c) => {
        const cItem = makeEl('div', 'padding:10px 14px;border-radius:8px;background:var(--surface-elevated);border:1px solid var(--card-border);margin-bottom:8px;');
        const cTop = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;margin-bottom:4px;');
        cTop.appendChild(makeEl('strong', 'color:var(--accent);', `${c.authorNickname} (${c.authorRole})`));
        const cRight = makeEl('div', 'display:flex;align-items:center;gap:8px;');
        cRight.appendChild(makeEl('span', 'color:var(--text-muted);', new Date(c.createdAt).toLocaleString('ko-KR')));
        if (c.canDelete) {
          const cDel = makeEl('button', 'border:0;background:transparent;color:var(--danger);font-size:0.74rem;', '삭제');
          cDel.type = 'button';
          cDel.onclick = async () => {
            if (!confirm('댓글을 삭제하시겠습니까?')) return;
            await apiRequest(`${endpointBase}/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
            await drawSpaBoardDetail(boardType, rootId, post.id);
          };
          cRight.appendChild(cDel);
        }
        cTop.appendChild(cRight);
        cItem.append(cTop, makeEl('div', 'font-size:0.85rem;color:var(--text-main);white-space:pre-wrap;', c.content));
        commentWrap.appendChild(cItem);
      });

      if (user) {
        const cForm = makeEl('form', 'display:flex;gap:8px;margin-top:8px;');
        const cInput = makeEl('input', 'flex:1;padding:10px 12px;border-radius:8px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);font-size:0.84rem;');
        cInput.type = 'text';
        cInput.placeholder = '댓글 입력 (USER는 삭제 불가 · GUIDE는 본인 댓글 삭제 가능)';
        cInput.required = true;
        const cSubmit = makeEl('button', 'margin-top:0;padding:0 18px;font-size:0.8rem;', '등록');
        cSubmit.type = 'submit';
        cSubmit.className = 'submit-button';
        cForm.append(cInput, cSubmit);
        cForm.onsubmit = async (e) => {
          e.preventDefault();
          if (!cInput.value.trim()) return;
          await apiRequest(`${endpointBase}/${encodeURIComponent(post.id)}/comments`, { method: 'POST', body: JSON.stringify({ content: cInput.value.trim() }) });
          await drawSpaBoardDetail(boardType, rootId, post.id);
        };
        commentWrap.appendChild(cForm);
      }
      detailBox.appendChild(commentWrap);
    } catch (err) {
      detailBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
  let spaSupportInquiries = new Array();
  let spaSupportSelectedId = null;
  let spaNewAttachUrls = new Array();
  let spaChatAttachUrls = new Array();

  async function renderSpaSupport(rootId) {
    const root = document.getElementById(rootId);
    const subEl = document.getElementById('spaSupportSubtitle');
    if (!root) return;
    const user = getUserSafe();
    if (!user) {
      if (subEl) subEl.textContent = '고객센터 이용을 위해 로그인이 필요합니다.';
      root.innerHTML = '<div class="empty-state">우측 상단 LOGIN 버튼으로 로그인한 뒤 문의를 작성하고 상담할 수 있습니다.</div>';
      return;
    }
    if (subEl) subEl.textContent = `${user.nickname} (${user.username}) · 등급: ${user.roleName}`;
    root.innerHTML = '';

    const tabRow = makeEl('div', 'display:flex;justify-content:center;gap:10px;margin-bottom:1.5rem;flex-wrap:wrap;');
    const listBtn = makeEl('button', '', '문의 목록 및 상담');
    listBtn.type = 'button';
    listBtn.className = 'notice-cat-btn active';
    const writeBtn = makeEl('button', '', '+ 새 문의 작성');
    writeBtn.type = 'button';
    writeBtn.className = 'notice-cat-btn';
    tabRow.append(listBtn, writeBtn);
    root.appendChild(tabRow);

    const listPanel = makeEl('div', '');
    const grid = makeEl('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;align-items:start;');
    const listBox = makeEl('div', '', '<div class="empty-state">문의 목록을 불러오는 중...</div>');
    listBox.id = 'spaSupListBox';
    const detailBox = makeEl('div', 'padding:1.75rem;border-radius:14px;background:var(--card-bg);border:1px solid var(--card-border);', '<div class="empty-state">목록에서 문의를 선택해 주세요.</div>');
    detailBox.id = 'spaSupDetailBox';
    grid.append(listBox, detailBox);
    listPanel.appendChild(grid);
    root.appendChild(listPanel);

    const writePanel = makeEl('div', '');
    writePanel.hidden = true;
    const form = makeEl('form', '');
    form.className = 'notice-write-box';
    const typeSelect = makeEl('select', '');
    [['ETC', '기타'], ['RECOVERY', '복구'], ['EVENT', '이벤트'], ['NOTICE', '공지'], ['BUG', '버그'], ['CASH', '캐시']].forEach(([v, l]) => {
      const opt = makeEl('option', '', l);
      opt.value = v;
      typeSelect.appendChild(opt);
    });
    const contentArea = makeEl('textarea', '');
    contentArea.rows = 7;
    contentArea.placeholder = '문의하실 내용을 자세히 적어주세요.';
    contentArea.required = true;

    const attachRow = makeEl('div', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;');
    const fileInput = makeEl('input', 'display:none;');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.multiple = true;
    const selectFileBtn = makeEl('button', '', '+ 이미지 첨부 (R2)');
    selectFileBtn.type = 'button';
    selectFileBtn.className = 'notice-cat-btn';
    selectFileBtn.onclick = () => fileInput.click();
    const uploadStatus = makeEl('span', 'font-size:0.76rem;color:var(--text-muted);', '');

    fileInput.onchange = async (e) => {
      const files = e.target.files ? Array.from(e.target.files) : new Array();
      fileInput.value = '';
      for (const file of files) {
        uploadStatus.textContent = `'${file.name}' 업로드 중...`;
        const fd = new FormData();
        fd.append('file', file);
        const upRes = await fetch('/api/upload/inquiry-image', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (upRes.ok && upData.url) spaNewAttachUrls.push(upData.url);
        else alert(upData.error || '이미지 업로드 실패');
      }
      uploadStatus.textContent = spaNewAttachUrls.length > 0 ? `${spaNewAttachUrls.length}장 첨부됨` : '';
    };
    attachRow.append(fileInput, selectFileBtn, uploadStatus);

    const submitBtn = makeEl('button', '', '문의 등록하기');
    submitBtn.type = 'submit';
    submitBtn.className = 'submit-button';
    form.append(makeEl('strong', '', '새 문의 작성 (사진 첨부 가능)'), typeSelect, contentArea, attachRow, submitBtn);

    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!contentArea.value.trim()) return;
      const res = await apiRequest('/inquiries', { method: 'POST', body: JSON.stringify({ inquiryType: typeSelect.value, content: contentArea.value.trim(), attachments: spaNewAttachUrls }) });
      spaNewAttachUrls = new Array();
      spaSupportSelectedId = res.inquiry?.id || null;
      await renderSpaSupport(rootId);
    };
    writePanel.appendChild(form);
    root.appendChild(writePanel);

    listBtn.onclick = () => { listPanel.hidden = false; writePanel.hidden = true; listBtn.classList.add('active'); writeBtn.classList.remove('active'); };
    writeBtn.onclick = () => { listPanel.hidden = true; writePanel.hidden = false; listBtn.classList.remove('active'); writeBtn.classList.add('active'); };
    await loadSpaSupportList(rootId);
  }

  async function loadSpaSupportList(rootId) {
    const listBox = document.getElementById('spaSupListBox');
    if (!listBox) return;
    try {
      const data = await apiRequest('/inquiries', { method: 'GET' });
      spaSupportInquiries = Array.isArray(data.inquiries) ? data.inquiries : new Array();
      if (spaSupportInquiries.length === 0) {
        listBox.innerHTML = '<div class="empty-state">표시할 문의가 없습니다.</div>';
        return;
      }
      listBox.innerHTML = '';
      spaSupportInquiries.forEach((item) => {
        const card = makeEl('div', 'padding:14px 16px;margin-bottom:10px;cursor:pointer;');
        card.className = 'content-card';
        if (item.id === spaSupportSelectedId) {
          card.style.borderColor = 'var(--accent)';
          card.style.background = 'var(--surface-elevated)';
        }
        const top = makeEl('div', 'display:flex;justify-content:space-between;margin-bottom:4px;');
        top.append(makeEl('span', 'font-size:0.74rem;font-weight:700;color:var(--accent);', `[${item.inquiryTypeLabel}]`), makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', item.status));
        card.append(top, makeEl('h4', 'font-size:0.92rem;color:var(--text-main);margin-bottom:4px;', item.displayTitle || item.title), makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', new Date(item.createdAt).toLocaleString('ko-KR')));
        card.onclick = () => openSpaSupportDetail(rootId, item.id);
        listBox.appendChild(card);
      });
      if (spaSupportSelectedId) await openSpaSupportDetail(rootId, spaSupportSelectedId);
    } catch (err) {
      listBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
  async function openSpaSupportDetail(rootId, inquiryId) {
    spaSupportSelectedId = inquiryId;
    spaChatAttachUrls = new Array();
    const detailBox = document.getElementById('spaSupDetailBox');
    if (!detailBox) return;
    detailBox.innerHTML = '<div class="empty-state">불러오는 중...</div>';

    try {
      const [dRes, mRes] = await Promise.all([
        apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}`, { method: 'GET' }),
        apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/messages`, { method: 'GET' })
      ]);
      const item = dRes.inquiry;
      const msgs = Array.isArray(mRes.messages) ? mRes.messages : new Array();
      const user = getUserSafe();
      const master = isMasterSafe(user);
      const staff = isStaffSafe(user);
      const isGM = (user?.role || '').toUpperCase() === 'GM' || master;

      detailBox.innerHTML = '';
      detailBox.appendChild(makeEl('h3', 'font-size:1.1rem;color:var(--text-main);margin-bottom:8px;', item.displayTitle || item.title));

      if (staff) {
        const ctrlRow = makeEl('div', 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;');
        const claimBtn = makeEl('button', '', '담당하기');
        claimBtn.type = 'button';
        claimBtn.className = 'notice-cat-btn';
        claimBtn.onclick = async () => { await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/claim`, { method: 'POST' }); await loadSpaSupportList(rootId); };
        ctrlRow.appendChild(claimBtn);

        if (isGM) {
          const compBtn = makeEl('button', '', '처리 완료');
          compBtn.type = 'button';
          compBtn.className = 'notice-cat-btn';
          compBtn.onclick = async () => {
            if (!confirm('처리 완료 및 기록지로 이관하시겠습니까?')) return;
            await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/complete`, { method: 'POST' });
            spaSupportSelectedId = null;
            await renderSpaSupport(rootId);
          };
          ctrlRow.appendChild(compBtn);
        }

        if (master) {
          const delBtn = makeEl('button', 'border-color:var(--danger);color:var(--danger);', '영구 삭제');
          delBtn.type = 'button';
          delBtn.className = 'notice-cat-btn';
          delBtn.onclick = async () => {
            if (!confirm('최초 관리자 권한으로 이 문의를 영구 삭제하시겠습니까?')) return;
            await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}`, { method: 'DELETE' });
            spaSupportSelectedId = null;
            await renderSpaSupport(rootId);
          };
          ctrlRow.appendChild(delBtn);
        }
        detailBox.appendChild(ctrlRow);
      }

      const msgWrap = makeEl('div', 'margin-bottom:1rem;');
      msgs.forEach((m) => {
        const box = makeEl('div', 'padding:10px 14px;border-radius:8px;background:var(--surface-elevated);border:1px solid var(--card-border);margin-bottom:8px;');
        const mTop = makeEl('div', 'display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:4px;');
        mTop.append(makeEl('strong', 'color:var(--accent);', `${m.senderNickname} (${m.senderRole})`), makeEl('span', 'color:var(--text-muted);', new Date(m.createdAt).toLocaleString('ko-KR')));
        box.append(mTop, makeEl('div', 'font-size:0.86rem;color:var(--text-main);white-space:pre-wrap;', m.message || ''));

        if (Array.isArray(m.attachments) && m.attachments.length > 0) {
          const imgRow = makeEl('div', 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;');
          m.attachments.forEach((url) => {
            const a = makeEl('a', '');
            a.href = url;
            a.target = '_blank';
            const img = makeEl('img', 'width:96px;height:96px;object-fit:cover;border-radius:6px;');
            img.src = url;
            a.appendChild(img);
            imgRow.appendChild(a);
          });
          box.appendChild(imgRow);
        }
        msgWrap.appendChild(box);
      });
      detailBox.appendChild(msgWrap);

      const replyForm = makeEl('form', 'display:flex;flex-direction:column;gap:8px;');
      const replyInput = makeEl('textarea', 'width:100%;padding:10px;border-radius:8px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);');
      replyInput.rows = 2;
      replyInput.placeholder = '메시지를 입력하세요...';

      const actionBar = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;');
      const leftGroup = makeEl('div', 'display:flex;align-items:center;gap:8px;');
      const chatFile = makeEl('input', 'display:none;');
      chatFile.type = 'file';
      chatFile.accept = 'image/*';
      chatFile.multiple = true;
      const chatFileBtn = makeEl('button', '', '+ 사진 첨부');
      chatFileBtn.type = 'button';
      chatFileBtn.className = 'notice-cat-btn';
      chatFileBtn.onclick = () => chatFile.click();
      const chatSt = makeEl('span', 'font-size:0.74rem;color:var(--text-muted);', '');

      chatFile.onchange = async (e) => {
        const files = e.target.files ? Array.from(e.target.files) : new Array();
        chatFile.value = '';
        for (const file of files) {
          chatSt.textContent = '업로드 중...';
          const fd = new FormData();
          fd.append('file', file);
          const upRes = await fetch('/api/upload/inquiry-image', { method: 'POST', body: fd });
          const upData = await upRes.json();
          if (upRes.ok && upData.url) spaChatAttachUrls.push(upData.url);
        }
        chatSt.textContent = spaChatAttachUrls.length > 0 ? `${spaChatAttachUrls.length}장 첨부됨` : '';
      };
      leftGroup.append(chatFile, chatFileBtn, chatSt);

      const sendBtn = makeEl('button', 'margin-top:0;padding:0.5rem 1.2rem;font-size:0.8rem;', '전송');
      sendBtn.type = 'submit';
      sendBtn.className = 'submit-button';
      actionBar.append(leftGroup, sendBtn);
      replyForm.append(replyInput, actionBar);

      replyForm.onsubmit = async (e) => {
        e.preventDefault();
        if (!replyInput.value.trim() && spaChatAttachUrls.length === 0) return;
        await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/messages`, { method: 'POST', body: JSON.stringify({ message: replyInput.value.trim(), attachments: spaChatAttachUrls }) });
        await openSpaSupportDetail(rootId, inquiryId);
      };
      detailBox.appendChild(replyForm);
    } catch (err) {
      detailBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
})();
