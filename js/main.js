/* =========================================================
   SELERIA FARM — MAIN CLIENT SCRIPT (INTEGRATED)
========================================================= */

const API_BASE_URL = '/api';
const NOTIFICATION_POLL_INTERVAL_MS = 20000;

const INQUIRY_TYPE_LABELS = {
  ALL: '전체',
  ETC: '기타',
  RECOVERY: '복구',
  EVENT: '이벤트',
  NOTICE: '공지',
  BUG: '버그',
  CASH: '캐시'
};

const INQUIRY_STATUS_LABELS = {
  UNASSIGNED: '미처리',
  IN_PROGRESS: '처리중',
  ARCHIVED: '처리완료'
};

// 콘텐츠 카드 상세 설명 데이터 (게임 규칙/수치 확정 전 추후 수정 용이 구조)
const CONTENT_DETAILS = {
  farming: {
    code: '01 · FARMING',
    title: '계절 농사',
    subtitle: '사계절 작물 재배와 농장 성장 콘텐츠',
    summary: '봄·여름·가을·겨울 계절 흐름에 맞춰 특산 작물을 파종하고 수확하여 농장을 확장하는 핵심 생활 콘텐츠입니다.',
    points: [
      '계절별 성장 조건과 수확 특성을 활용한 농장 운영',
      '수확물을 활용한 요리 재료 공급 및 상점 거래 연계',
      '세부 작물 목록, 성장 시간 및 수익 수치는 밸런스 확정 후 반영 예정'
    ]
  },
  mining: {
    code: '02 · MINING',
    title: '광물 채광',
    subtitle: '광맥 탐사와 희귀 광물·보석 채취',
    summary: '신비로운 광산 구역에서 각종 광석과 보석을 채굴하여 장비 제작·강화 및 공방 재료로 활용하는 콘텐츠입니다.',
    points: [
      '구역별 광물 분포 및 채광 숙련도 연계',
      '채굴 자원을 통한 도구·장비 제작 및 생활 아이템 가공',
      '세부 드롭률 및 채광 수치 가이드는 정식 오픈 전 업데이트 예정'
    ]
  },
  fishing: {
    code: '03 · FISHING',
    title: '별빛 낚시',
    subtitle: '시간대·날씨별 고유 어종 수집과 도감',
    summary: '낮과 밤, 날씨 변화에 따라 달라지는 낚시터에서 고유 어종을 낚아 도감을 채우고 보상을 얻는 콘텐츠입니다.',
    points: [
      '시간대·날씨·낚시터 조건에 따른 어종 출현 차이',
      '어종 도감 완성 및 요리·거래 연계 활용',
      '상세 어종 목록과 획득 수치는 추후 공지 및 가이드를 통해 안내 예정'
    ]
  },
  hunting: {
    code: '04 · HUNTING',
    title: '필드 사냥',
    subtitle: '필드 몬스터 토벌과 전리품 제작',
    summary: '위험 지역과 필드를 탐험하며 몬스터를 공략하고 전리품을 모아 모험 장비를 갖추는 전투·탐험 콘텐츠입니다.',
    points: [
      '필드 구역별 몬스터 패턴 및 전리품 드롭 구성',
      '생활 콘텐츠(요리·채광 등)와 결합한 안정적인 사냥 준비',
      '상세 몬스터 스펙 및 보상 수치는 테스트 후 확정 반영 예정'
    ]
  },
  cooking: {
    code: '05 · COOKING',
    title: '미식 요리',
    subtitle: '농작물·어획물 조합과 플레이 버프',
    summary: '농사, 낚시, 사냥 등으로 얻은 재료를 조합해 다양한 요리를 만들고 모험에 도움이 되는 효과를 얻는 콘텐츠입니다.',
    points: [
      '직접 수확한 작물과 어획물을 활용한 레시피 제작',
      '요리 등급 및 조합에 따른 유용한 버프 효과 제공',
      '세부 레시피 목록 및 효과 수치는 추후 업데이트 예정'
    ]
  }
};

// 전역 상태
let currentUser = null;
let isEmailVerified = false;
let currentDrawerType = 'ALL';
let cachedInquiries = [];
let notificationTimer = null;

