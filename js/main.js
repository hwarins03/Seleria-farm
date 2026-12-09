
/* =========================
   SELERIA FARM
   MAIN JAVASCRIPT
========================= */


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
   MEMBER ELEMENTS
========================= */

const loginButton = document.getElementById("loginButton");
const loginModal = document.getElementById("loginModal");
const closeLogin = document.getElementById("closeLogin");

const loginView = document.getElementById("loginView");
const registerView = document.getElementById("registerView");

const showRegister = document.getElementById("showRegister");
const showLogin = document.getElementById("showLogin");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");

const loginMessage = document.getElementById("loginMessage");
const registerMessage = document.getElementById("registerMessage");


/* =========================
   PROFILE ELEMENTS
========================= */

const profileSidebar = document.getElementById("profileSidebar");
const profileBackdrop = document.getElementById("profileBackdrop");
const closeProfile = document.getElementById("closeProfile");
const logoutButton = document.getElementById("logoutButton");

const profileUsername = document.getElementById("profileUsername");
const profileUsernameInfo = document.getElementById("profileUsernameInfo");
const profileEmail = document.getElementById("profileEmail");
const profileCreatedAt = document.getElementById("profileCreatedAt");
const profileRank = document.getElementById("profileRank");
const profileRankInfo = document.getElementById("profileRankInfo");

let currentUser = null;


/* =========================
   API HELPERS
========================= */

async function requestJson(url, options = {}) {
    const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store",
        ...options,
        headers: {
            ...(options.headers || {})
        }
    });

    let result = {};

    try {
        result = await response.json();
    } catch (error) {
        result = {};
    }

    if (!response.ok || result.success === false) {
        throw new Error(
            result.detail ||
            result.error ||
            result.message ||
            "요청을 처리하지 못했습니다."
        );
    }

    return result;
}


/* =========================
   MEMBER MODAL
========================= */

function changeMemberView(view) {
    if (!loginView || !registerView) return;

    const isLogin = view === "login";

    loginView.hidden = !isLogin;
    registerView.hidden = isLogin;

    loginView.style.display = isLogin ? "" : "none";
    registerView.style.display = isLogin ? "none" : "";

    if (loginMessage) {
        loginMessage.textContent = "SELERIA FARM MEMBER";
    }

    if (registerMessage) {
        registerMessage.textContent = "JOIN SELERIA FARM";
    }
}

changeMemberView("login");


function openLoginModal() {
    if (!loginModal) return;

    changeMemberView("login");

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


if (closeLogin) {
    closeLogin.addEventListener("click", closeLoginModal);
}


if (loginModal) {
    loginModal.addEventListener("click", event => {
        if (event.target === loginModal) {
            closeLoginModal();
        }
    });
}


document.addEventListener("keydown", event => {
    if (
        event.key === "Escape" &&
        loginModal?.classList.contains("active")
    ) {
        closeLoginModal();
    }

    if (
        event.key === "Escape" &&
        document.body.classList.contains("profile-panel-open")
    ) {
        closeProfilePanel();
    }
});


if (showRegister) {
    showRegister.addEventListener("click", () => {
        changeMemberView("register");
    });
}


if (showLogin) {
    showLogin.addEventListener("click", () => {
        changeMemberView("login");
    });
}


/* =========================
   PROFILE PANEL
========================= */

function openProfilePanel() {
    if (!currentUser) return;

    document.body.classList.add("profile-panel-open");
}


function closeProfilePanel() {
    document.body.classList.remove("profile-panel-open");
}


function formatJoinDate(value) {
    if (!value) return "-";

    const date = new Date(
        String(value).includes("T")
            ? value
            : String(value).replace(" ", "T") + "Z"
    );

    if (Number.isNaN(date.getTime())) {
        return String(value).slice(0, 10);
    }

    return new Intl.DateTimeFormat("ko-KR", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).format(date);
}


function displayProfile(user) {
    if (!user) return;

    currentUser = user;

    const username = user.username || "회원";
    const email = user.email || "-";
    const createdAt = user.createdAt || user.created_at || null;

    const rank = user.rank || user.roleName || "일반 회원";

    if (profileUsername) {
        profileUsername.textContent = username;
    }

    if (profileUsernameInfo) {
        profileUsernameInfo.textContent = username;
    }

    if (profileEmail) {
        profileEmail.textContent = email;
    }

    if (profileCreatedAt) {
        profileCreatedAt.textContent = formatJoinDate(createdAt);
    }

    if (profileRank) {
        profileRank.textContent = rank;
    }

    if (profileRankInfo) {
        profileRankInfo.textContent = rank;
    }

    if (loginButton) {
        loginButton.textContent = "MY PROFILE";
        loginButton.setAttribute("aria-label", "회원 프로필 열기");
    }

    document.body.classList.add("member-logged-in");
    openProfilePanel();
}


function clearProfile() {
    currentUser = null;

    document.body.classList.remove("member-logged-in");
    closeProfilePanel();

    if (loginButton) {
        loginButton.textContent = "LOGIN";
        loginButton.setAttribute("aria-label", "로그인");
    }

    if (profileUsername) profileUsername.textContent = "회원";
    if (profileUsernameInfo) profileUsernameInfo.textContent = "-";
    if (profileEmail) profileEmail.textContent = "-";
    if (profileCreatedAt) profileCreatedAt.textContent = "-";
    if (profileRank) profileRank.textContent = "일반 회원";
    if (profileRankInfo) profileRankInfo.textContent = "일반 회원";
}


/* 프로필 열기 / 닫기 */

if (loginButton) {
    loginButton.addEventListener("click", () => {
        if (currentUser) {
            const isOpen = document.body.classList.contains(
                "profile-panel-open"
            );

            if (isOpen) {
                closeProfilePanel();
            } else {
                openProfilePanel();
            }

            return;
        }

        openLoginModal();
    });
}


if (closeProfile) {
    closeProfile.addEventListener("click", closeProfilePanel);
}


if (profileBackdrop) {
    profileBackdrop.addEventListener("click", closeProfilePanel);
}


/* =========================
   LOGIN STATUS CHECK
========================= */

async function checkLoginStatus() {
    try {
        const result = await requestJson("/api/me", {
            method: "GET"
        });

        const user = result.user || result.data?.user || result.data;

        if (!user || !user.username) {
            clearProfile();
            return false;
        }

        displayProfile(user);
        return true;

    } catch (error) {
        clearProfile();
        return false;
    }
}


/* =========================
   LOGIN
========================= */

if (loginForm) {
    loginForm.addEventListener("submit", async event => {
        event.preventDefault();

        const username = document
            .getElementById("loginUsername")
            .value.trim();

        const password = document
            .getElementById("loginPassword")
            .value;

        const submitButton = loginForm.querySelector(
            'button[type="submit"]'
        );

        if (!loginMessage || !submitButton) return;

        submitButton.disabled = true;
        submitButton.textContent = "LOGGING IN...";
        loginMessage.textContent = "로그인을 확인하고 있습니다.";

        try {
            await requestJson("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username,
                    password
                })
            });

            const isLoggedIn = await checkLoginStatus();

            if (!isLoggedIn) {
                throw new Error(
                    "로그인 세션을 확인하지 못했습니다. 다시 시도해 주세요."
                );
            }

            loginForm.reset();
            closeLoginModal();

        } catch (error) {
            console.error("로그인 오류:", error);

            loginMessage.textContent =
                error.message || "로그인 중 오류가 발생했습니다.";

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "LOGIN";
        }
    });
}


