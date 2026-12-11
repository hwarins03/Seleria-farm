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

  let masterOnlyToggleMode = false;

  async function renderSpaAdmin() {
    const user = getUserSafe();
    const allowed = isStaffSafe(user);
    const subEl = document.getElementById('spaAdminSubtitle');
    const blockEl = document.getElementById('spaAdminBlocked');
    const contentEl = document.getElementById('spaAdminContent');
    if (!subEl || !blockEl || !contentEl) return;

    if (!allowed) {
      subEl.textContent = '접근이 제한된 공간입니다.';
      blockEl.hidden = false;
      contentEl.hidden = true;
      return;
    }

    const master = isMasterSafe(user);
    const isGM = (user.role || '').toUpperCase() === 'GM' || master;
    subEl.textContent = `${user.nickname} (${user.username}) · 등급: ${user.roleName}`;
    blockEl.hidden = true;
    contentEl.hidden = false;
    contentEl.innerHTML = '';

    // [최초 관리자(HWARIN1824) 전용 모드 전환 토글 바]
    if (master) {
      const toggleBar = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;padding:12px 16px;margin-bottom:1.5rem;border-radius:12px;background:var(--surface-elevated);border:1px solid var(--accent);flex-wrap:wrap;gap:10px;');
      const labelWrap = makeEl('div', 'display:flex;flex-direction:column;');
      labelWrap.append(
        makeEl('strong', 'font-size:0.86rem;color:var(--accent);', masterOnlyToggleMode ? '🔐 최초 관리자(HWARIN1824) 전용 열람 모드 ON' : '👁️ 일반 GM 공용 보기 모드'),
        makeEl('small', 'font-size:0.74rem;color:var(--text-muted);', masterOnlyToggleMode ? '감사 로그 · 1년 누적 실적표 · 퇴사/변경자 내역 · 영구삭제 권한이 활성화되었습니다.' : '전용 토글을 켜면 감사 로그, 1년 누적 실적표, 전직 운영진 기록이 표시됩니다.')
      );

      const toggleBtn = makeEl('button', 'padding:7px 16px;border-radius:999px;font-size:0.78rem;font-weight:700;', masterOnlyToggleMode ? '전용 모드 끄기 (일반 뷰)' : '👑 HWARIN1824 전용 모드 켜기');
      toggleBtn.type = 'button';
      toggleBtn.className = masterOnlyToggleMode ? 'notice-cat-btn' : 'submit-button';
      toggleBtn.style.marginTop = '0';
      toggleBtn.onclick = () => {
        masterOnlyToggleMode = !masterOnlyToggleMode;
        renderSpaAdmin();
      };

      toggleBar.append(labelWrap, toggleBtn);
      contentEl.appendChild(toggleBar);
    }

    // 1. 월별 응대 실적 섹션
    // - 일반 GM: MANAGER 실적만 월별 조회
    // - HWARIN1824 전용 모드 ON: MANAGER + GM + 전직자 포함 1년 월별 누적표
    if (isGM || user.canViewStats) {
      const statsSec = makeEl('div', 'margin-bottom:2.2rem;');
      const now = new Date();
      const defaultMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
      const defaultYear = String(now.getFullYear());

      const toolbar = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;');
      toolbar.className = 'notice-toolbar';
      const showAnnualTable = master && masterOnlyToggleMode;
      toolbar.appendChild(makeEl('strong', '', showAnnualTable ? '📊 연간(1~12월) 전체 운영진 누적 실적표 (전직자 포함)' : '📊 MANAGER 월별 응대 실적'));

      const ctrl = makeEl('div', 'display:flex;align-items:center;gap:8px;');
      const dateInput = makeEl('input', 'padding:6px 10px;border-radius:6px;border:1px solid var(--card-border);background:var(--input-bg);color:var(--text-main);font-size:0.82rem;');
      if (showAnnualTable) {
        dateInput.type = 'number';
        dateInput.min = '2024';
        dateInput.max = '2099';
        dateInput.value = defaultYear;
        dateInput.style.width = '96px';
      } else {
        dateInput.type = 'month';
        dateInput.value = defaultMonth;
      }

      const loadStatsBtn = makeEl('button', '', '조회');
      loadStatsBtn.type = 'button';
      loadStatsBtn.className = 'notice-cat-btn';
      ctrl.append(dateInput, loadStatsBtn);
      toolbar.appendChild(ctrl);

      const statsContainer = makeEl('div', '');
      statsSec.append(toolbar, statsContainer);
      contentEl.appendChild(statsSec);

      const fetchAndDrawStats = async () => {
        statsContainer.innerHTML = '<div class="empty-state">실적 데이터를 불러오는 중...</div>';
        try {
          const query = showAnnualTable
            ? `/stats/monthly?year=${encodeURIComponent(dateInput.value)}&month=${encodeURIComponent(`${dateInput.value}-01`)}`
            : `/stats/monthly?month=${encodeURIComponent(dateInput.value)}`;
          const res = await apiRequest(query, { method: 'GET' });
          const items = Array.isArray(res.items) ? res.items : [];

          if (items.length === 0) {
            statsContainer.innerHTML = '<div class="empty-state">표시할 응대 실적이 없습니다.</div>';
            return;
          }

          // [HWARIN1824 전용] 1년 월별 누적표 테이블
          if (showAnnualTable) {
            const tableWrap = makeEl('div', 'overflow-x:auto;border-radius:12px;border:1px solid var(--card-border);background:var(--card-bg);');
            const table = makeEl('table', 'width:100%;border-collapse:collapse;font-size:0.8rem;text-align:center;min-width:760px;');

            const thead = document.createElement('thead');
            const headRow = makeEl('tr', 'background:var(--surface-elevated);border-bottom:1px solid var(--card-border);color:var(--accent);');
            ['운영진 (게이머태그)', '구분', '1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월', '연간누계'].forEach((h) => {
              const th = makeEl('th', 'padding:10px 6px;font-weight:700;white-space:nowrap;', h);
              headRow.appendChild(th);
            });
            thead.appendChild(headRow);
            table.appendChild(thead);

            const tbody = document.createElement('tbody');
            items.forEach((row) => {
              const tr = makeEl('tr', 'border-bottom:1px solid var(--card-border);');
              if (row.isFormer) tr.style.background = 'rgba(232, 165, 184, 0.08)';

              const nameTd = makeEl('td', 'padding:9px 10px;text-align:left;font-weight:600;white-space:nowrap;', `${row.operatorName} (${row.gamertag})`);
              const roleTd = makeEl('td', `padding:9px 6px;font-size:0.72rem;font-weight:700;color:${row.isFormer ? 'var(--danger)' : 'var(--accent)'};white-space:nowrap;`, row.roleLabel || row.role);
              tr.append(nameTd, roleTd);

              (row.months || Array(12).fill(0)).forEach((cnt) => {
                const td = makeEl('td', `padding:9px 4px;color:${cnt > 0 ? 'var(--text-main)' : 'var(--text-muted)'};`, cnt > 0 ? `${cnt}` : '-');
                tr.appendChild(td);
              });

              const totalTd = makeEl('td', 'padding:9px 8px;font-weight:700;color:var(--success);', `${row.totalCount || 0}건`);
              tr.appendChild(totalTd);
              tbody.appendChild(tr);
            });
            table.appendChild(tbody);
            tableWrap.appendChild(table);
            statsContainer.innerHTML = '';
            statsContainer.appendChild(tableWrap);
            return;
          }

          // [일반 GM 뷰] MANAGER 월별 카드 목록
          const grid = makeEl('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px;');
          items.forEach((st) => {
            const card = makeEl('div', 'padding:1.2rem;display:flex;flex-direction:column;gap:4px;');
            card.className = 'content-card';
            card.append(
              makeEl('span', 'font-size:0.72rem;font-weight:700;color:var(--accent);', `MANAGER · ${st.yearMonth}`),
              makeEl('h4', 'font-size:0.98rem;color:var(--text-main);', `${st.operatorName} (${st.gamertag})`),
              makeEl('strong', 'font-size:1.25rem;color:var(--success);margin-top:4px;', `처리 완료: ${st.handledCount}건`)
            );
            grid.appendChild(card);
          });
          statsContainer.innerHTML = '';
          statsContainer.appendChild(grid);
        } catch (err) {
          statsContainer.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
        }
      };

      loadStatsBtn.onclick = fetchAndDrawStats;
      await fetchAndDrawStats();
    }

    // 2. 비공개 문의 기록지 섹션 (모든 GM 열람 가능 + 문의 유형 섹션별 탭 구분)
    if (isGM) {
      const archiveSec = makeEl('div', 'margin-bottom:2.2rem;');
      const toolbar = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;');
      toolbar.className = 'notice-toolbar';
      toolbar.appendChild(makeEl('strong', '', '📁 비공개 문의 대응 기록지 (유형별 섹션)'));
      const refreshArchBtn = makeEl('button', '', '새로고침');
      refreshArchBtn.type = 'button';
      refreshArchBtn.className = 'notice-cat-btn';
      toolbar.appendChild(refreshArchBtn);

      let selectedArcType = 'ALL';
      const arcTabsRow = makeEl('div', 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;');
      const arcTypes = [
        { k: 'ALL', l: '전체' },
        { k: 'ETC', l: '기타' },
        { k: 'RECOVERY', l: '복구' },
        { k: 'EVENT', l: '이벤트' },
        { k: 'NOTICE', l: '공지' },
        { k: 'BUG', l: '버그' },
        { k: 'CASH', l: '캐시' }
      ];

      const archListBox = makeEl('div', '');
      archiveSec.append(toolbar, arcTabsRow, archListBox);
      contentEl.appendChild(archiveSec);

      let allArchivesCache = [];

      const renderArchiveCards = () => {
        const filtered = allArchivesCache.filter((a) => selectedArcType === 'ALL' || a.inquiryType === selectedArcType);
        if (filtered.length === 0) {
          archListBox.innerHTML = '<div class="empty-state">해당 섹션에 보관된 비공개 기록지가 없습니다.</div>';
          return;
        }
        archListBox.innerHTML = '';
        filtered.forEach((arc) => {
          const card = makeEl('div', 'padding:1rem 1.25rem;margin-bottom:10px;cursor:pointer;');
          card.className = 'content-card';

          const top = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;gap:8px;flex-wrap:wrap;');
          top.appendChild(makeEl('span', 'font-size:0.74rem;font-weight:700;color:var(--accent);', `[${arc.archiveNumber}] · ${arc.inquiryTypeLabel}`));

          const right = makeEl('div', 'display:flex;align-items:center;gap:8px;');
          right.appendChild(makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', `처리자: ${arc.completedByName} · ${new Date(arc.completedAt).toLocaleString('ko-KR')}`));

          if (master && masterOnlyToggleMode) {
            const delBtn = makeEl('button', 'border:1px solid var(--danger);background:transparent;color:var(--danger);border-radius:6px;padding:2px 8px;font-size:0.72rem;', '영구삭제');
            delBtn.type = 'button';
            delBtn.onclick = async (e) => {
              e.stopPropagation();
              if (!confirm(`기록지 [${arc.archiveNumber}]를 영구 삭제하시겠습니까?`)) return;
              await apiRequest(`/archives/${encodeURIComponent(arc.archiveNumber)}`, { method: 'DELETE' });
              await fetchAndDrawArchives();
            };
            right.appendChild(delBtn);
          }

          top.appendChild(right);
          const titleEl = makeEl('h4', 'font-size:0.95rem;color:var(--text-main);margin-bottom:4px;', `${arc.title} (${arc.authorGamertag})`);
          const detailBox = makeEl('div', 'margin-top:10px;padding-top:10px;border-top:1px solid var(--card-border);');
          detailBox.hidden = true;

          const msgs = Array.isArray(arc.messages) ? arc.messages : [];
          if (msgs.length === 0) {
            detailBox.appendChild(makeEl('p', 'font-size:0.84rem;color:var(--text-sub);white-space:pre-wrap;', arc.content || ''));
          } else {
            msgs.forEach((m) => {
              const mRow = makeEl('div', 'padding:8px 12px;border-radius:8px;background:var(--surface-elevated);margin-bottom:6px;font-size:0.82rem;');
              mRow.append(
                makeEl('strong', 'color:var(--accent);display:block;margin-bottom:2px;', `${m.sender_nickname || m.senderNickname} (${m.sender_role || m.senderRole}) · ${new Date(m.created_at || m.createdAt).toLocaleString('ko-KR')}`),
                makeEl('div', 'color:var(--text-main);white-space:pre-wrap;', m.message || '')
              );
              detailBox.appendChild(mRow);
            });
          }

          card.onclick = () => {
            detailBox.hidden = !detailBox.hidden;
          };
          card.append(top, titleEl, makeEl('small', 'font-size:0.72rem;color:var(--accent);', '클릭하여 대응 내역 펼치기/접기'), detailBox);
          archListBox.appendChild(card);
        });
      };

      const drawArcTabs = () => {
        arcTabsRow.innerHTML = '';
        arcTypes.forEach((t) => {
          const btn = makeEl('button', '', t.l);
          btn.type = 'button';
          btn.className = `notice-cat-btn ${selectedArcType === t.k ? 'active' : ''}`;
          btn.onclick = () => {
            selectedArcType = t.k;
            drawArcTabs();
            renderArchiveCards();
          };
          arcTabsRow.appendChild(btn);
        });
      };

      const fetchAndDrawArchives = async () => {
        archListBox.innerHTML = '<div class="empty-state">비공개 기록지를 불러오는 중...</div>';
        try {
          const res = await apiRequest('/archives', { method: 'GET' });
          allArchivesCache = Array.isArray(res.archives) ? res.archives : [];
          drawArcTabs();
          renderArchiveCards();
        } catch (err) {
          archListBox.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
        }
      };

      refreshArchBtn.onclick = fetchAndDrawArchives;
      await fetchAndDrawArchives();
    }

    // 3. 최초 관리자(HWARIN1824) 전용 감사 로그 섹션 (전용 모드 ON일 때만 표시)
    if (master && masterOnlyToggleMode) {
      const auditSec = makeEl('div', '');
      const toolbar = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;');
      toolbar.className = 'notice-toolbar';
      toolbar.appendChild(makeEl('strong', '', '🛡️ 최초 관리자 감사 로그 (섹션별 상세 내역)'));
      const btnWrap = makeEl('div', 'display:flex;gap:8px;');
      const refBtn = makeEl('button', '', '새로고침');
      refBtn.type = 'button';
      refBtn.className = 'notice-cat-btn';
      const clearBtn = makeEl('button', 'color:var(--danger);border-color:var(--danger);', '전체 삭제');
      clearBtn.type = 'button';
      clearBtn.className = 'notice-cat-btn';
      btnWrap.append(refBtn, clearBtn);
      toolbar.appendChild(btnWrap);

      const logListContainer = makeEl('div', '');
      logListContainer.id = 'spaAuditLogListContainer';
      auditSec.append(toolbar, logListContainer);
      contentEl.appendChild(auditSec);

      refBtn.onclick = loadSpaAuditLogs;
      clearBtn.onclick = async () => {
        if (!confirm('모든 감사 로그를 일괄 영구 삭제하시겠습니까?')) return;
        await apiRequest('/audit-logs', { method: 'DELETE' });
        await loadSpaAuditLogs();
      };
      await loadSpaAuditLogs();
    }
  }

  let selectedAuditSection = 'ALL';

  async function loadSpaAuditLogs() {
    const container = document.getElementById('spaAuditLogListContainer');
    if (!container) return;
    container.innerHTML = '<div class="empty-state">감사 로그를 불러오는 중...</div>';

    try {
      const data = await apiRequest('/audit-logs', { method: 'GET' });
      const logs = Array.isArray(data.logs) ? data.logs : [];

      const sections = [
        { k: 'ALL', l: '전체 이력' },
        { k: 'INQUIRY', l: '문의 등록/담당/완료/삭제' },
        { k: 'BOARD', l: '공지 · 이벤트 작성/수정/삭제' },
        { k: 'COMMENT', l: '댓글 삭제 · 관리' },
        { k: 'ROLE', l: '회원 권한 변경' }
      ];

      const matchSection = (log, secKey) => {
        if (secKey === 'ALL') return true;
        const act = String(log.action || '');
        const tgt = String(log.targetType || '');
        if (secKey === 'INQUIRY') return tgt.includes('INQUIRY') || act.includes('INQUIRY') || act.includes('ARCHIVE') || act.includes('GM_DIRECT');
        if (secKey === 'BOARD') return tgt === 'NOTICE' || tgt === 'EVENT' || act.startsWith('NOTICE_') || act.startsWith('EVENT_');
        if (secKey === 'COMMENT') return tgt === 'COMMENT' || act.includes('COMMENT');
        if (secKey === 'ROLE') return tgt === 'USER' || act.includes('ROLE');
        return true;
      };

      container.innerHTML = '';
      const tabRow = makeEl('div', 'display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;');
      sections.forEach((sec) => {
        const btn = makeEl('button', '', sec.l);
        btn.type = 'button';
        btn.className = `notice-cat-btn ${selectedAuditSection === sec.k ? 'active' : ''}`;
        btn.onclick = () => {
          selectedAuditSection = sec.k;
          loadSpaAuditLogs();
        };
        tabRow.appendChild(btn);
      });
      container.appendChild(tabRow);

      const filtered = logs.filter((l) => matchSection(l, selectedAuditSection));
      if (filtered.length === 0) {
        const emptyEl = makeEl('div', '', '해당 섹션에 기록된 감사 로그가 없습니다.');
        emptyEl.className = 'empty-state';
        container.appendChild(emptyEl);
        return;
      }

      filtered.forEach((log) => {
        const card = makeEl('div', 'margin-bottom:10px;padding:1rem 1.2rem;cursor:pointer;');
        card.className = 'content-card';

        const top = makeEl('div', 'display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px;');
        top.appendChild(makeEl('span', 'font-size:0.75rem;font-weight:700;color:var(--accent);', `[${log.action}] · 대상: ${log.targetType}`));

        const right = makeEl('div', 'display:flex;align-items:center;gap:10px;');
        right.appendChild(makeEl('small', 'font-size:0.72rem;color:var(--text-muted);', new Date(log.createdAt).toLocaleString('ko-KR')));

        const delBtn = makeEl('button', 'border:1px solid var(--danger);background:transparent;color:var(--danger);border-radius:6px;padding:2px 8px;font-size:0.72rem;', '삭제');
        delBtn.type = 'button';
        delBtn.onclick = async (e) => {
          e.stopPropagation();
          if (!confirm('이 감사 로그를 영구 삭제하시겠습니까?')) return;
          await apiRequest(`/audit-logs/${encodeURIComponent(log.id)}`, { method: 'DELETE' });
          await loadSpaAuditLogs();
        };
        right.appendChild(delBtn);
        top.appendChild(right);

        const summaryEl = makeEl('div', 'font-size:0.86rem;color:var(--text-main);font-weight:600;', `수행자: ${log.actorName} (${log.actorRole}) · ID: ${log.targetId}`);
        const detailPanel = makeEl('div', 'margin-top:10px;padding-top:10px;border-top:1px solid var(--card-border);');
        detailPanel.hidden = true;
        detailPanel.appendChild(makeEl('pre', 'font-size:0.76rem;color:var(--text-sub);background:var(--input-bg);padding:10px 12px;border-radius:8px;overflow-x:auto;white-space:pre-wrap;', JSON.stringify(log.detail, null, 2)));

        card.onclick = () => {
          detailPanel.hidden = !detailPanel.hidden;
        };

        card.append(top, summaryEl, makeEl('small', 'font-size:0.72rem;color:var(--accent);', '클릭하여 수정/처리 상세 내용 펼치기'), detailPanel);
        container.appendChild(card);
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }

})();