// DOM 요소 참조
const elements = {
  // 테마 및 모바일 메뉴
  themeToggle: document.getElementById('themeToggle'),
  menuToggle: document.getElementById('menuToggle'),
  mainNav: document.getElementById('mainNav'),
  navSubmenuItems: document.querySelectorAll('.nav-item.has-submenu'),
  navOpenInquiryDrawer: document.getElementById('navOpenInquiryDrawer'),

  // 상단 버튼 및 알림
  openAuthBtn: document.getElementById('openAuthBtn'),
  openProfileBtn: document.getElementById('openProfileBtn'),
  notificationWrapper: document.getElementById('notificationWrapper'),
  notificationBellBtn: document.getElementById('notificationBellBtn'),
  notificationBadge: document.getElementById('notificationBadge'),
  notificationDropdown: document.getElementById('notificationDropdown'),
  notificationList: document.getElementById('notificationList'),
  markAllReadBtn: document.getElementById('markAllReadBtn'),
  enablePushBtn: document.getElementById('enablePushBtn'),

  // 우측 하단 고객센터 및 문의목록 버튼/패널
  supportBtn: document.getElementById('supportBtn'),
  openInquiryDrawerBtn: document.getElementById('openInquiryDrawerBtn'),
  inquiryDrawerCountBadge: document.getElementById('inquiryDrawerCountBadge'),
  inquiryDrawerBackdrop: document.getElementById('inquiryDrawerBackdrop'),
  inquiryDrawer: document.getElementById('inquiryDrawer'),
  closeInquiryDrawerBtn: document.getElementById('closeInquiryDrawerBtn'),
  inquiryTypeTabs: document.querySelectorAll('#inquiryTypeTabs button'),
  inquiryDrawerList: document.getElementById('inquiryDrawerList'),
  drawerAddInquiryBtn: document.getElementById('drawerAddInquiryBtn'),

  // 콘텐츠 카드 상세 모달
  contentCards: document.querySelectorAll('.content-card[data-content-key]'),
  contentDetailModalOverlay: document.getElementById('contentDetailModalOverlay'),
  closeContentDetailBtn: document.getElementById('closeContentDetailBtn'),
  contentDetailCode: document.getElementById('contentDetailCode'),
  contentDetailTitle: document.getElementById('contentDetailTitle'),
  contentDetailSubtitle: document.getElementById('contentDetailSubtitle'),
  contentDetailBody: document.getElementById('contentDetailBody'),

  // 로그인 / 회원가입 모달
  authModalOverlay: document.getElementById('authModalOverlay'),
  closeAuthModalBtn: document.getElementById('closeAuthModalBtn'),
  authModalTitle: document.getElementById('authModalTitle'),
  authModalDesc: document.getElementById('authModalDesc'),
  authTabs: document.querySelectorAll('.auth-tabs button'),
  loginForm: document.getElementById('loginForm'),
  registerForm: document.getElementById('registerForm'),
  loginMessage: document.getElementById('loginMessage'),
  registerMessage: document.getElementById('registerMessage'),
  loginSubmitBtn: document.getElementById('loginSubmitBtn'),
  registerSubmitBtn: document.getElementById('registerSubmitBtn'),

  // 이메일 인증 및 회원가입 필드
  regEmail: document.getElementById('regEmail'),
  sendCodeBtn: document.getElementById('sendCodeBtn'),
  verifyCodeBox: document.getElementById('verifyCodeBox'),
  verifyCodeInput: document.getElementById('verifyCodeInput'),
  verifyCodeBtn: document.getElementById('verifyCodeBtn'),
  emailVerifyMessage: document.getElementById('emailVerifyMessage'),
  regUsername: document.getElementById('regUsername'),
  regNickname: document.getElementById('regNickname'),
  regPassword: document.getElementById('regPassword'),
  regPasswordConfirm: document.getElementById('regPasswordConfirm'),

  // 마이 페이지 사이드바
  profileBackdrop: document.getElementById('profileBackdrop'),
  profileSidebar: document.getElementById('profileSidebar'),
  closeProfileBtn: document.getElementById('closeProfileBtn'),
  profileNickname: document.getElementById('profileNickname'),
  profileRoleBadge: document.getElementById('profileRoleBadge'),
  profileUsername: document.getElementById('profileUsername'),
  profileNicknameText: document.getElementById('profileNicknameText'),
  profileCreatedAt: document.getElementById('profileCreatedAt'),
  logoutBtn: document.getElementById('logoutBtn'),
  staffQuickMenuSection: document.getElementById('staffQuickMenuSection'),
  openArchiveLinkBtn: document.getElementById('openArchiveLinkBtn'),
  openStatsLinkBtn: document.getElementById('openStatsLinkBtn'),

  // 닉네임 변경
  toggleNicknameEditBtn: document.getElementById('toggleNicknameEditBtn'),
  nicknameEditBox: document.getElementById('nicknameEditBox'),
  newNicknameInput: document.getElementById('newNicknameInput'),
  saveNicknameBtn: document.getElementById('saveNicknameBtn'),

  // 관리자 전용 회원 관리
  adminMenuSection: document.getElementById('adminMenuSection'),
  openMemberModalBtn: document.getElementById('openMemberModalBtn'),
  memberModalOverlay: document.getElementById('memberModalOverlay'),
  closeMemberModalBtn: document.getElementById('closeMemberModalBtn'),
  memberModalMessage: document.getElementById('memberModalMessage'),
  memberListContainer: document.getElementById('memberListContainer'),
};

/* =========================
   01. INITIALIZATION
========================= */
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  bindEvents();
  restoreSession();
});

function initTheme() {
  const savedTheme = localStorage.getItem('seleria_theme') || 'dark';
  applyTheme(savedTheme);
}

function applyTheme(theme) {
  document.body.setAttribute('data-theme', theme);
  localStorage.setItem('seleria_theme', theme);
  if (elements.themeToggle) {
    elements.themeToggle.textContent = theme === 'dark' ? '☼' : '☾';
  }
}

/* =========================
   02. API HELPER
========================= */
async function apiRequest(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    throw new Error(data.error || data.message || '요청 처리 중 오류가 발생했습니다.');
  }

  return data;
}

