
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
   MEMBER MODAL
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


/* 화면 전환 */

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


/* 모달 열기 */

function openLoginModal() {
    if (!loginModal) return;

    changeMemberView("login");

    loginModal.classList.add("active");
    document.body.style.overflow = "hidden";
}


/* 모달 닫기 */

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


/* ESC 키로 닫기 */

document.addEventListener("keydown", (event) => {
    if (
        event.key === "Escape" &&
        loginModal?.classList.contains("active")
    ) {
        closeLoginModal();
    }
});


/* 로그인 ↔ 회원가입 */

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
   LOGIN
========================= */

if (loginForm) {
    loginForm.addEventListener("submit", (event) => {
        event.preventDefault();

        if (loginMessage) {
            loginMessage.textContent =
                "로그인 서버 연결을 준비하고 있습니다.";
        }
    });
}


/* =========================
   REGISTER
========================= */

if (registerForm) {
    registerForm.addEventListener("submit", async (event) => {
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

        // 아이디 검사
        const usernamePattern = /^(?=.*[a-z])(?=.*[0-9])[a-z0-9]{4,20}$/;

        if (!usernamePattern.test(username)) {
            registerMessage.textContent =
                "아이디는 영문과 숫자를 조합한 4~20자로 입력해 주세요.";
            return;
        }

        // 비밀번호 길이 검사
        if (password.length < 8 || password.length > 128) {
            registerMessage.textContent =
                "비밀번호는 8~128자로 입력해 주세요.";
            return;
        }

        // 비밀번호 확인
        if (password !== passwordConfirm) {
            registerMessage.textContent =
                "비밀번호가 서로 일치하지 않습니다.";
            return;
        }

        // 중복 제출 방지
        submitButton.disabled = true;
        submitButton.textContent = "PROCESSING...";
        registerMessage.textContent = "회원가입을 진행하고 있습니다.";

        try {
            const response = await fetch("/api/register", {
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

            const result = await response.json();

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.detail || result.error || result.message ||
                    "회원가입 처리 중 오류가 발생했습니다."
                );
            }

                return;
            }

            registerMessage.textContent =
                "회원가입이 완료되었습니다! 로그인해 주세요.";

            registerForm.reset();

            const loginUsername = document.getElementById("loginUsername");

            if (loginUsername) {
                loginUsername.value = username;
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
