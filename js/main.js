
/* =========================
   MOBILE MENU
========================= */

const menuButton = document.getElementById("menuButton");
const navigation = document.getElementById("navigation");

if (menuButton && navigation) {
    menuButton.addEventListener("click", () => {
        navigation.classList.toggle("active");
    });

    navigation.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            navigation.classList.remove("active");
        });
    });
}


/* =========================
   THEME SYSTEM
========================= */

const themeButton = document.getElementById("themeButton");

function applyTheme(theme) {
    const selectedTheme = theme === "light" ? "light" : "dark";

    document.body.dataset.theme = selectedTheme;

    if (themeButton) {
        themeButton.textContent =
            selectedTheme === "dark"
                ? "☀ 밝은 테마로 전환"
                : "☾ 어두운 테마로 전환";
    }

    try {
        localStorage.setItem("seleria-theme", selectedTheme);
    } catch (error) {
        console.warn("테마 저장에 실패했습니다.", error);
    }
}

let savedTheme = "dark";

try {
    savedTheme = localStorage.getItem("seleria-theme") || "dark";
} catch (error) {
    console.warn("저장된 테마를 불러오지 못했습니다.", error);
}

applyTheme(savedTheme);

if (themeButton) {
    themeButton.addEventListener("click", () => {
        const currentTheme = document.body.dataset.theme;

        applyTheme(currentTheme === "dark" ? "light" : "dark");
    });
}


/* =========================
   LOGIN MODAL
========================= */

const loginButton = document.getElementById("loginButton");
const loginModal = document.getElementById("loginModal");
const closeLogin = document.getElementById("closeLogin");
const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

function openLoginModal() {
    if (!loginModal) return;

    loginModal.classList.add("active");
    document.body.style.overflow = "hidden";
}

function closeLoginModal() {
    if (!loginModal) return;

    loginModal.classList.remove("active");
    document.body.style.overflow = "";

    if (loginButton) {
        loginButton.focus();
    }
}

if (loginButton) {
    loginButton.addEventListener("click", openLoginModal);
}

if (closeLogin) {
    closeLogin.addEventListener("click", closeLoginModal);
}

if (loginModal) {
    loginModal.addEventListener("click", (event) => {
        if (event.target === loginModal) {
            closeLoginModal();
        }
    });
}

// ESC 키로 로그인 창 닫기
document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && loginModal?.classList.contains("active")) {
        closeLoginModal();
    }
});

// 로그인 제출
if (loginForm) {
    loginForm.addEventListener("submit", (event) => {
        event.preventDefault();

        if (loginMessage) {
            loginMessage.textContent =
                "로그인 서버 연결이 아직 완료되지 않았습니다.";
        }
    });
}