/* =========================
   03. EVENT BINDINGS
========================= */
function bindEvents() {
  // 테마 전환
  elements.themeToggle?.addEventListener('click', () => {
    const current = document.body.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // 계층형 상위 메뉴 토글 (클릭 시 하위 메뉴 펼침/접힘)
  elements.navSubmenuItems?.forEach((item) => {
    const parentBtn = item.querySelector('.nav-parent-btn');
    parentBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = !item.classList.contains('open');
      closeAllSubmenus(item);
      item.classList.toggle('open', willOpen);
      parentBtn.setAttribute('aria-expanded', String(willOpen));
    });
  });

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-item.has-submenu')) {
      closeAllSubmenus();
    }
    if (!e.target.closest('.notification-wrapper')) {
      closeNotificationDropdown();
    }
  });

  // 메뉴 내 "내 문의 / 미처리 목록" 클릭 시 우측 문의목록 패널 오픈
  elements.navOpenInquiryDrawer?.addEventListener('click', (e) => {
    e.preventDefault();
    closeAllSubmenus();
    elements.mainNav?.classList.remove('active');
    openInquiryDrawer();
  });

  // 모바일 메뉴 토글
  elements.menuToggle?.addEventListener('click', () => {
    const isActive = elements.mainNav.classList.toggle('active');
    if (!isActive) {
      closeAllSubmenus();
    }
  });

  // 하위 링크 클릭 시 모바일 메뉴 닫기
  elements.mainNav?.querySelectorAll('.nav-submenu a').forEach((link) => {
    link.addEventListener('click', () => {
      closeAllSubmenus();
      elements.mainNav.classList.remove('active');
    });
  });

  // 우측 하단 고객센터 버튼 -> 독립 고객센터 페이지 이동
  elements.supportBtn?.addEventListener('click', () => {
    window.location.href = '/support.html';
  });

  // 우측 하단 문의목록 버튼 & 패널 열기/닫기
  elements.openInquiryDrawerBtn?.addEventListener('click', openInquiryDrawer);
  elements.closeInquiryDrawerBtn?.addEventListener('click', closeInquiryDrawer);
  elements.inquiryDrawerBackdrop?.addEventListener('click', closeInquiryDrawer);

  // 문의목록 유형 탭 필터
  elements.inquiryTypeTabs?.forEach((tab) => {
    tab.addEventListener('click', () => {
      elements.inquiryTypeTabs.forEach((btn) => btn.classList.remove('active'));
      tab.classList.add('active');
      currentDrawerType = tab.dataset.type || 'ALL';
      renderDrawerInquiries();
    });
  });

  // 콘텐츠 카드 클릭/키보드 상세 모달
  elements.contentCards?.forEach((card) => {
    card.addEventListener('click', () => openContentDetailModal(card.dataset.contentKey));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        openContentDetailModal(card.dataset.contentKey);
      }
    });
  });
  elements.closeContentDetailBtn?.addEventListener('click', closeContentDetailModal);
  elements.contentDetailModalOverlay?.addEventListener('click', (e) => {
    if (e.target === elements.contentDetailModalOverlay) closeContentDetailModal();
  });

  // 알림 벨 토글 & 읽음 처리 & 푸시 구독
  elements.notificationBellBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    const isHidden = elements.notificationDropdown.hidden;
    elements.notificationDropdown.hidden = !isHidden;
    elements.notificationBellBtn.setAttribute('aria-expanded', String(isHidden));
    if (isHidden) {
      fetchNotifications();
    }
  });
  elements.markAllReadBtn?.addEventListener('click', handleMarkAllNotificationsRead);
  elements.enablePushBtn?.addEventListener('click', handleEnableBrowserPush);

  // 로그인 모달 열기/닫기
  elements.openAuthBtn?.addEventListener('click', () => openAuthModal('login'));
  elements.closeAuthModalBtn?.addEventListener('click', closeAuthModal);
  elements.authModalOverlay?.addEventListener('click', (e) => {
    if (e.target === elements.authModalOverlay) closeAuthModal();
  });

  // 로그인 / 회원가입 탭 전환
  elements.authTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      switchAuthTab(tab.dataset.tab);
    });
  });

  // 이메일 인증번호 발송 및 확인
  elements.sendCodeBtn?.addEventListener('click', handleSendVerificationCode);
  elements.verifyCodeBtn?.addEventListener('click', handleVerifyEmailCode);

  // 인증번호 입력칸: 숫자만 입력 제한
  elements.verifyCodeInput?.addEventListener('input', (e) => {
    e.target.value = e.target.value.replace(/[^0-9]/g, '');
  });

  // 로그인 및 회원가입 폼 제출
  elements.loginForm?.addEventListener('submit', handleLogin);
  elements.registerForm?.addEventListener('submit', handleRegister);

  // 프로필 사이드바 열기/닫기
  elements.openProfileBtn?.addEventListener('click', openProfileSidebar);
  elements.closeProfileBtn?.addEventListener('click', closeProfileSidebar);
  elements.profileBackdrop?.addEventListener('click', closeProfileSidebar);

  // 닉네임 변경 토글 및 저장
  elements.toggleNicknameEditBtn?.addEventListener('click', () => {
    const isHidden = elements.nicknameEditBox.hidden;
    elements.nicknameEditBox.hidden = !isHidden;
    if (!isHidden) return;
    elements.newNicknameInput.value = currentUser?.nickname || '';
    elements.newNicknameInput.focus();
  });

  elements.saveNicknameBtn?.addEventListener('click', handleNicknameUpdate);

  // 로그아웃
  elements.logoutBtn?.addEventListener('click', handleLogout);

  // 관리자 회원 관리 모달 열기/닫기
  elements.openMemberModalBtn?.addEventListener('click', openMemberModal);
  elements.closeMemberModalBtn?.addEventListener('click', closeMemberModal);
  elements.memberModalOverlay?.addEventListener('click', (e) => {
    if (e.target === elements.memberModalOverlay) closeMemberModal();
  });

  // ESC 키로 모달/사이드바/패널 닫기
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeProfileSidebar();
      closeMemberModal();
      closeInquiryDrawer();
      closeContentDetailModal();
      closeNotificationDropdown();
      closeAllSubmenus();
    }
  });
}

function closeAllSubmenus(exceptItem = null) {
  elements.navSubmenuItems?.forEach((item) => {
    if (item !== exceptItem) {
      item.classList.remove('open');
      item.querySelector('.nav-parent-btn')?.setAttribute('aria-expanded', 'false');
    }
  });
}

function closeNotificationDropdown() {
  if (!elements.notificationDropdown) return;
  elements.notificationDropdown.hidden = true;
  elements.notificationBellBtn?.setAttribute('aria-expanded', 'false');
}

/* =========================
   04. CONTENT DETAIL MODAL & INQUIRY DRAWER
========================= */
function openContentDetailModal(contentKey) {
  const detail = CONTENT_DETAILS[contentKey];
  if (!detail || !elements.contentDetailModalOverlay) return;

  elements.contentDetailCode.textContent = detail.code;
  elements.contentDetailTitle.textContent = detail.title;
  elements.contentDetailSubtitle.textContent = detail.subtitle;

  const bulletsHtml = detail.points
    .map((pt) => `<li>${escapeHtml(pt)}</li>`)
    .join('');

  elements.contentDetailBody.innerHTML = `
    <p class="content-detail-summary">${escapeHtml(detail.summary)}</p>
    <ul class="content-detail-list">${bulletsHtml}</ul>
    <div class="content-detail-actions">
      <a href="/support.html?mode=write" class="submit-button" style="display:inline-block;text-align:center;text-decoration:none;">관련 문의 작성하기</a>
    </div>
  `;

  elements.contentDetailModalOverlay.classList.add('active');
}

function closeContentDetailModal() {
  elements.contentDetailModalOverlay?.classList.remove('active');
}

