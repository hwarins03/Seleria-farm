
/* =========================
   SELERIA FARM
   MAIN JAVASCRIPT
========================= */

const API = "/api";

const ROLE_NAMES = {
  GM: "관리자",
  MANAGER: "매니저",
  GUIDE: "가이드",
  USER: "일반 회원"
};

let currentUser = null;


/* =========================
   DOM HELPERS
========================= */

const $ = (selector) => document.querySelector(selector);

function showMessage(element, message, type = "error") {
  if (!element) return;

  element.textContent = message;
  element.dataset.type = type;
}

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API}${path}`, {
    credentials: "same-origin",
    ...options,
    headers: {
      ...(options.headers || {})
    }
  });

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("서버 응답을 확인할 수 없습니다.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(
      data.error || "요청 처리 중 오류가 발생했습니다."
    );
  }

  return data;
}

function formatDate(value) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleDateString("ko-KR");
}


/* =========================
   THEME
========================= */

function initializeTheme() {
  const savedTheme = localStorage.getItem("seleria-theme");
  const theme = savedTheme === "light" ? "light" : "dark";

  document.body.dataset.theme = theme;

  const button = $("#themeButton");

  if (button) {
    button.textContent = theme === "light" ? "☾" : "☼";
  }
}

function toggleTheme() {
  const nextTheme =
    document.body.dataset.theme === "light"
      ? "dark"
      : "light";

  document.body.dataset.theme = nextTheme;
  localStorage.setItem("seleria-theme", nextTheme);

  const button = $("#themeButton");

  if (button) {
    button.textContent = nextTheme === "light" ? "☾" : "☼";
  }
}


/* =========================
   MOBILE NAVIGATION
========================= */

function initializeNavigation() {
  const toggle = $("#menuToggle");
  const nav = $("#mainNav");

  toggle?.addEventListener("click", () => {
    nav?.classList.toggle("active");
  });

  nav?.querySelectorAll("a").forEach(link => {
    link.addEventListener("click", () => {
      nav.classList.remove("active");
    });
  });
}


/* =========================
   AUTH MODAL
========================= */

function openAuthModal(view = "login") {
  $("#authModal")?.classList.add("active");
  $("#authModal")?.setAttribute("aria-hidden", "false");

  switchAuthView(view);
}

function closeAuthModal() {
  $("#authModal")?.classList.remove("active");
  $("#authModal")?.setAttribute("aria-hidden", "true");
}

function switchAuthView(view) {
  const isLogin = view === "login";

  const loginForm = $("#loginForm");
  const registerForm = $("#registerForm");

  if (loginForm) loginForm.hidden = !isLogin;
  if (registerForm) registerForm.hidden = isLogin;

  $("#showLoginTab")?.classList.toggle("active", isLogin);
  $("#showRegisterTab")?.classList.toggle("active", !isLogin);

  if ($("#authTitle")) {
    $("#authTitle").textContent = isLogin ? "LOGIN" : "REGISTER";
  }

  if ($("#authDescription")) {
    $("#authDescription").textContent = isLogin
      ? "셀레리아팜에 오신 것을 환영합니다."
      : "셀레리아팜의 회원이 되어 보세요.";
  }

  showMessage($("#loginMessage"), "");
  showMessage($("#registerMessage"), "");
}


/* =========================
   PROFILE PANEL
========================= */

function openProfilePanel() {
  document.body.classList.add("profile-panel-open");
  $("#profileSidebar")?.setAttribute("aria-hidden", "false");
}

function closeProfilePanel() {
  document.body.classList.remove("profile-panel-open");
  $("#profileSidebar")?.setAttribute("aria-hidden", "true");
}

function updateAvatar(user) {
  const image = $("#profileAvatarImage");
  const fallback = $("#profileAvatarFallback");

  if (!image || !fallback) return;

  if (user?.avatarUrl) {
    image.src = `${user.avatarUrl}&v=${Date.now()}`;
    image.hidden = false;
    fallback.hidden = true;

    image.onerror = () => {
      image.hidden = true;
      fallback.hidden = false;
    };
  } else {
    image.removeAttribute("src");
    image.hidden = true;
    fallback.hidden = false;
  }
}

function displayProfile(user) {
  currentUser = user;

  const role = user.role || "USER";

  $("#profileUsername").textContent =
    user.nickname || user.username || "회원";

  $("#profileNickname").textContent =
    user.nickname || "-";

  $("#profileUsernameInfo").textContent =
    user.username || "-";

  $("#profileEmail").textContent =
    user.email || "-";

  $("#profileJoined").textContent =
    formatDate(user.createdAt);

  $("#profileRank").textContent = role;

  $("#profileRoleName").textContent =
    user.roleName || ROLE_NAMES[role] || "일반 회원";

  $("#loginButton").textContent = "MY PROFILE";

  if ($("#profileButton")) {
    $("#profileButton").hidden = false;
  }

  $("#adminButton").hidden = !user.canManageRoles;
  $("#profileManagement").hidden = !user.canManageRoles;

  updateAvatar(user);

  document.body.classList.add("member-logged-in");
}

function clearProfile() {
  currentUser = null;

  $("#profileUsername").textContent = "로그인 정보";
  $("#profileNickname").textContent = "-";
  $("#profileUsernameInfo").textContent = "-";
  $("#profileEmail").textContent = "-";
  $("#profileJoined").textContent = "-";
  $("#profileRank").textContent = "USER";
  $("#profileRoleName").textContent = "일반 회원";

  $("#loginButton").textContent = "LOGIN";

  if ($("#profileButton")) {
    $("#profileButton").hidden = true;
  }

  $("#adminButton").hidden = true;
  $("#profileManagement").hidden = true;

  updateAvatar(null);

  document.body.classList.remove("member-logged-in");
  closeProfilePanel();
}


/* =========================
   SESSION CHECK
========================= */

async function checkLoginStatus() {
  try {
    const data = await apiRequest("/me");

    if (data.loggedIn && data.user) {
      displayProfile(data.user);
    } else {
      clearProfile();
    }
  } catch (error) {
    console.error("로그인 상태 확인 오류:", error);
    clearProfile();
  }
}


/* =========================
   LOGIN
========================= */

async function handleLogin(event) {
  event.preventDefault();

  const username = $("#loginUsername").value.trim();
  const password = $("#loginPassword").value;

  const button = $("#loginForm button[type='submit']");

  button.disabled = true;

  showMessage(
    $("#loginMessage"),
    "로그인 중입니다...",
    "info"
  );

  try {
    await apiRequest("/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        password
      })
    });

    $("#loginForm").reset();

    closeAuthModal();

    await checkLoginStatus();

    openProfilePanel();

  } catch (error) {
    showMessage($("#loginMessage"), error.message);
  } finally {
    button.disabled = false;
  }
}


/* =========================
   REGISTER VALIDATION
========================= */

function validateNickname(nickname) {
  return (
    /^[가-힣0-9]{1,10}$/.test(nickname) ||
    /^[A-Za-z0-9]{1,20}$/.test(nickname)
  );
}


/* =========================
   REGISTER
========================= */

async function handleRegister(event) {
  event.preventDefault();

  const email = $("#registerEmail").value.trim();
  const username = $("#registerUsername").value.trim();
  const nickname = $("#registerNickname").value.trim();

  const password = $("#registerPassword").value;
  const passwordConfirm =
    $("#registerPasswordConfirm").value;

  const button = $("#registerForm button[type='submit']");

  if (!validateNickname(nickname)) {
    showMessage(
      $("#registerMessage"),
      "닉네임은 한글 10자 또는 영문 20자 이내로 입력해 주세요. 숫자를 함께 사용할 수 있으며 한글과 영문은 혼합할 수 없습니다."
    );
    return;
  }

  if (password.length < 8 || password.length > 128) {
    showMessage(
      $("#registerMessage"),
      "비밀번호는 8~128자로 입력해 주세요."
    );
    return;
  }

  if (password !== passwordConfirm) {
    showMessage(
      $("#registerMessage"),
      "비밀번호가 일치하지 않습니다."
    );
    return;
  }

  button.disabled = true;

  showMessage(
    $("#registerMessage"),
    "회원가입을 진행하고 있습니다...",
    "info"
  );

  try {
    const data = await apiRequest("/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        email,
        username,
        nickname,
        password,
        passwordConfirm
      })
    });

    $("#registerForm").reset();

    switchAuthView("login");

    showMessage(
      $("#loginMessage"),
      data.message || "회원가입이 완료되었습니다. 로그인해 주세요.",
      "success"
    );

  } catch (error) {
    showMessage($("#registerMessage"), error.message);
  } finally {
    button.disabled = false;
  }
}


/* =========================
   LOGOUT
========================= */

async function handleLogout() {
  try {
    await apiRequest("/logout", {
      method: "POST"
    });

    clearProfile();

    closeProfilePanel();

  } catch (error) {
    alert(error.message);
  }
}


/* =========================
   PROFILE IMAGE
========================= */

async function handleAvatarUpload(event) {
  const file = event.target.files?.[0];

  if (!file) return;

  if (file.size > 2 * 1024 * 1024) {
    alert("프로필 사진은 2MB 이하만 업로드할 수 있습니다.");
    event.target.value = "";
    return;
  }

  const formData = new FormData();
  formData.append("avatar", file);

  try {
    const response = await fetch(`${API}/profile/avatar`, {
      method: "POST",
      credentials: "same-origin",
      body: formData
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(
        data.error || "사진 업로드에 실패했습니다."
      );
    }

    await checkLoginStatus();

    alert("프로필 사진이 변경되었습니다.");

  } catch (error) {
    alert(error.message);
  } finally {
    event.target.value = "";
  }
}

async function handleAvatarDelete() {
  if (!confirm("프로필 사진을 삭제하시겠습니까?")) {
    return;
  }

  try {
    await apiRequest("/profile/avatar", {
      method: "DELETE"
    });

    await checkLoginStatus();

    alert("프로필 사진이 삭제되었습니다.");

  } catch (error) {
    alert(error.message);
  }
}


/* =========================
   MEMBER MANAGEMENT
========================= */

function openMemberModal() {
  $("#memberModal")?.classList.add("active");
  $("#memberModal")?.setAttribute("aria-hidden", "false");

  loadMembers();
}

function closeMemberModal() {
  $("#memberModal")?.classList.remove("active");
  $("#memberModal")?.setAttribute("aria-hidden", "true");
}

function createMemberElement(member) {
  const article = document.createElement("article");
  article.className = "member-card";

  const information = document.createElement("div");
  information.className = "member-card-info";

  const name = document.createElement("strong");
  name.textContent = member.nickname || member.username;

  const details = document.createElement("p");
  details.textContent =
    `${member.username} · ${member.email}`;

  const date = document.createElement("small");
  date.textContent =
    `가입일: ${formatDate(member.createdAt)}`;

  information.append(name, details, date);

  const roleArea = document.createElement("div");
  roleArea.className = "member-role-area";

  const roleLabel = document.createElement("span");
  roleLabel.textContent =
    member.roleName || ROLE_NAMES[member.role] || member.role;

  roleArea.append(roleLabel);

  if (currentUser?.canManageRoles) {
    const select = document.createElement("select");

    ROLES.forEach(role => {
      const option = document.createElement("option");

      option.value = role;
      option.textContent = ROLE_NAMES[role];
      option.selected = member.role === role;

      select.append(option);
    });

    const saveButton = document.createElement("button");
    saveButton.type = "button";
    saveButton.textContent = "권한 변경";

    saveButton.addEventListener("click", async () => {
      const newRole = select.value;

      if (newRole === member.role) return;

      const confirmed = confirm(
        `${member.nickname || member.username} 회원의 권한을 ${ROLE_NAMES[newRole]}(으)로 변경할까요?`
      );

      if (!confirmed) return;

      saveButton.disabled = true;

      try {
        await apiRequest("/admin/members/role", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            userId: member.id,
            role: newRole
          })
        });

        showMessage(
          $("#memberMessage"),
          "회원 권한이 변경되었습니다.",
          "success"
        );

        await loadMembers();
        await checkLoginStatus();

      } catch (error) {
        showMessage($("#memberMessage"), error.message);
      } finally {
        saveButton.disabled = false;
      }
    });

    roleArea.append(select, saveButton);
  }

  article.append(information, roleArea);

  return article;
}

async function loadMembers() {
  const list = $("#memberList");

  if (!list) return;

  list.replaceChildren();

  const loading = document.createElement("p");
  loading.textContent = "회원 정보를 불러오는 중입니다.";

  list.append(loading);

  try {
    const data = await apiRequest("/admin/members");

    list.replaceChildren();

    if (!data.members?.length) {
      const empty = document.createElement("p");
      empty.textContent = "등록된 회원이 없습니다.";

      list.append(empty);
      return;
    }

    data.members.forEach(member => {
      list.append(createMemberElement(member));
    });

  } catch (error) {
    list.replaceChildren();

    const message = document.createElement("p");
    message.textContent = error.message;

    list.append(message);
  }
}


/* =========================
   PUBLIC MEMBER PROFILE
========================= */

async function openPublicMemberProfile(userId) {
  try {
    const data = await apiRequest(
      `/members/${encodeURIComponent(userId)}`
    );

    const member = data.member;

    $("#memberProfileNickname").textContent =
      member.nickname || member.username || "회원";

    $("#memberProfileRole").textContent =
      member.roleName || ROLE_NAMES[member.role] || "일반 회원";

    $("#memberProfileUsername").textContent =
      member.username || "-";

    $("#memberProfileJoined").textContent =
      formatDate(member.createdAt);

    $("#memberProfileRoleName").textContent =
      member.roleName || ROLE_NAMES[member.role] || "일반 회원";

    const image = $("#memberProfileAvatarImage");
    const fallback = $("#memberProfileAvatarFallback");

    if (member.avatarUrl && image && fallback) {
      image.src = `${member.avatarUrl}&v=${Date.now()}`;
      image.hidden = false;
      fallback.hidden = true;

      image.onerror = () => {
        image.hidden = true;
        fallback.hidden = false;
      };
    } else if (image && fallback) {
      image.removeAttribute("src");
      image.hidden = true;
      fallback.hidden = false;
    }

    $("#memberProfileModal")?.classList.add("active");
    $("#memberProfileModal")?.setAttribute("aria-hidden", "false");

  } catch (error) {
    alert(error.message);
  }
}

function closePublicMemberProfile() {
  $("#memberProfileModal")?.classList.remove("active");
  $("#memberProfileModal")?.setAttribute("aria-hidden", "true");
}


/* =========================
   SUPPORT BUTTON
========================= */

function initializeSupportButton() {
  $("#supportButton")?.addEventListener("click", () => {
    alert("고객센터 기능은 다음 단계에서 연결할 예정입니다.");
  });
}


/* =========================
   EVENT INITIALIZATION
========================= */

function initializeEvents() {
  $("#themeButton")?.addEventListener(
    "click",
    toggleTheme
  );

  $("#loginButton")?.addEventListener("click", () => {
    if (currentUser) {
      openProfilePanel();
    } else {
      openAuthModal("login");
    }
  });

  $("#profileButton")?.addEventListener(
    "click",
    openProfilePanel
  );

  $("#adminButton")?.addEventListener(
    "click",
    openMemberModal
  );

  $("#closeProfileButton")?.addEventListener(
    "click",
    closeProfilePanel
  );

  $("#profileBackdrop")?.addEventListener(
    "click",
    closeProfilePanel
  );

  $("#closeAuthModal")?.addEventListener(
    "click",
    closeAuthModal
  );

  $("#closeMemberModal")?.addEventListener(
    "click",
    closeMemberModal
  );

  $("#closeMemberProfileModal")?.addEventListener(
    "click",
    closePublicMemberProfile
  );

  $("#showLoginTab")?.addEventListener(
    "click",
    () => switchAuthView("login")
  );

  $("#showRegisterTab")?.addEventListener(
    "click",
    () => switchAuthView("register")
  );

  $("#loginForm")?.addEventListener(
    "submit",
    handleLogin
  );

  $("#registerForm")?.addEventListener(
    "submit",
    handleRegister
  );

  $("#logoutButton")?.addEventListener(
    "click",
    handleLogout
  );

  $("#avatarInput")?.addEventListener(
    "change",
    handleAvatarUpload
  );

  $("#deleteAvatarButton")?.addEventListener(
    "click",
    handleAvatarDelete
  );

  $("#openMemberManagement")?.addEventListener(
    "click",
    openMemberModal
  );

  $("#memberModal")?.addEventListener("click", event => {
    if (event.target.id === "memberModal") {
      closeMemberModal();
    }
  });

  $("#authModal")?.addEventListener("click", event => {
    if (event.target.id === "authModal") {
      closeAuthModal();
    }
  });

  $("#memberProfileModal")?.addEventListener("click", event => {
    if (event.target.id === "memberProfileModal") {
      closePublicMemberProfile();
    }
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      closeAuthModal();
      closeMemberModal();
      closePublicMemberProfile();
      closeProfilePanel();
    }
  });
}


/* =========================
   INITIALIZATION
========================= */

document.addEventListener("DOMContentLoaded", async () => {
  initializeTheme();
  initializeNavigation();
  initializeEvents();
  initializeSupportButton();

  await checkLoginStatus();
});
