/* =========================================================
   SELERIA FARM — MAIN CLIENT SCRIPT
========================================================= */

// 백엔드 API 기본 경로 (Cloudflare Worker 주소가 별도라면 여기에 입력)
const API_BASE_URL = '/api';

// 전역 상태
let currentUser = null;

// DOM 요소 참조
const elements = {
  // 테마 및 모바일 메뉴
  themeToggle: document.getElementById('themeToggle'),
  menuToggle: document.getElementById('menuToggle'),
  mainNav: document.getElementById('mainNav'),
  supportBtn: document.getElementById('supportBtn'),

  // 상단 버튼
  openAuthBtn: document.getElementById('openAuthBtn'),
  openProfileBtn: document.getElementById('openProfileBtn'),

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
  const token = localStorage.getItem('seleria_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

  // 모바일 메뉴 토글
  elements.menuToggle?.addEventListener('click', () => {
    elements.mainNav.classList.toggle('active');
  });

  // 모바일 메뉴 링크 클릭 시 자동 닫기
  elements.mainNav?.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      elements.mainNav.classList.remove('active');
    });
  });

  // 고객지원 버튼
  elements.supportBtn?.addEventListener('click', () => {
    alert('셀레리아팜 고객지원 및 문의는 공식 디스코드 채널을 이용해 주세요.');
  });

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

  // ESC 키로 모달/사이드바 닫기
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAuthModal();
      closeProfileSidebar();
      closeMemberModal();
    }
  });
}

/* =========================
   04. AUTHENTICATION
========================= */
function openAuthModal(defaultTab = 'login') {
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
    : '새로운 계정을 생성하고 셀레리아팜에 합류하세요.';

  setMessage(elements.loginMessage, '');
  setMessage(elements.registerMessage, '');
}

async function handleLogin(e) {
  e.preventDefault();
  const username = document.getElementById('loginUsername').value.trim();
  const password = document.getElementById('loginPassword').value;

  if (!username || !password) {
    setMessage(elements.loginMessage, '아이디와 비밀번호를 모두 입력해 주세요.');
    return;
  }

  elements.loginSubmitBtn.disabled = true;
  setMessage(elements.loginMessage, '로그인 확인 중...', 'info');

  try {
    const data = await apiRequest('/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });

    if (data.token) {
      localStorage.setItem('seleria_token', data.token);
    }

    currentUser = data.user;
    updateAuthUI();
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
  const username = document.getElementById('regUsername').value.trim();
  const nickname = document.getElementById('regNickname').value.trim();
  const password = document.getElementById('regPassword').value;
  const passwordConfirm = document.getElementById('regPasswordConfirm').value;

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
      body: JSON.stringify({ username, nickname, password }),
    });

    elements.registerForm.reset();
    switchAuthTab('login');
    document.getElementById('loginUsername').value = username;
    setMessage(elements.loginMessage, '회원가입이 완료되었습니다. 로그인해 주세요.', 'success');
  } catch (err) {
    setMessage(elements.registerMessage, err.message);
  } finally {
    elements.registerSubmitBtn.disabled = false;
  }
}

async function restoreSession() {
  const token = localStorage.getItem('seleria_token');
  if (!token) {
    updateAuthUI();
    return;
  }

  try {
    const data = await apiRequest('/me', { method: 'GET' });
    currentUser = data.user || data;
  } catch {
    localStorage.removeItem('seleria_token');
    currentUser = null;
  }

  updateAuthUI();
}

function handleLogout() {
  localStorage.removeItem('seleria_token');
  currentUser = null;
  closeProfileSidebar();
  updateAuthUI();
}

/* =========================
   05. PROFILE & UI SYNC
========================= */
function updateAuthUI() {
  const isLoggedIn = Boolean(currentUser);

  elements.openAuthBtn.hidden = isLoggedIn;
  elements.openProfileBtn.hidden = !isLoggedIn;

  if (!isLoggedIn) {
    elements.adminMenuSection.hidden = true;
    return;
  }

  const displayNick = currentUser.nickname || currentUser.username;
  const role = (currentUser.role || 'MEMBER').toUpperCase();

  elements.profileNickname.textContent = displayNick;
  elements.profileRoleBadge.textContent = role;
  elements.profileUsername.textContent = currentUser.username || '-';
  elements.profileNicknameText.textContent = displayNick;
  elements.profileCreatedAt.textContent = formatDate(currentUser.created_at || currentUser.createdAt);

  // 관리자(ADMIN) 권한일 경우 회원 관리 버튼 노출
  elements.adminMenuSection.hidden = role !== 'ADMIN';
}

function openProfileSidebar() {
  if (!currentUser) return;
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

  if (newNickname.length < 2 || newNickname.length > 12) {
    alert('닉네임은 2자 이상 12자 이하로 입력해 주세요.');
    return;
  }

  elements.saveNicknameBtn.disabled = true;

  try {
    const data = await apiRequest('/me/nickname', {
      method: 'PATCH',
      body: JSON.stringify({ nickname: newNickname }),
    });

    currentUser.nickname = data.nickname || newNickname;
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
   06. ADMIN MEMBER MANAGEMENT
========================= */
async function openMemberModal() {
  closeProfileSidebar();
  elements.memberModalOverlay.classList.add('active');
  elements.memberListContainer.innerHTML = '';
  setMessage(elements.memberModalMessage, '회원 목록을 불러오는 중...', 'info');

  try {
    const data = await apiRequest('/admin/users', { method: 'GET' });
    const users = data.users || data || [];
    setMessage(elements.memberModalMessage, '');
    renderMemberList(users);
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
      const currentRole = (user.role || 'MEMBER').toUpperCase();
      const userId = user.id ?? user.username;
      return `
        <div class="member-card" data-user-id="${escapeHtml(String(userId))}">
          <div class="member-card-info">
            <strong>${escapeHtml(user.nickname || user.username)}</strong>
            <p>아이디: ${escapeHtml(user.username)}</p>
            <small>가입일: ${formatDate(user.created_at || user.createdAt)}</small>
          </div>
          <div class="member-role-area">
            <select aria-label="회원 등급 선택">
              <option value="MEMBER" ${currentRole === 'MEMBER' ? 'selected' : ''}>MEMBER</option>
              <option value="VIP" ${currentRole === 'VIP' ? 'selected' : ''}>VIP</option>
              <option value="STAFF" ${currentRole === 'STAFF' ? 'selected' : ''}>STAFF</option>
              <option value="ADMIN" ${currentRole === 'ADMIN' ? 'selected' : ''}>ADMIN</option>
            </select>
            <button type="button" class="save-role-btn">저장</button>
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
        await apiRequest(`/admin/users/${encodeURIComponent(userId)}/role`, {
          method: 'PATCH',
          body: JSON.stringify({ role: newRole }),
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
   07. UTILITIES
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