function openInquiryDrawer() {
  closeProfileSidebar();
  document.body.classList.add('inquiry-drawer-open');
  elements.inquiryDrawer?.setAttribute('aria-hidden', 'false');

  if (!currentUser) {
    elements.inquiryDrawerList.innerHTML = `
      <div class="empty-state">
        문의목록을 확인하려면 먼저 로그인해 주세요.<br />
        <button type="button" class="drawer-inline-login-btn" id="drawerLoginPromptBtn">로그인하기</button>
      </div>
    `;
    document.getElementById('drawerLoginPromptBtn')?.addEventListener('click', () => {
      closeInquiryDrawer();
      openAuthModal('login');
    });
    return;
  }

  loadDrawerInquiries();
}

function closeInquiryDrawer() {
  document.body.classList.remove('inquiry-drawer-open');
  elements.inquiryDrawer?.setAttribute('aria-hidden', 'true');
}

async function loadDrawerInquiries() {
  if (!currentUser || !elements.inquiryDrawerList) return;
  elements.inquiryDrawerList.innerHTML = '<div class="empty-state">문의 목록을 불러오는 중...</div>';

  try {
    const data = await apiRequest('/inquiries?unassigned=1', { method: 'GET' });
    cachedInquiries = Array.isArray(data.inquiries) ? data.inquiries : [];
    updateDrawerBadgeCount();
    renderDrawerInquiries();
  } catch (err) {
    elements.inquiryDrawerList.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
}

function updateDrawerBadgeCount() {
  if (!elements.inquiryDrawerCountBadge) return;
  const count = cachedInquiries.length;
  elements.inquiryDrawerCountBadge.hidden = count === 0;
  elements.inquiryDrawerCountBadge.textContent = count > 99 ? '99+' : String(count);
}

function formatHandlerSuffix(item) {
  if (item.handlingMode === 'CO_HANDLE' && item.primaryHandlerName && item.gmHandlerName) {
    return ` &lt; 담당자 : ${escapeHtml(item.primaryHandlerName)}, ${escapeHtml(item.gmHandlerName)} &gt;`;
  }
  if (item.primaryHandlerName) {
    return ` &lt; 담당자 : ${escapeHtml(item.primaryHandlerName)} &gt;`;
  }
  if (item.gmHandlerName) {
    return ` &lt; 담당자 : ${escapeHtml(item.gm_handler_name || item.gmHandlerName)} &gt;`;
  }
  return '';
}

function renderDrawerInquiries() {
  if (!elements.inquiryDrawerList) return;

  const filtered = cachedInquiries.filter((item) => {
    if (currentDrawerType === 'ALL') return true;
    return item.inquiryType === currentDrawerType;
  });

  if (filtered.length === 0) {
    const label = INQUIRY_TYPE_LABELS[currentDrawerType] || '선택한 유형';
    elements.inquiryDrawerList.innerHTML = `<div class="empty-state">표시할 ${escapeHtml(label)} 미처리 문의가 없습니다.</div>`;
    return;
  }

  elements.inquiryDrawerList.innerHTML = filtered
    .map((item) => {
      const titleText = `[${escapeHtml(item.inquiryTypeLabel || INQUIRY_TYPE_LABELS[item.inquiryType] || item.inquiryType)}] - ${escapeHtml(item.authorGamertag)}님의 문의입니다.`;
      const handlerSuffix = formatHandlerSuffix(item);
      const statusLabel = INQUIRY_STATUS_LABELS[item.status] || item.status;

      return `
        <a href="/support.html?inquiryId=${encodeURIComponent(item.id)}" class="drawer-inquiry-card">
          <div class="drawer-inquiry-meta">
            <span class="drawer-type-tag">${escapeHtml(item.inquiryTypeLabel || item.inquiryType)}</span>
            <span class="drawer-status-tag">${escapeHtml(statusLabel)}</span>
          </div>
          <div class="drawer-inquiry-title">${titleText}${handlerSuffix}</div>
          <small class="drawer-inquiry-date">${formatDate(item.createdAt)}</small>
        </a>
      `;
    })
    .join('');
}

/* =========================
   05. NOTIFICATIONS & BROWSER PUSH
========================= */
function startNotificationPolling() {
  stopNotificationPolling();
  if (!currentUser) return;
  fetchNotifications();
  notificationTimer = setInterval(fetchNotifications, NOTIFICATION_POLL_INTERVAL_MS);
}

function stopNotificationPolling() {
  if (notificationTimer) {
    clearInterval(notificationTimer);
    notificationTimer = null;
  }
}

async function fetchNotifications() {
  if (!currentUser) return;
  try {
    const data = await apiRequest('/notifications', { method: 'GET' });
    const unreadCount = Number(data.unreadCount || 0);
    const items = Array.isArray(data.notifications) ? data.notifications : [];

    if (elements.notificationBadge) {
      elements.notificationBadge.hidden = unreadCount === 0;
      elements.notificationBadge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
    }

    if (!elements.notificationList) return;
    if (items.length === 0) {
      elements.notificationList.innerHTML = '<div class="notification-empty">새로운 알림이 없습니다.</div>';
      return;
    }

    elements.notificationList.innerHTML = items
      .map((n) => {
        const targetHref = n.inquiryId
          ? `/support.html?inquiryId=${encodeURIComponent(n.inquiryId)}`
          : '/support.html';
        return `
          <div class="notification-item ${n.isRead ? 'is-read' : 'is-unread'}" data-id="${escapeHtml(n.id)}" data-href="${escapeHtml(targetHref)}">
            <strong>${escapeHtml(n.title)}</strong>
            <p>${escapeHtml(n.body)}</p>
            <small>${formatDate(n.createdAt)}</small>
          </div>
        `;
      })
      .join('');

    elements.notificationList.querySelectorAll('.notification-item').forEach((el) => {
      el.addEventListener('click', async () => {
        const notifId = el.dataset.id;
        const href = el.dataset.href;
        try {
          await apiRequest('/notifications/read', {
            method: 'POST',
            body: JSON.stringify({ id: notifId })
          });
        } catch {
          // 무시
        }
        window.location.href = href;
      });
    });
  } catch {
    // 폴링 실패 시 조용히 무시
  }
}

async function handleMarkAllNotificationsRead() {
  if (!currentUser) return;
  try {
    await apiRequest('/notifications/read', {
      method: 'POST',
      body: JSON.stringify({ all: true })
    });
    await fetchNotifications();
  } catch (err) {
    alert(err.message);
  }
}

async function handleEnableBrowserPush() {
  if (!currentUser) return;
  if (!('Notification' in window)) {
    alert('이 브라우저는 알림 기능을 지원하지 않습니다.');
    return;
  }

  try {
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      alert('브라우저 알림 권한이 허용되지 않았습니다.');
      return;
    }

    const endpoint = `browser-push://${currentUser.id}/${Date.now()}`;
    await apiRequest('/push/subscribe', {
      method: 'POST',
      body: JSON.stringify({
        subscription: {
          endpoint,
          permission,
          userAgent: navigator.userAgent
        }
      })
    });

    alert('브라우저 알림 설정이 저장되었습니다.');
  } catch (err) {
    alert(err.message || '브라우저 푸시 설정 중 오류가 발생했습니다.');
  }
}

