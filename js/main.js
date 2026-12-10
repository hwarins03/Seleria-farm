/* =========================================================
   SELERIA FARM - MAIN FRONTEND SCRIPT
   ========================================================= */

document.addEventListener("DOMContentLoaded", () => {
  /* =========================
     1. DOM 요소 참조
  ========================= */
  // 헤더 & 네비게이션
  const menuToggle = document.getElementById("menuToggle");
  const mainNav = document.getElementById("mainNav");
  const themeButton = document.getElementById("themeButton");
  const loginButton = document.getElementById("loginButton");
  const profileButton = document.getElementById("profileButton");
  const adminButton = document.getElementById("adminButton");

  // 프로필 사이드바
  const profileBackdrop = document.getElementById("profileBackdrop");
  const profileSidebar = document.getElementById("profileSidebar");
  const closeProfileButton = document.getElementById("closeProfileButton");
  const profileUsername = document.getElementById("profileUsername");
  const profileRank = document.getElementById("profileRank");
  const profileNickname = document.getElementById("profileNickname");
  const profileUsernameInfo = document.getElementById("profileUsernameInfo");
  const profileEmail = document.getElementById("profileEmail");
  const profileJoined = document.getElementById("profileJoined");
  const profileRoleName = document.getElementById("profileRoleName");
  const profileManagement = document.getElementById("profileManagement");
  const openMemberManagement = document.getElementById("openMemberManagement");
  const logoutButton = document.getElementById("logoutButton");

  // 로그인 & 회원가입 모달
  const authModal = document.getElementById("authModal");
  const closeAuthModal = document.getElementById("closeAuthModal");
  const authTitle = document.getElementById("authTitle");
  const authDescription = document.getElementById("authDescription");
  const showLoginTab = document.getElementById("showLoginTab");
  const showRegisterTab = document.getElementById("showRegisterTab");
  const loginForm = document.getElementById("loginForm");
  const registerForm = document.getElementById("registerForm");
  const loginMessage = document.getElementById("loginMessage");
  const registerMessage = document.getElementById("registerMessage");

  // 회원 관리 모달 (관리자용)
  const memberModal = document.getElementById("memberModal");
  const closeMemberModal = document.getElementById("closeMemberModal");
  const memberList = document.getElementById("memberList");
  const memberMessage = document.getElementById("memberMessage");

  // 공개 프로필 모달
  const memberProfileModal = document.getElementById("memberProfileModal");
  const closeMemberProfileModal = document.getElementById("closeMemberProfileModal");

  let currentUser = null;

  /* =========================
     2. 유틸리티 함수
  ========================= */
  function setMessage(element, text, type = "error") {
    if (!element) return;
    element.textContent = text;
    element.dataset.type = type;
  }

  function formatDate(isoString) {
    if (!isoString) return "-";
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
  }

  function openModal(modal) {
    if (!modal) return;
    modal.classList.add("active");
    modal.setAttribute("aria-hidden", "false");
  }

  function closeModal(modal) {
    if (!modal) return;
    modal.classList.remove("active");
    modal.setAttribute("aria-hidden", "true");
  }

  function openProfileSidebar() {
    document.body.classList.add("profile-panel-open");
    if (profileSidebar) profileSidebar.setAttribute("aria-hidden", "false");
  }

  function closeProfileSidebar() {
    document.body.classList.remove("profile-panel-open");
    if (profileSidebar) profileSidebar.setAttribute("aria-hidden", "true");
  }

  /* =========================
     3. 테마 전환 (다크 / 라이트)
  ========================= */
  function applyTheme(theme) {
    if (theme === "light") {
      document.body.dataset.theme = "light";
      if (themeButton) themeButton.textContent = "☾";
    } else {
      delete document.body.dataset.theme;
      if (themeButton) themeButton.textContent = "☼";
    }
    localStorage.setItem("seleria_theme", theme);
  }

  const savedTheme = localStorage.getItem("seleria_theme") || "dark";
  applyTheme(savedTheme);

  themeButton?.addEventListener("click", () => {
    const isLight = document.body.dataset.theme === "light";
    applyTheme(isLight ? "dark" : "light");
  });

  /* =========================
     4. 모바일 메뉴 토글
  ========================= */
  menuToggle?.addEventListener("click", () => {
    const isOpen = mainNav?.classList.toggle("active");
    menuToggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
  });

  mainNav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      mainNav.classList.remove("active");
      menuToggle?.setAttribute("aria-expanded", "false");
    });
  });

  /* =========================
     5. UI 로그인 상태 반영
  ========================= */
  function updateAuthUI(user) {
    currentUser = user;

    if (user) {
      if (loginButton) loginButton.hidden = true;
      if (profileButton) profileButton.hidden = false;

      if (profileUsername) profileUsername.textContent = user.nickname || user.username;
      if (profileRank) profileRank.textContent = user.role || "USER";
      if (profileNickname) profileNickname.textContent = user.nickname || "-";
      if (profileUsernameInfo) profileUsernameInfo.textContent = user.username || "-";
      if (profileEmail) profileEmail.textContent = user.email || "-";
      if (profileJoined) profileJoined.textContent = formatDate(user.createdAt);
      if (profileRoleName) profileRoleName.textContent = user.roleName || "일반 회원";

      const canManage = Boolean(user.canManageRoles || user.role === "GM");
      if (adminButton) adminButton.hidden = !canManage;
      if (profileManagement) profileManagement.hidden = !canManage;
    } else {
      if (loginButton) loginButton.hidden = false;
      if (profileButton) profileButton.hidden = true;
      if (adminButton) adminButton.hidden = true;
      if (profileManagement) profileManagement.hidden = true;
      closeProfileSidebar();
    }
  }

  /* =========================
     6. 세션 확인 (/api/me)
  ========================= */
  async function checkSession() {
    try {
      const response = await fetch("/api/me", {
        method: "GET",
        credentials: "same-origin"
      });
      const data = await response.json();

      if (data.success && data.loggedIn && data.user) {
        updateAuthUI(data.user);
      } else {
        updateAuthUI(null);
      }
    } catch (error) {
      console.error("세션 확인 실패:", error);
      updateAuthUI(null);
    }
  }

  /* =========================
     7. 로그인 / 회원가입 탭 & 모달 제어
  ========================= */
  function switchAuthTab(mode) {
    setMessage(loginMessage, "");
    setMessage(registerMessage, "");

    if (mode === "register") {
      showLoginTab?.classList.remove("active");
      showRegisterTab?.classList.add("active");
      if (loginForm) loginForm.hidden = true;
      if (registerForm) registerForm.hidden = false;
      if (authTitle) authTitle.textContent = "REGISTER";
      if (authDescription) authDescription.textContent = "셀레리아팜의 새로운 주민이 되어주세요";
    } else {
      showRegisterTab?.classList.remove("active");
      showLoginTab?.classList.add("active");
      if (registerForm) registerForm.hidden = true;
      if (loginForm) loginForm.hidden = false;
      if (authTitle) authTitle.textContent = "LOGIN";
      if (authDescription) authDescription.textContent = "셀레리아에 오신 것을 환영합니다";
    }
  }

  loginButton?.addEventListener("click", () => {
    switchAuthTab("login");
    openModal(authModal);
  });

  closeAuthModal?.addEventListener("click", () => closeModal(authModal));
  authModal?.addEventListener("click", (e) => {
    if (e.target === authModal) closeModal(authModal);
  });

  showLoginTab?.addEventListener("click", () => switchAuthTab("login"));
  showRegisterTab?.addEventListener("click", () => switchAuthTab("register"));

  /* =========================
     8. 로그인 처리 (/api/login)
  ========================= */
  loginForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const username = document.getElementById("loginUsername")?.value.trim();
    const password = document.getElementById("loginPassword")?.value;

    if (!username || !password) {
      setMessage(loginMessage, "게이머태그와 비밀번호를 입력해 주세요.", "error");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    setMessage(loginMessage, "로그인 중입니다...", "info");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setMessage(loginMessage, data.error || "로그인에 실패했습니다.", "error");
        return;
      }

      setMessage(loginMessage, "로그인되었습니다!", "success");
      loginForm.reset();
      await checkSession();

      setTimeout(() => {
        closeModal(authModal);
      }, 400);
    } catch (error) {
      console.error("로그인 요청 오류:", error);
      setMessage(loginMessage, "서버와 연결할 수 없습니다.", "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

 /* =========================
     9. 회원가입 처리 (/api/register)
  ========================= */
  registerForm?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const email = document.getElementById("registerEmail")?.value.trim();
    const username = document.getElementById("registerUsername")?.value.trim();
    const nickname = document.getElementById("registerNickname")?.value.trim();
    const password = document.getElementById("registerPassword")?.value;
    const passwordConfirm = document.getElementById("registerPasswordConfirm")?.value;

    if (password !== passwordConfirm) {
      setMessage(registerMessage, "비밀번호가 일치하지 않습니다.", "error");
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    setMessage(registerMessage, "계정을 생성하는 중입니다...", "info");

    try {
      const response = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email,
          username,
          nickname,
          password,
          passwordConfirm
        })
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setMessage(registerMessage, data.error || "회원가입에 실패했습니다.", "error");
        return;
      }

      registerForm.reset();
      switchAuthTab("login");
      setMessage(loginMessage, "회원가입이 완료되었습니다. 로그인해 주세요.", "success");
    } catch (error) {
      console.error("회원가입 요청 오류:", error);
      setMessage(registerMessage, "서버와 연결할 수 없습니다.", "error");
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  /* =========================
     10. 프로필 사이드바 & 로그아웃 (/api/logout)
  ========================= */
  profileButton?.addEventListener("click", openProfileSidebar);
  closeProfileButton?.addEventListener("click", closeProfileSidebar);
  profileBackdrop?.addEventListener("click", closeProfileSidebar);

  logoutButton?.addEventListener("click", async () => {
    logoutButton.disabled = true;
    try {
      await fetch("/api/logout", {
        method: "POST",
        credentials: "same-origin"
      });
      updateAuthUI(null);
    } catch (error) {
      console.error("로그아웃 오류:", error);
    } finally {
      logoutButton.disabled = false;
    }
  });

  /* =========================
     11. 관리자 회원 목록 & 권한 변경
  ========================= */
  async function loadMemberList() {
    if (!memberList) return;
    memberList.innerHTML = '<div class="empty-state">회원 정보를 불러오는 중입니다.</div>';
    setMessage(memberMessage, "");

    try {
      const response = await fetch("/api/admin/members", {
        method: "GET",
        credentials: "same-origin"
      });
      const data = await response.json();

      if (!response.ok || !data.success) {
        memberList.innerHTML = '<div class="empty-state">' + (data.error || "불러오기 실패") + '</div>';
        return;
      }

      if (!data.members || data.members.length === 0) {
        memberList.innerHTML = '<div class="empty-state">등록된 회원이 없습니다.</div>';
        return;
      }

      memberList.innerHTML = data.members.map(member => {
        const actionHtml = member.isMasterGM
          ? '<span>최초 관리자</span>'
          : '<select data-user-id="' + member.id + '">' +
              '<option value="USER"' + (member.role === "USER" ? " selected" : "") + '>유저 (USER)</option>' +
              '<option value="GUIDE"' + (member.role === "GUIDE" ? " selected" : "") + '>가이드 (GUIDE)</option>' +
              '<option value="MANAGER"' + (member.role === "MANAGER" ? " selected" : "") + '>매니저 (MANAGER)</option>' +
              '<option value="GM"' + (member.role === "GM" ? " selected" : "") + '>관리자 (GM)</option>' +
            '</select>' +
            '<button type="button" class="save-role-btn" data-user-id="' + member.id + '">변경</button>';

        return '<div class="member-card">' +
          '<div class="member-card-info">' +
            '<strong>' + member.nickname + ' (' + member.username + ')</strong>' +
            '<p>' + member.email + '</p>' +
            '<small>가입일: ' + formatDate(member.createdAt) + ' · 현재 등급: ' + member.roleName + '</small>' +
          '</div>' +
          '<div class="member-role-area">' + actionHtml + '</div>' +
        '</div>';
      }).join("");

      memberList.querySelectorAll(".save-role-btn").forEach(btn => {
        btn.addEventListener("click", async () => {
          const userId = btn.dataset.userId;
          const select = memberList.querySelector('select[data-user-id="' + userId + '"]');
          const role = select?.value;

          btn.disabled = true;
          try {
            const res = await fetch("/api/admin/members/role", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ userId, role })
            });
            const result = await res.json();
            if (res.ok && result.success) {
              setMessage(memberMessage, result.message, "success");
              await loadMemberList();
            } else {
              setMessage(memberMessage, result.error || "권한 변경 실패", "error");
            }
          } catch {
            setMessage(memberMessage, "권한 변경 중 오류가 발생했습니다.", "error");
          } finally {
            btn.disabled = false;
          }
        });
      });
    } catch (error) {
      console.error("회원 목록 조회 오류:", error);
      memberList.innerHTML = '<div class="empty-state">회원 목록을 불러오지 못했습니다.</div>';
    }
  }

  function handleOpenMemberModal() {
    closeProfileSidebar();
    openModal(memberModal);
    loadMemberList();
  }

  adminButton?.addEventListener("click", handleOpenMemberModal);
  openMemberManagement?.addEventListener("click", handleOpenMemberModal);
  closeMemberModal?.addEventListener("click", () => closeModal(memberModal));
  memberModal?.addEventListener("click", (e) => {
    if (e.target === memberModal) closeModal(memberModal);
  });

  closeMemberProfileModal?.addEventListener("click", () => closeModal(memberProfileModal));
  memberProfileModal?.addEventListener("click", (e) => {
    if (e.target === memberProfileModal) closeModal(memberProfileModal);
  });

  // ESC 키로 열려있는 모달/사이드바 닫기
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal(authModal);
      closeModal(memberModal);
      closeModal(memberProfileModal);
      closeProfileSidebar();
    }
  });

  // 초기 실행: 로그인 세션 확인
  checkSession();
});