/* =========================
   LOGOUT
========================= */

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        logoutButton.disabled = true;
        logoutButton.textContent = "LOGGING OUT...";

        try {
            await requestJson("/api/logout", {
                method: "POST"
            });

            clearProfile();

            if (loginMessage) {
                loginMessage.textContent = "로그아웃되었습니다.";
            }

        } catch (error) {
            console.error("로그아웃 오류:", error);

            alert(
                error.message ||
                "로그아웃 처리 중 오류가 발생했습니다."
            );

        } finally {
            logoutButton.disabled = false;
            logoutButton.textContent = "LOG OUT";
        }
    });
}


/* =========================
   REGISTER
========================= */

if (registerForm) {
    registerForm.addEventListener("submit", async event => {
        event.preventDefault();

        const email = document
            .getElementById("registerEmail")
            .value.trim()
            .toLowerCase();

        const username = document
            .getElementById("registerUsername")
            .value.trim()
            .toLowerCase();

        const password = document
            .getElementById("registerPassword")
            .value;

        const passwordConfirm = document
            .getElementById("registerPasswordConfirm")
            .value;

        const submitButton = registerForm.querySelector(
            'button[type="submit"]'
        );

        if (!registerMessage || !submitButton) return;

        const usernamePattern =
            /^(?=.*[a-z])(?=.*[0-9])[a-z0-9]{4,20}$/;

        if (!usernamePattern.test(username)) {
            registerMessage.textContent =
                "아이디는 영문과 숫자를 조합한 4~20자로 입력해 주세요.";
            return;
        }

        if (password.length < 8 || password.length > 128) {
            registerMessage.textContent =
                "비밀번호는 8~128자로 입력해 주세요.";
            return;
        }

        if (password !== passwordConfirm) {
            registerMessage.textContent =
                "비밀번호가 서로 일치하지 않습니다.";
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "PROCESSING...";
        registerMessage.textContent =
            "회원가입을 진행하고 있습니다.";

        try {
            await requestJson("/api/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    username,
                    password,
                    passwordConfirm
                })
            });

            registerMessage.textContent =
                "회원가입이 완료되었습니다! 로그인해 주세요.";

            registerForm.reset();

            const loginUsernameInput =
                document.getElementById("loginUsername");

            if (loginUsernameInput) {
                loginUsernameInput.value = username;
            }

            setTimeout(() => {
                changeMemberView("login");

                if (loginMessage) {
                    loginMessage.textContent =
                        "회원가입이 완료되었습니다. 로그인해 주세요.";
                }
            }, 1200);

        } catch (error) {
            console.error("회원가입 오류:", error);

            registerMessage.textContent =
                error.message || "회원가입 중 오류가 발생했습니다.";

        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "CREATE ACCOUNT";
        }
    });
}


/* =========================
   INITIALIZATION
========================= */

document.addEventListener("DOMContentLoaded", () => {
    checkLoginStatus();
});