/* =========================
   06. AUTHENTICATION & EMAIL VERIFICATION
========================= */
function openAuthModal(defaultTab = 'login') {
  resetRegisterVerification();
  switchAuthTab(defaultTab);
  elements.authModalOverlay.classList.add('active');
}

function closeAuthModal() {
  elements.authModalOverlay.classList.remove('active');
  setMessage(elements.loginMessage, '');
  setMessage(elements.registerMessage, '');
}

function switchAuthTab(tabName) {
  elements.authTabs.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  const isLogin = tabName === 'login';
  elements.loginForm.hidden = !isLogin;
  elements.registerForm.hidden = isLogin;

  elements.authModalTitle.textContent = isLogin ? 'LOGIN' : 'REGISTER';
  elements.authModalDesc.textContent = isLogin
    ? '셀레리아팜 계정으로 로그인하세요.'
    : '이메일 인증 후 새로운 계정을 생성하세요.';

  setMessage(elements.loginMessage, '');
  setMessage(elements.registerMessage, '');
}

function resetRegisterVerification() {
  isEmailVerified = false;
  if (!elements.registerForm) return;

  elements.registerForm.reset();
  elements.regEmail.readOnly = false;
  elements.sendCodeBtn.disabled = false;
  elements.sendCodeBtn.textContent = '인증받기';

  elements.verifyCodeBox.style.display = 'none';
  elements.verifyCodeInput.readOnly = false;
  elements.verifyCodeBtn.disabled = false;
  elements.verifyCodeBtn.textContent = '인증완료';

  setMessage(elements.emailVerifyMessage, '');

  elements.regUsername.disabled = true;
  elements.regNickname.disabled = true;
  elements.regPassword.disabled = true;
  elements.regPasswordConfirm.disabled = true;
  elements.registerSubmitBtn.disabled = true;
  elements.registerSubmitBtn.textContent = '이메일 인증 후 가입 가능';
}

async function handleSendVerificationCode() {
  const email = elements.regEmail.value.trim();
  if (!email || !email.includes('@')) {
    setMessage(elements.emailVerifyMessage, '올바른 이메일 주소를 입력해 주세요.');
    elements.regEmail.focus();
    return;
  }

  elements.sendCodeBtn.disabled = true;
  elements.sendCodeBtn.textContent = '발송 중...';
  setMessage(elements.emailVerifyMessage, '');

  try {
    const data = await apiRequest('/send-code', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });

    setMessage(elements.emailVerifyMessage, data.message || '인증번호를 보냈습니다.', 'success');
    elements.verifyCodeBox.style.display = 'flex';
    elements.verifyCodeInput.value = '';
    elements.verifyCodeInput.focus();

    elements.sendCodeBtn.textContent = '재발송';
    elements.sendCodeBtn.disabled = false;
  } catch (err) {
    setMessage(elements.emailVerifyMessage, err.message);
    elements.sendCodeBtn.textContent = '인증받기';
    elements.sendCodeBtn.disabled = false;
  }
}

async function handleVerifyEmailCode() {
  const email = elements.regEmail.value.trim();
  const code = elements.verifyCodeInput.value.trim();

  if (!/^\d{6}$/.test(code)) {
    setMessage(elements.emailVerifyMessage, '인증번호 6자리 숫자를 입력해 주세요.');
    elements.verifyCodeInput.focus();
    return;
  }

  elements.verifyCodeBtn.disabled = true;
  elements.verifyCodeBtn.textContent = '확인 중...';

  try {
    const data = await apiRequest('/verify-code', {
      method: 'POST',
      body: JSON.stringify({ email, code }),
    });

    isEmailVerified = true;
    setMessage(elements.emailVerifyMessage, data.message || '인증이 완료되었습니다.', 'success');

    elements.regEmail.readOnly = true;
    elements.sendCodeBtn.disabled = true;
    elements.verifyCodeInput.readOnly = true;
    elements.verifyCodeBtn.textContent = '완료됨';

    elements.regUsername.disabled = false;
    elements.regNickname.disabled = false;
    elements.regPassword.disabled = false;
    elements.regPasswordConfirm.disabled = false;
    elements.registerSubmitBtn.disabled = false;
    elements.registerSubmitBtn.textContent = 'REGISTER';

    elements.regUsername.focus();
  } catch (err) {
    setMessage(elements.emailVerifyMessage, err.message);
    elements.verifyCodeBtn.disabled = false;
    elements.verifyCodeBtn.textContent = '인증완료';
  }
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!username || !password) {
    setMessage(elements.loginMessage, '게이머태그(아이디)와 비밀번호를 모두 입력해 주세요.');
    return;
  }

  elements.loginSubmitBtn.disabled = true;
  setMessage(elements.loginMessage, '로그인 확인 중...', 'info');

  try {
    await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    await restoreSession();
    elements.loginForm.reset();
    closeAuthModal();
  } catch (err) {
    setMessage(elements.loginMessage, err.message);
  } finally {
    elements.loginSubmitBtn.disabled = false;
  }
}

