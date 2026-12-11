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

    // 우측 하단 고객센터 플로팅 버튼도 새 창 대신 SPA 문의 뷰로 전환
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
    // main.js의 updateAuthUI가 실행될 때마다 현재 열려 있는 SPA 뷰도 동기화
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
    if (activeView === 'home') {
      await renderHomeNoticePreview();
    } else if (activeView === 'notices') {
      await renderSpaBoard('notice', 'spaNoticeRoot');
    } else if (activeView === 'events') {
      await renderSpaBoard('event', 'spaEventRoot');
    } else if (activeView === 'support') {
      await renderSpaSupport('spaSupportRoot');
    } else if (activeView === 'staff-guide') {
      renderSpaStaffGuide();
    } else if (activeView === 'admin') {
      await renderSpaAdmin();
    }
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

  /* --- 1. 홈 화면 최신 공지사항 3개 요약 --- */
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
      container.innerHTML = list.map((n) => `
        <div class="content-card clickable-card" data-spa-view="notices" style="padding:1.25rem 1.5rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
            <span style="font-size:0.74rem;font-weight:700;color:var(--accent);">[${escapeHtml(n.categoryLabel)}]</span>
            <small style="font-size:0.72rem;color:var(--text-muted);">${formatDate(n.publishedAt)}</small>
          </div>
          <h3 style="margin:0.2rem 0;font-size:1rem;">${escapeHtml(n.title)}</h3>
          <p style="font-size:0.84rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(n.content)}</p>
        </div>
      `).join('');
    } catch (err) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }

  /* --- 2. GUIDE 전용 라운지 --- */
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

  /* --- 3. 서버운영진 관리실 + HWARIN1824 전용 감사 로그 --- */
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
      document.getElementById('spaRefreshAuditBtn')?.addEventListener('click', loadSpaAuditLogs);
      document.getElementById('spaClearAllAuditBtn')?.addEventListener('click', async () => {
        if (!confirm('모든 감사 로그를 일괄 영구 삭제하시겠습니까?')) return;
        await apiRequest('/audit-logs', { method: 'DELETE' });
        await loadSpaAuditLogs();
      });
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
      container.innerHTML = logs.map((log) => `
        <div class="content-card" style="margin-bottom:10px;padding:1.2rem;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-size:0.76rem;font-weight:700;color:var(--accent);">[${escapeHtml(log.action)}] ${escapeHtml(log.targetType)}</span>
            <div style="display:flex;align-items:center;gap:10px;">
              <small style="font-size:0.72rem;color:var(--text-muted);">${new Date(log.createdAt).toLocaleString('ko-KR')}</small>
              <button type="button" class="spa-del-audit-btn" data-id="${escapeHtml(log.id)}" style="border:1px solid var(--danger);background:transparent;color:var(--danger);border-radius:6px;padding:2px 8px;font-size:0.72rem;">삭제</button>
            </div>
          </div>
          <div style="font-size:0.84rem;color:var(--text-main);margin-bottom:4px;">
            수행자: <strong>${escapeHtml(log.actorName)}</strong> (${escapeHtml(log.actorRole)}) · 대상 ID: <code>${escapeHtml(log.targetId)}</code>
          </div>
          <pre style="font-size:0.74rem;color:var(--text-sub);background:var(--input-bg);padding:8px 10px;border-radius:6px;overflow-x:auto;white-space:pre-wrap;">${escapeHtml(JSON.stringify(log.detail, null, 2))}</pre>
        </div>
      `).join('');

      container.querySelectorAll('.spa-del-audit-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!confirm('이 감사 로그를 영구 삭제하시겠습니까?')) return;
          await apiRequest(`/audit-logs/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE' });
          await loadSpaAuditLogs();
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }

   /* --- 4. 공지사항 & 이벤트 통합 게시판 --- */
  const spaBoardState = {
    notice: { posts: [], category: 'ALL', selectedId: null, tab: 'list' },
    event: { posts: [], category: 'ALL', selectedId: null, tab: 'list' }
  };

  async function renderSpaBoard(boardType, rootId) {
    const root = document.getElementById(rootId);
    if (!root) return;

    const user = getUserSafe();
    const staff = isStaffSafe(user);
    const endpointBase = boardType === 'event' ? '/events' : '/notices';
    const state = spaBoardState[boardType];

    const categories = boardType === 'event'
      ? [
          { key: 'ALL', label: '전체' },
          { key: 'INGAME', label: '인게임이벤트' },
          { key: 'WEB', label: '홈페이지이벤트' },
          { key: 'SEASON', label: '시즌이벤트' }
        ]
      : [
          { key: 'ALL', label: '전체' },
          { key: 'GENERAL', label: '전체공지' },
          { key: 'POLICY', label: '서버운영방침' },
          { key: 'PATCH', label: '패치노트' }
        ];

    root.innerHTML = '';

    // 상단 탭 바
    const tabRow = document.createElement('div');
    tabRow.style.cssText = 'display:flex;justify-content:center;gap:10px;margin-bottom:1.5rem;';

    const listTabBtn = document.createElement('button');
    listTabBtn.type = 'button';
    listTabBtn.className = `notice-cat-btn ${state.tab === 'list' ? 'active' : ''}`;
    listTabBtn.textContent = '목록 및 상세';
    listTabBtn.onclick = () => { state.tab = 'list'; renderSpaBoard(boardType, rootId); };
    tabRow.appendChild(listTabBtn);

    if (staff) {
      const writeTabBtn = document.createElement('button');
      writeTabBtn.type = 'button';
      writeTabBtn.className = `notice-cat-btn ${state.tab === 'write' ? 'active' : ''}`;
      writeTabBtn.textContent = '+ 새 글 작성 / 예약';
      writeTabBtn.onclick = () => { state.tab = 'write'; renderSpaBoard(boardType, rootId); };
      tabRow.appendChild(writeTabBtn);
    }
    root.appendChild(tabRow);

    if (state.tab === 'write' && staff) {
      const form = document.createElement('form');
      form.className = 'notice-write-box';
      form.id = `${boardType}WriteForm`;

      const titleStrong = document.createElement('strong');
      titleStrong.id = `${boardType}FormTitle`;
      titleStrong.textContent = '새 게시글 작성 (즉시 또는 예약발송)';
      form.appendChild(titleStrong);

      const editIdInput = document.createElement('input');
      editIdInput.type = 'hidden';
      editIdInput.id = `${boardType}EditId`;
      form.appendChild(editIdInput);

      const catSelect = document.createElement('select');
      catSelect.id = `${boardType}CatSelect`;
      categories.filter((c) => c.key !== 'ALL').forEach((c) => {
        const opt = document.createElement('option');
        opt.value = c.key;
        opt.textContent = c.label;
        catSelect.appendChild(opt);
      });
      form.appendChild(catSelect);

      const titleInput = document.createElement('input');
      titleInput.type = 'text';
      titleInput.id = `${boardType}TitleInput`;
      titleInput.placeholder = '제목을 입력하세요';
      titleInput.maxLength = 200;
      titleInput.required = true;
      form.appendChild(titleInput);

      const schedLabel = document.createElement('small');
      schedLabel.style.color = 'var(--text-muted)';
      schedLabel.textContent = '예약발송 일시 (비워두면 즉시 등록 · 한국 시간 기준)';
      form.appendChild(schedLabel);

      const schedInput = document.createElement('input');
      schedInput.type = 'datetime-local';
      schedInput.id = `${boardType}SchedInput`;
      form.appendChild(schedInput);

      const contentArea = document.createElement('textarea');
      contentArea.id = `${boardType}ContentInput`;
      contentArea.rows = 9;
      contentArea.placeholder = '내용을 입력하세요';
      contentArea.required = true;
      form.appendChild(contentArea);

      const btnRow = document.createElement('div');
      btnRow.style.cssText = 'display:flex;gap:10px;';

      const submitBtn = document.createElement('button');
      submitBtn.type = 'submit';
      submitBtn.id = `${boardType}SubmitBtn`;
      submitBtn.className = 'submit-button';
      submitBtn.style.flex = '1';
      submitBtn.textContent = '등록하기';
      btnRow.appendChild(submitBtn);

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.id = `${boardType}CancelBtn`;
      cancelBtn.className = 'header-button';
      cancelBtn.textContent = '취소';
      cancelBtn.onclick = () => { state.tab = 'list'; renderSpaBoard(boardType, rootId); };
      btnRow.appendChild(cancelBtn);

      form.appendChild(btnRow);
      form.onsubmit = async (e) => {
        e.preventDefault();
        const editId = editIdInput.value;
        const scheduledAt = schedInput.value ? new Date(`${schedInput.value}:00+09:00`).toISOString() : '';
        try {
          const res = await apiRequest(editId ? `${endpointBase}/${encodeURIComponent(editId)}` : endpointBase, {
            method: editId ? 'PUT' : 'POST',
            body: JSON.stringify({
              category: catSelect.value,
              title: titleInput.value.trim(),
              content: contentArea.value.trim(),
              scheduledAt
            })
          });
          alert(res.message || '저장되었습니다.');
          state.tab = 'list';
          state.selectedId = res.post?.id || editId;
          await renderSpaBoard(boardType, rootId);
        } catch (err) {
          alert(err.message);
        }
      };

      root.appendChild(form);
      return;
    }

    // 카테고리 필터
    const catRow = document.createElement('div');
    catRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:1.25rem;';
    categories.forEach((c) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `notice-cat-btn ${state.category === c.key ? 'active' : ''}`;
      btn.textContent = c.label;
      btn.onclick = () => { state.category = c.key; renderSpaBoard(boardType, rootId); };
      catRow.appendChild(btn);
    });
    root.appendChild(catRow);

    // 2단 레이아웃
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;align-items:start;';

    const listBox = document.createElement('div');
    listBox.id = `${boardType}ListBox`;
    listBox.innerHTML = '<div class="empty-state">불러오는 중...</div>';

    const detailBox = document.createElement('div');
    detailBox.id = `${boardType}DetailBox`;
    detailBox.style.cssText = 'padding:1.75rem;border-radius:14px;background:var(--card-bg);border:1px solid var(--card-border);';
    detailBox.innerHTML = '<div class="empty-state">목록에서 게시글을 선택해 주세요.</div>';

    grid.appendChild(listBox);
    grid.appendChild(detailBox);
    root.appendChild(grid);

    try {
      const data = await apiRequest(endpointBase, { method: 'GET' });
      state.posts = Array.isArray(data.posts) ? data.posts : [];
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
      const card = document.createElement('div');
      card.className = 'content-card';
      card.style.cssText = 'padding:14px 16px;margin-bottom:10px;cursor:pointer;';
      if (item.id === state.selectedId) {
        card.style.borderColor = 'var(--accent)';
        card.style.background = 'var(--surface-elevated)';
      }

      const top = document.createElement('div');
      top.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;';
      const badge = document.createElement('span');
      badge.style.cssText = 'font-size:0.74rem;font-weight:700;color:var(--accent);';
      badge.textContent = `[${item.categoryLabel}]`;
      top.appendChild(badge);

      if (item.isScheduled) {
        const sBadge = document.createElement('span');
        sBadge.style.cssText = 'padding:2px 8px;border-radius:999px;background:rgba(232,165,184,0.18);color:var(--danger);font-size:0.7rem;font-weight:700;';
        sBadge.textContent = '예약중';
        top.appendChild(sBadge);
      }

      const title = document.createElement('h4');
      title.style.cssText = 'font-size:0.94rem;color:var(--text-main);margin-bottom:4px;';
      title.textContent = item.title;

      const meta = document.createElement('small');
      meta.style.cssText = 'font-size:0.72rem;color:var(--text-muted);';
      meta.textContent = `${item.authorName} · ${new Date(item.publishedAt).toLocaleString('ko-KR')}`;

      card.appendChild(top);
      card.appendChild(title);
      card.appendChild(meta);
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

      const head = document.createElement('div');
      head.style.cssText = 'padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--card-border);';

      const topRow = document.createElement('div');
      topRow.style.cssText = 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;';
      const pill = document.createElement('span');
      pill.style.cssText = 'font-size:0.76rem;font-weight:700;color:var(--accent);';
      pill.textContent = `[${post.categoryLabel}]`;
      topRow.appendChild(pill);

      if (staff) {
        const btnGroup = document.createElement('div');
        btnGroup.style.cssText = 'display:flex;gap:8px;';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'notice-cat-btn';
        editBtn.textContent = '수정';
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

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'notice-cat-btn';
        delBtn.style.cssText = 'border-color:var(--danger);color:var(--danger);';
        delBtn.textContent = '삭제';
        delBtn.onclick = async () => {
          if (!confirm('이 게시글을 삭제하시겠습니까? (삭제 기록은 최초 관리자에게 보관됩니다.)')) return;
          await apiRequest(`${endpointBase}/${encodeURIComponent(post.id)}`, { method: 'DELETE' });
          state.selectedId = null;
          await renderSpaBoard(boardType, rootId);
        };

        btnGroup.appendChild(editBtn);
        btnGroup.appendChild(delBtn);
        topRow.appendChild(btnGroup);
      }

      const h3 = document.createElement('h3');
      h3.style.cssText = 'font-size:1.2rem;color:var(--text-main);margin-bottom:4px;';
      h3.textContent = post.title;

      const subSmall = document.createElement('small');
      subSmall.style.cssText = 'font-size:0.74rem;color:var(--text-muted);';
      subSmall.textContent = `${post.authorName} · ${new Date(post.publishedAt).toLocaleString('ko-KR')}`;

      head.appendChild(topRow);
      head.appendChild(h3);
      head.appendChild(subSmall);
      detailBox.appendChild(head);

      const bodyDiv = document.createElement('div');
      bodyDiv.style.cssText = 'font-size:0.9rem;color:var(--text-sub);white-space:pre-wrap;line-height:1.8;min-height:130px;margin-bottom:1.75rem;';
      bodyDiv.textContent = post.content;
      detailBox.appendChild(bodyDiv);

      const commentWrap = document.createElement('div');
      commentWrap.style.cssText = 'padding-top:1rem;border-top:1px solid var(--card-border);';

      const cHeading = document.createElement('h4');
      cHeading.style.cssText = 'font-size:0.88rem;color:var(--accent);margin-bottom:10px;';
      cHeading.textContent = `댓글 (${comments.length})`;
      commentWrap.appendChild(cHeading);

      if (comments.length === 0) {
        const emptyC = document.createElement('div');
        emptyC.className = 'empty-state';
        emptyC.style.cssText = 'padding:1rem;margin-bottom:1rem;';
        emptyC.textContent = '첫 번째 댓글을 남겨보세요.';
        commentWrap.appendChild(emptyC);
      } else {
        comments.forEach((c) => {
          const cItem = document.createElement('div');
          cItem.style.cssText = 'padding:10px 14px;border-radius:8px;background:var(--surface-elevated);border:1px solid var(--card-border);margin-bottom:8px;';

          const cTop = document.createElement('div');
          cTop.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:0.76rem;margin-bottom:4px;';

          const cAuthor = document.createElement('strong');
          cAuthor.style.color = 'var(--accent)';
          cAuthor.textContent = `${c.authorNickname} (${c.authorRole})`;
          cTop.appendChild(cAuthor);

          const cRight = document.createElement('div');
          cRight.style.cssText = 'display:flex;align-items:center;gap:8px;';
          const cDate = document.createElement('span');
          cDate.style.color = 'var(--text-muted)';
          cDate.textContent = new Date(c.createdAt).toLocaleString('ko-KR');
          cRight.appendChild(cDate);

          if (c.canDelete) {
            const cDel = document.createElement('button');
            cDel.type = 'button';
            cDel.style.cssText = 'border:0;background:transparent;color:var(--danger);font-size:0.74rem;';
            cDel.textContent = '삭제';
            cDel.onclick = async () => {
              if (!confirm('댓글을 삭제하시겠습니까?')) return;
              await apiRequest(`${endpointBase}/${encodeURIComponent(post.id)}/comments/${encodeURIComponent(c.id)}`, { method: 'DELETE' });
              await drawSpaBoardDetail(boardType, rootId, post.id);
            };
            cRight.appendChild(cDel);
          }

          cTop.appendChild(cRight);
          const cText = document.createElement('div');
          cText.style.cssText = 'font-size:0.85rem;color:var(--text-main);white-space:pre-wrap;';
          cText.textContent = c.content;

          cItem.appendChild(cTop);
          cItem.appendChild(cText);
          commentWrap.appendChild(cItem);
        });
      }

      if (user) {
        const cForm = document.createElement('form');
        cForm.style.cssText = 'display:flex;gap:8px;margin-top:8px;';
        const cInput = document.createElement('input');
        cInput.type = 'text';
        cInput.placeholder = '댓글 입력 (USER는 삭제 불가 · GUIDE는 본인 댓글 삭제 가능)';
        cInput.maxLength = 2000;
        cInput.required = true;
        cInput.style.cssText = 'flex:1;padding:10px 12px;border-radius:8px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);font-size:0.84rem;';

        const cSubmit = document.createElement('button');
        cSubmit.type = 'submit';
        cSubmit.className = 'submit-button';
        cSubmit.style.cssText = 'margin-top:0;padding:0 18px;font-size:0.8rem;';
        cSubmit.textContent = '등록';

        cForm.appendChild(cInput);
        cForm.appendChild(cSubmit);
        cForm.onsubmit = async (e) => {
          e.preventDefault();
          const val = cInput.value.trim();
          if (!val) return;
          await apiRequest(`${endpointBase}/${encodeURIComponent(post.id)}/comments`, {
            method: 'POST',
            body: JSON.stringify({ content: val })
          });
          await drawSpaBoardDetail(boardType, rootId, post.id);
        };
        commentWrap.appendChild(cForm);
      }

      detailBox.appendChild(commentWrap);
    } catch (err) {
      detailBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
  /* --- 5. 문의 / 고객센터 통합 뷰 --- */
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

    const tabRow = document.createElement('div');
    tabRow.style.cssText = 'display:flex;justify-content:center;gap:10px;margin-bottom:1.5rem;flex-wrap:wrap;';

    const listBtn = document.createElement('button');
    listBtn.type = 'button';
    listBtn.className = 'notice-cat-btn active';
    listBtn.textContent = '문의 목록 및 상담';

    const writeBtn = document.createElement('button');
    writeBtn.type = 'button';
    writeBtn.className = 'notice-cat-btn';
    writeBtn.textContent = '+ 새 문의 작성';

    tabRow.appendChild(listBtn);
    tabRow.appendChild(writeBtn);
    root.appendChild(tabRow);

    const listPanel = document.createElement('div');
    const grid = document.createElement('div');
    grid.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:20px;align-items:start;';

    const listBox = document.createElement('div');
    listBox.id = 'spaSupListBox';
    listBox.innerHTML = '<div class="empty-state">문의 목록을 불러오는 중...</div>';

    const detailBox = document.createElement('div');
    detailBox.id = 'spaSupDetailBox';
    detailBox.style.cssText = 'padding:1.75rem;border-radius:14px;background:var(--card-bg);border:1px solid var(--card-border);';
    detailBox.innerHTML = '<div class="empty-state">목록에서 문의를 선택해 주세요.</div>';

    grid.appendChild(listBox);
    grid.appendChild(detailBox);
    listPanel.appendChild(grid);
    root.appendChild(listPanel);

    const writePanel = document.createElement('div');
    writePanel.hidden = true;

    const form = document.createElement('form');
    form.className = 'notice-write-box';
    const fTitle = document.createElement('strong');
    fTitle.textContent = '새 문의 작성 (사진 첨부 가능)';
    form.appendChild(fTitle);

    const typeSelect = document.createElement('select');
    const types = [
      { v: 'ETC', l: '기타' },
      { v: 'RECOVERY', l: '복구' },
      { v: 'EVENT', l: '이벤트' },
      { v: 'NOTICE', l: '공지' },
      { v: 'BUG', l: '버그' },
      { v: 'CASH', l: '캐시' }
    ];
    types.forEach((t) => {
      const opt = document.createElement('option');
      opt.value = t.v;
      opt.textContent = t.l;
      typeSelect.appendChild(opt);
    });
    form.appendChild(typeSelect);

    const contentArea = document.createElement('textarea');
    contentArea.rows = 7;
    contentArea.placeholder = '문의하실 내용을 자세히 적어주세요.';
    contentArea.required = true;
    form.appendChild(contentArea);

    const attachRow = document.createElement('div');
    attachRow.style.cssText = 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;';
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.multiple = true;
    fileInput.style.display = 'none';

    const selectFileBtn = document.createElement('button');
    selectFileBtn.type = 'button';
    selectFileBtn.className = 'notice-cat-btn';
    selectFileBtn.textContent = '+ 이미지 첨부 (R2)';
    selectFileBtn.onclick = () => fileInput.click();

    const uploadStatus = document.createElement('span');
    uploadStatus.style.cssText = 'font-size:0.76rem;color:var(--text-muted);';

    fileInput.onchange = async (e) => {
      const files = e.target.files ? Array.from(e.target.files) : new Array();
      fileInput.value = '';
      for (const file of files) {
        uploadStatus.textContent = `'${file.name}' 업로드 중...`;
        const fd = new FormData();
        fd.append('file', file);
        const upRes = await fetch('/api/upload/inquiry-image', { method: 'POST', body: fd });
        const upData = await upRes.json();
        if (upRes.ok && upData.url) {
          spaNewAttachUrls.push(upData.url);
        } else {
          alert(upData.error || '이미지 업로드 실패');
        }
      }
      uploadStatus.textContent = spaNewAttachUrls.length > 0 ? `${spaNewAttachUrls.length}장 첨부됨` : '';
    };

    attachRow.appendChild(fileInput);
    attachRow.appendChild(selectFileBtn);
    attachRow.appendChild(uploadStatus);
    form.appendChild(attachRow);

    const submitBtn = document.createElement('button');
    submitBtn.type = 'submit';
    submitBtn.className = 'submit-button';
    submitBtn.textContent = '문의 등록하기';
    form.appendChild(submitBtn);

    form.onsubmit = async (e) => {
      e.preventDefault();
      const content = contentArea.value.trim();
      if (!content) return;
      const res = await apiRequest('/inquiries', {
        method: 'POST',
        body: JSON.stringify({
          inquiryType: typeSelect.value,
          content,
          attachments: spaNewAttachUrls
        })
      });
      spaNewAttachUrls = new Array();
      spaSupportSelectedId = res.inquiry?.id || null;
      await renderSpaSupport(rootId);
    };

    writePanel.appendChild(form);
    root.appendChild(writePanel);

    listBtn.onclick = () => {
      listPanel.hidden = false;
      writePanel.hidden = true;
      listBtn.classList.add('active');
      writeBtn.classList.remove('active');
    };

    writeBtn.onclick = () => {
      listPanel.hidden = true;
      writePanel.hidden = false;
      listBtn.classList.remove('active');
      writeBtn.classList.add('active');
    };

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
        const card = document.createElement('div');
        card.className = 'content-card';
        card.style.cssText = 'padding:14px 16px;margin-bottom:10px;cursor:pointer;';
        if (item.id === spaSupportSelectedId) {
          card.style.borderColor = 'var(--accent)';
          card.style.background = 'var(--surface-elevated)';
        }

        const top = document.createElement('div');
        top.style.cssText = 'display:flex;justify-content:space-between;margin-bottom:4px;';
        const badge = document.createElement('span');
        badge.style.cssText = 'font-size:0.74rem;font-weight:700;color:var(--accent);';
        badge.textContent = `[${item.inquiryTypeLabel}]`;
        const st = document.createElement('small');
        st.style.cssText = 'font-size:0.72rem;color:var(--text-muted);';
        st.textContent = item.status;
        top.appendChild(badge);
        top.appendChild(st);

        const title = document.createElement('h4');
        title.style.cssText = 'font-size:0.92rem;color:var(--text-main);margin-bottom:4px;';
        title.textContent = item.displayTitle || item.title;

        const dt = document.createElement('small');
        dt.style.cssText = 'font-size:0.72rem;color:var(--text-muted);';
        dt.textContent = new Date(item.createdAt).toLocaleString('ko-KR');

        card.appendChild(top);
        card.appendChild(title);
        card.appendChild(dt);
        card.onclick = () => openSpaSupportDetail(rootId, item.id);
        listBox.appendChild(card);
      });

      if (spaSupportSelectedId) {
        await openSpaSupportDetail(rootId, spaSupportSelectedId);
      }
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

      const titleEl = document.createElement('h3');
      titleEl.style.cssText = 'font-size:1.1rem;color:var(--text-main);margin-bottom:8px;';
      titleEl.textContent = item.displayTitle || item.title;
      detailBox.appendChild(titleEl);

      if (staff) {
        const ctrlRow = document.createElement('div');
        ctrlRow.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px;';

        const claimBtn = document.createElement('button');
        claimBtn.type = 'button';
        claimBtn.className = 'notice-cat-btn';
        claimBtn.textContent = '담당하기';
        claimBtn.onclick = async () => {
          await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/claim`, { method: 'POST' });
          await loadSpaSupportList(rootId);
        };
        ctrlRow.appendChild(claimBtn);

        if (isGM) {
          const compBtn = document.createElement('button');
          compBtn.type = 'button';
          compBtn.className = 'notice-cat-btn';
          compBtn.textContent = '처리 완료';
          compBtn.onclick = async () => {
            if (!confirm('처리 완료 및 기록지로 이관하시겠습니까?')) return;
            await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/complete`, { method: 'POST' });
            spaSupportSelectedId = null;
            await renderSpaSupport(rootId);
          };
          ctrlRow.appendChild(compBtn);
        }

        if (master) {
          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'notice-cat-btn';
          delBtn.style.cssText = 'border-color:var(--danger);color:var(--danger);';
          delBtn.textContent = '영구 삭제';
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

      const msgWrap = document.createElement('div');
      msgWrap.style.marginBottom = '1rem';

      msgs.forEach((m) => {
        const box = document.createElement('div');
        box.style.cssText = 'padding:10px 14px;border-radius:8px;background:var(--surface-elevated);border:1px solid var(--card-border);margin-bottom:8px;';

        const mTop = document.createElement('div');
        mTop.style.cssText = 'display:flex;justify-content:space-between;font-size:0.75rem;margin-bottom:4px;';
        const sender = document.createElement('strong');
        sender.style.color = 'var(--accent)';
        sender.textContent = `${m.senderNickname} (${m.senderRole})`;
        const mDate = document.createElement('span');
        mDate.style.color = 'var(--text-muted)';
        mDate.textContent = new Date(m.createdAt).toLocaleString('ko-KR');
        mTop.appendChild(sender);
        mTop.appendChild(mDate);

        const mText = document.createElement('div');
        mText.style.cssText = 'font-size:0.86rem;color:var(--text-main);white-space:pre-wrap;';
        mText.textContent = m.message || '';

        box.appendChild(mTop);
        box.appendChild(mText);

        if (Array.isArray(m.attachments) && m.attachments.length > 0) {
          const imgRow = document.createElement('div');
          imgRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;';
          m.attachments.forEach((url) => {
            const a = document.createElement('a');
            a.href = url;
            a.target = '_blank';
            const img = document.createElement('img');
            img.src = url;
            img.style.cssText = 'width:96px;height:96px;object-fit:cover;border-radius:6px;';
            a.appendChild(img);
            imgRow.appendChild(a);
          });
          box.appendChild(imgRow);
        }

        msgWrap.appendChild(box);
      });
      detailBox.appendChild(msgWrap);

      const replyForm = document.createElement('form');
      replyForm.style.cssText = 'display:flex;flex-direction:column;gap:8px;';

      const replyInput = document.createElement('textarea');
      replyInput.rows = 2;
      replyInput.placeholder = '메시지를 입력하세요...';
      replyInput.style.cssText = 'width:100%;padding:10px;border-radius:8px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);';
      replyForm.appendChild(replyInput);

      const actionBar = document.createElement('div');
      actionBar.style.cssText = 'display:flex;justify-content:space-between;align-items:center;';

      const leftGroup = document.createElement('div');
      leftGroup.style.cssText = 'display:flex;align-items:center;gap:8px;';
      const chatFile = document.createElement('input');
      chatFile.type = 'file';
      chatFile.accept = 'image/*';
      chatFile.multiple = true;
      chatFile.style.display = 'none';

      const chatFileBtn = document.createElement('button');
      chatFileBtn.type = 'button';
      chatFileBtn.className = 'notice-cat-btn';
      chatFileBtn.textContent = '+ 사진 첨부';
      chatFileBtn.onclick = () => chatFile.click();

      const chatSt = document.createElement('span');
      chatSt.style.cssText = 'font-size:0.74rem;color:var(--text-muted);';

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

      leftGroup.appendChild(chatFile);
      leftGroup.appendChild(chatFileBtn);
      leftGroup.appendChild(chatSt);

      const sendBtn = document.createElement('button');
      sendBtn.type = 'submit';
      sendBtn.className = 'submit-button';
      sendBtn.style.cssText = 'margin-top:0;padding:0.5rem 1.2rem;font-size:0.8rem;';
      sendBtn.textContent = '전송';

      actionBar.appendChild(leftGroup);
      actionBar.appendChild(sendBtn);
      replyForm.appendChild(actionBar);

      replyForm.onsubmit = async (e) => {
        e.preventDefault();
        const message = replyInput.value.trim();
        if (!message && spaChatAttachUrls.length === 0) return;
        await apiRequest(`/inquiries/${encodeURIComponent(inquiryId)}/messages`, {
          method: 'POST',
          body: JSON.stringify({ message, attachments: spaChatAttachUrls })
        });
        await openSpaSupportDetail(rootId, inquiryId);
      };

      detailBox.appendChild(replyForm);
    } catch (err) {
      detailBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
})();