async function handleRegister(e) {
  e.preventDefault();

  if (!isEmailVerified) {
    setMessage(elements.registerMessage, '먼저 이메일 인증을 완료해 주세요.');
    return;
  }

  const email = elements.regEmail.value.trim();
  const username = elements.regUsername.value.trim();
  const nickname = elements.regNickname.value.trim();
  const password = elements.regPassword.value;
  const passwordConfirm = elements.regPasswordConfirm.value;

  if (password !== passwordConfirm) {
    setMessage(elements.registerMessage, '비밀번호가 일치하지 않습니다.');
    return;
  }

  if (password.length < 8) {
    setMessage(elements.registerMessage, '비밀번호는 8자 이상이어야 합니다.');
    return;
  }

  elements.registerSubmitBtn.disabled = true;
  setMessage(elements.registerMessage, '회원가입 처리 중...', 'info');

  try {
    await apiRequest('/register', {
      method: 'POST',
      body: JSON.stringify({ email, username, nickname, password, passwordConfirm }),
    });

    resetRegisterVerification();
    switchAuthTab('login');
    document.getElementById('loginUsername').value = username;
    setMessage(elements.loginMessage, '회원가입이 완료되었습니다. 로그인해 주세요.', 'success');
  } catch (err) {
    setMessage(elements.registerMessage, err.message);
    elements.registerSubmitBtn.disabled = false;
  }
}

async function restoreSession() {
  try {
    const data = await apiRequest('/me', { method: 'GET' });
    currentUser = data.loggedIn ? data.user : null;
  } catch {
    currentUser = null;
  }

  updateAuthUI();

  if (currentUser) {
    startNotificationPolling();
    loadDrawerInquiries();
  } else {
    stopNotificationPolling();
    cachedInquiries = [];
    updateDrawerBadgeCount();
  }
}

async function handleLogout() {
  try {
    await apiRequest('/logout', { method: 'POST' });
  } catch {
    // 무시
  }
  currentUser = null;
  stopNotificationPolling();
  closeNotificationDropdown();
  closeProfileSidebar();
  updateAuthUI();
  if (elements.inquiryDrawerList) {
    elements.inquiryDrawerList.innerHTML = '<div class="empty-state">로그인 후 접근 가능한 문의 목록을 확인할 수 있습니다.</div>';
  }
  cachedInquiries = [];
  updateDrawerBadgeCount();
}

/* =========================
   07. PROFILE & UI SYNC
========================= */
function updateAuthUI() {
  const isLoggedIn = Boolean(currentUser);
  const navGuideMenu = document.getElementById('navGuideMenu');
  const navAdminMenu = document.getElementById('navAdminMenu');

  elements.openAuthBtn.hidden = isLoggedIn;
  elements.openProfileBtn.hidden = !isLoggedIn;
  if (elements.notificationWrapper) {
    elements.notificationWrapper.hidden = !isLoggedIn;
  }

  if (!isLoggedIn) {
    if (navGuideMenu) navGuideMenu.hidden = true;
    if (navAdminMenu) navAdminMenu.hidden = true;
    elements.adminMenuSection.hidden = true;
    if (elements.staffQuickMenuSection) elements.staffQuickMenuSection.hidden = true;
    if (elements.openArchiveLinkBtn) elements.openArchiveLinkBtn.hidden = true;
    if (elements.openStatsLinkBtn) elements.openStatsLinkBtn.hidden = true;
    if (typeof syncNoticeWritePermission === 'function') syncNoticeWritePermission();
    return;
  }

  const displayNick = currentUser.nickname || currentUser.username;
  const role = (currentUser.role || 'USER').toUpperCase();
  const isGMOrMaster = role === 'GM' || currentUser.isMasterGM;

  // GUIDE 메뉴: USER는 숨김 (GUIDE, MANAGER, GM만 표시)
  if (navGuideMenu) {
    navGuideMenu.hidden = !(role === 'GUIDE' || role === 'MANAGER' || isGMOrMaster);
  }

  // 서버운영진 메뉴: USER, GUIDE는 숨김 (MANAGER, GM만 표시)
  if (navAdminMenu) {
    navAdminMenu.hidden = !(role === 'MANAGER' || isGMOrMaster);
  }

  elements.profileNickname.textContent = displayNick;
  elements.profileRoleBadge.textContent = currentUser.roleName || role;
  elements.profileUsername.textContent = currentUser.username || '-';
  elements.profileNicknameText.textContent = displayNick;
  elements.profileCreatedAt.textContent = formatDate(currentUser.createdAt || currentUser.created_at);

  const isStaff = role === 'GM' || role === 'MANAGER';
  if (elements.staffQuickMenuSection) {
    elements.staffQuickMenuSection.hidden = !isStaff;
  }
  if (elements.openArchiveLinkBtn) {
    elements.openArchiveLinkBtn.hidden = !currentUser.canViewArchive;
  }
  if (elements.openStatsLinkBtn) {
    elements.openStatsLinkBtn.hidden = !currentUser.canViewStats;
  }

  // GM 권한일 경우 회원 관리 버튼 노출
  elements.adminMenuSection.hidden = !currentUser.canManageRoles;
  if (typeof syncNoticeWritePermission === 'function') syncNoticeWritePermission();
}

function openProfileSidebar() {
  if (!currentUser) return;
  closeInquiryDrawer();
  elements.nicknameEditBox.hidden = true;
  document.body.classList.add('profile-panel-open');
  elements.profileSidebar.setAttribute('aria-hidden', 'false');
}

function closeProfileSidebar() {
  document.body.classList.remove('profile-panel-open');
  elements.profileSidebar.setAttribute('aria-hidden', 'true');
  elements.nicknameEditBox.hidden = true;
}

async function handleNicknameUpdate() {
  const newNickname = elements.newNicknameInput.value.trim();

  if (!newNickname) {
    alert('변경할 닉네임을 입력해 주세요.');
    return;
  }

  elements.saveNicknameBtn.disabled = true;

  try {
    const data = await apiRequest('/profile/nickname', {
      method: 'POST',
      body: JSON.stringify({ nickname: newNickname }),
    });

    currentUser.nickname = data.user?.nickname || newNickname;
    updateAuthUI();
    elements.nicknameEditBox.hidden = true;
    alert('닉네임이 성공적으로 변경되었습니다.');
  } catch (err) {
    alert(err.message);
  } finally {
    elements.saveNicknameBtn.disabled = false;
  }
}

/* =========================
   08. ADMIN MEMBER MANAGEMENT
========================= */
async function openMemberModal() {
  closeProfileSidebar();
  elements.memberModalOverlay.classList.add('active');
  elements.memberListContainer.innerHTML = '';
  setMessage(elements.memberModalMessage, '회원 목록을 불러오는 중...', 'info');

  try {
    const data = await apiRequest('/admin/members', { method: 'GET' });
    const members = data.members || [];
    setMessage(elements.memberModalMessage, '');
    renderMemberList(members);
  } catch (err) {
    setMessage(elements.memberModalMessage, err.message);
  }
}

function closeMemberModal() {
  elements.memberModalOverlay.classList.remove('active');
}

function renderMemberList(users) {
  if (!Array.isArray(users) || users.length === 0) {
    elements.memberListContainer.innerHTML = '<div class="empty-state">등록된 회원이 없습니다.</div>';
    return;
  }

  elements.memberListContainer.innerHTML = users
    .map((user) => {
      const currentRole = (user.role || 'USER').toUpperCase();
      return `
        <div class="member-card" data-user-id="${escapeHtml(String(user.id))}">
          <div class="member-card-info">
            <strong>${escapeHtml(user.nickname || user.username)}</strong>
            <p>게이머태그: ${escapeHtml(user.username)}</p>
            <small>가입일: ${formatDate(user.createdAt || user.created_at)}</small>
          </div>
          <div class="member-role-area">
            <select aria-label="회원 등급 선택" ${user.isMasterGM ? 'disabled' : ''}>
              <option value="USER" ${currentRole === 'USER' ? 'selected' : ''}>USER</option>
              <option value="GUIDE" ${currentRole === 'GUIDE' ? 'selected' : ''}>GUIDE</option>
              <option value="MANAGER" ${currentRole === 'MANAGER' ? 'selected' : ''}>MANAGER</option>
              <option value="GM" ${currentRole === 'GM' ? 'selected' : ''}>GM</option>
            </select>
            <button type="button" class="save-role-btn" ${user.isMasterGM ? 'disabled' : ''}>저장</button>
          </div>
        </div>
      `;
    })
    .join('');

  elements.memberListContainer.querySelectorAll('.save-role-btn').forEach((btn) => {
    btn.addEventListener('click', async (e) => {
      const card = e.target.closest('.member-card');
      const userId = card.dataset.userId;
      const newRole = card.querySelector('select').value;

      btn.disabled = true;
      try {
        await apiRequest('/admin/members/role', {
          method: 'POST',
          body: JSON.stringify({ userId, role: newRole }),
        });
        setMessage(elements.memberModalMessage, '회원 권한이 변경되었습니다.', 'success');
      } catch (err) {
        setMessage(elements.memberModalMessage, err.message);
      } finally {
        btn.disabled = false;
      }
    });
  });
}

/* =========================
   09. UTILITIES
========================= */
function setMessage(el, text, type = 'error') {
  if (!el) return;
  el.textContent = text;
  el.dataset.type = type;
}

function formatDate(value) {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return date.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
/* =========================
   10. ANNOUNCEMENTS (NOTICE) SYSTEM
========================= */

const NOTICE_CATEGORY_LABELS = {
  ALL: '전체',
  GENERAL: '전체공지',
  POLICY: '서버운영방침',
  PATCH: '패치노트'
};

let allNotices = [];
let selectedNoticeCategory = 'ALL';

// DOM 로드 시 공지사항 초기화
document.addEventListener('DOMContentLoaded', () => {
  initNoticeSystem();
});

function initNoticeSystem() {
  const noticeSection = findNoticeSection();
  if (!noticeSection) return;

  bindNoticeCategoryTabs(noticeSection);
  bindNoticeWriteForm(noticeSection);
  loadNotices();
}

function findNoticeSection() {
  // ID가 notice / announcements 인 섹션 우선 탐색, 없으면 텍스트로 탐색
  return (
    document.getElementById('notice') ||
    document.getElementById('announcements') ||
    Array.from(document.querySelectorAll('section')).find((sec) =>
      sec.textContent.includes('ANNOUNCEMENTS') || sec.textContent.includes('공지사항을 불러오는 중입니다')
    )
  );
}

function bindNoticeCategoryTabs(section) {
  // 상단 메뉴 및 공지 섹션 내 카테고리 버튼/링크 연결
  const categoryMap = {
    '전체': 'ALL',
    '전체공지': 'GENERAL',
    '서버운영방침': 'POLICY',
    '패치노트': 'PATCH'
  };

  const clickableItems = section.querySelectorAll('button, a');
  clickableItems.forEach((btn) => {
    const label = btn.textContent.trim();
    if (categoryMap[label] && !btn.closest('form')) {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        selectedNoticeCategory = categoryMap[label];

        clickableItems.forEach((b) => {
          if (categoryMap[b.textContent.trim()]) {
            b.classList.remove('active');
          }
        });
        btn.classList.add('active');

        hideNoticeDetail(section);
        renderNoticeList();
      });
    }
  });

  // 상단 네비게이션 하위 메뉴에서 공지 카테고리 클릭 시에도 필터 적용
  document.querySelectorAll('.nav-submenu a').forEach((link) => {
    const label = link.textContent.trim();
    if (categoryMap[label]) {
      link.addEventListener('click', () => {
        selectedNoticeCategory = categoryMap[label];
        hideNoticeDetail(section);
        renderNoticeList();
      });
    }
  });
}

async function loadNotices() {
  const section = findNoticeSection();
  if (!section) return;

  try {
    const data = await apiRequest('/notices', { method: 'GET' });
    allNotices = Array.isArray(data.notices) ? data.notices : [];
    renderNoticeList();
  } catch (err) {
    const listArea = getNoticeListContainer(section);
    if (listArea) {
      listArea.innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
    }
  }
}

function getNoticeListContainer(section) {
  return (
    document.getElementById('noticeListContainer') ||
    document.getElementById('noticeList') ||
    Array.from(section.querySelectorAll('div')).find((div) =>
      div.textContent.trim().includes('공지사항을 불러오는 중입니다')
    )
  );
}

function getNoticeDetailContainer(section) {
  return (
    document.getElementById('noticeDetailContainer') ||
    document.getElementById('noticeDetail') ||
    Array.from(section.querySelectorAll('div')).find((div) =>
      div.textContent.includes('목록으로 돌아가기')
    )
  );
}

function renderNoticeList() {
  const section = findNoticeSection();
  if (!section) return;

  const listContainer = getNoticeListContainer(section);
  if (!listContainer) return;

  const filtered = allNotices.filter((n) => {
    if (selectedNoticeCategory === 'ALL') return true;
    return n.category === selectedNoticeCategory;
  });

  if (filtered.length === 0) {
    listContainer.innerHTML = '<div class="empty-state">등록된 공지사항이 없습니다.</div>';
    return;
  }

  listContainer.innerHTML = filtered
    .map((notice) => {
      const badgeLabel = notice.categoryLabel || NOTICE_CATEGORY_LABELS[notice.category] || '공지';
      return `
        <div class="content-card clickable-card notice-item-card" data-notice-id="${escapeHtml(notice.id)}" style="margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <span style="font-size:0.75rem;font-weight:700;color:var(--accent);">[${escapeHtml(badgeLabel)}]</span>
            <small style="font-size:0.74rem;color:var(--text-muted);">${formatDate(notice.createdAt)}</small>
          </div>
          <h3 style="margin:0.3rem 0;font-size:1.02rem;color:var(--text-main);">${escapeHtml(notice.title)}</h3>
          <p style="font-size:0.84rem;color:var(--text-sub);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">
            ${escapeHtml(notice.content)}
          </p>
          <span class="card-more-hint">자세히보기 →</span>
        </div>
      `;
    })
    .join('');

  listContainer.querySelectorAll('.notice-item-card').forEach((card) => {
    card.addEventListener('click', () => {
      const notice = allNotices.find((n) => n.id === card.dataset.noticeId);
      if (notice) showNoticeDetail(section, notice);
    });
  });
}

function showNoticeDetail(section, notice) {
  const listContainer = getNoticeListContainer(section);
  const detailContainer = getNoticeDetailContainer(section);
  if (!detailContainer) return;

  if (listContainer) listContainer.hidden = true;
  detailContainer.hidden = false;

  const badgeLabel = notice.categoryLabel || NOTICE_CATEGORY_LABELS[notice.category] || '공지';

  detailContainer.innerHTML = `
    <div class="about-content" style="text-align:left;max-width:820px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid var(--card-border);">
        <span style="font-size:0.8rem;font-weight:700;color:var(--accent);">[${escapeHtml(badgeLabel)}]</span>
        <span style="font-size:0.78rem;color:var(--text-muted);">
          작성자: ${escapeHtml(notice.authorName || '운영진')} · ${formatDate(notice.createdAt)}
        </span>
      </div>
      <h3 style="font-size:1.25rem;color:var(--text-main);margin-bottom:1.2rem;">${escapeHtml(notice.title)}</h3>
      <div style="font-size:0.92rem;color:var(--text-sub);white-space:pre-wrap;word-break:break-word;line-height:1.8;min-height:120px;">${escapeHtml(notice.content)}</div>
      <div style="margin-top:2rem;padding-top:1rem;border-top:1px solid var(--card-border);">
        <button type="button" id="backToNoticeListBtn" class="header-button">← 목록으로 돌아가기</button>
      </div>
    </div>
  `;

  document.getElementById('backToNoticeListBtn')?.addEventListener('click', () => {
    hideNoticeDetail(section);
  });
}

function hideNoticeDetail(section) {
  const listContainer = getNoticeListContainer(section);
  const detailContainer = getNoticeDetailContainer(section);
  if (detailContainer) detailContainer.hidden = true;
  if (listContainer) listContainer.hidden = false;
}

function bindNoticeWriteForm(section) {
  const writeForm =
    document.getElementById('noticeWriteForm') ||
    section.querySelector('form');

  if (!writeForm) return;

  // 권한 동기화 함수 (로그인/로그아웃 시 호출)
  syncNoticeWritePermission();

  writeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!currentUser) {
      alert('로그인이 필요합니다.');
      return;
    }

    const selectEl = writeForm.querySelector('select');
    const titleInput = writeForm.querySelector('input[type="text"], input:not([type])');
    const contentTextarea = writeForm.querySelector('textarea');
    const submitBtn = writeForm.querySelector('button[type="submit"], button');

    const category = selectEl?.value || 'GENERAL';
    const title = titleInput?.value.trim() || '';
    const content = contentTextarea?.value.trim() || '';

    if (!title || !content) {
      alert('공지 제목과 내용을 모두 입력해 주세요.');
      return;
    }

    if (submitBtn) submitBtn.disabled = true;

    try {
      const res = await apiRequest('/notices', {
        method: 'POST',
        body: JSON.stringify({ category, title, content })
      });

      alert(res.message || '공지사항이 등록되었습니다.');
      writeForm.reset();
      await loadNotices();
    } catch (err) {
      alert(err.message);
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
}

function syncNoticeWritePermission() {
  const section = findNoticeSection();
  if (!section) return;

  const writeForm = document.getElementById('noticeWriteForm') || section.querySelector('form');
  if (!writeForm) return;

  const writeWrapper = writeForm.parentElement;
  const role = (currentUser?.role || '').toUpperCase();
  const canWrite = Boolean(currentUser && (role === 'GM' || role === 'MANAGER' || currentUser.isMasterGM));

  if (writeWrapper && writeWrapper !== section) {
    writeWrapper.hidden = !canWrite;
  } else {
    writeForm.hidden = !canWrite;
  }
}
