
/* =========================
   CONFIGURATION
========================= */

const SESSION_COOKIE = "seleria_session";
const SESSION_DURATION = 30 * 24 * 60 * 60;


/* =========================
   EMAIL SYSTEM
========================= */

async function sendEmail(env, { to, subject, body }) {
  if (!env.MAIL_API_URL || !env.MAIL_API_SECRET) {
    throw new Error("Mail configuration is missing");
  }

  const response = await fetch(env.MAIL_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      key: env.MAIL_API_SECRET,
      to,
      subject,
      body
    }),
    redirect: "follow"
  });

  if (!response.ok) {
    throw new Error("Mail service request failed");
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error("Email sending failed");
  }

  return true;
}


/* =========================
   PASSWORD SYSTEM
========================= */

function toBase64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(value) {
  return Uint8Array.from(
    atob(value),
    char => char.charCodeAt(0)
  );
}

async function hashPassword(password) {
  const encoder = new TextEncoder();

  const salt = crypto.getRandomValues(
    new Uint8Array(16)
  );

  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 310000,
      hash: "SHA-256"
    },
    key,
    256
  );

  return [
    "pbkdf2_sha256",
    "310000",
    toBase64(salt),
    toBase64(new Uint8Array(hash))
  ].join("$");
}

async function verifyPassword(password, storedHash) {
  try {
    const parts = storedHash.split("$");

    if (
      parts.length !== 4 ||
      parts[0] !== "pbkdf2_sha256" ||
      parts[1] !== "310000"
    ) {
      return false;
    }

    const salt = fromBase64(parts[2]);
    const originalHash = fromBase64(parts[3]);

    if (salt.length !== 16 || originalHash.length !== 32) {
      return false;
    }

    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(password),
      "PBKDF2",
      false,
      ["deriveBits"]
    );

    const result = await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        salt,
        iterations: 310000,
        hash: "SHA-256"
      },
      key,
      256
    );

    const newHash = new Uint8Array(result);

    let difference = 0;

    for (let i = 0; i < originalHash.length; i++) {
      difference |= originalHash[i] ^ newHash[i];
    }

    return difference === 0;

  } catch (error) {
    return false;
  }
}


/* =========================
   TOKEN SYSTEM
========================= */

function createSessionToken() {
  return toBase64(
    crypto.getRandomValues(new Uint8Array(32))
  )
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

async function hashToken(token) {
  const result = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(token)
  );

  return toBase64(new Uint8Array(result));
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";

  const cookies = cookieHeader.split(";");

  for (const cookie of cookies) {
    const separator = cookie.indexOf("=");

    if (separator === -1) continue;

    const key = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (key === name) {
      return value;
    }
  }

  return null;
}

function createSessionCookie(token) {
  return [
    `${SESSION_COOKIE}=${token}`,
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    "Path=/",
    `Max-Age=${SESSION_DURATION}`
  ].join("; ");
}

function clearSessionCookie() {
  return [
    `${SESSION_COOKIE}=`,
    "HttpOnly",
    "Secure",
    "SameSite=Lax",
    "Path=/",
    "Max-Age=0"
  ].join("; ");
}



/* =========================
   LOGIN
========================= */

async function checkLoginStatus() {
    if (!loginButton) return;

    try {
        const response = await fetch("/api/me", {
            method: "GET",
            credentials: "same-origin",
            cache: "no-store"
        });

        const result = await response.json();

        if (result.success && result.loggedIn) {
            loginButton.textContent = result.user.username;
            loginButton.dataset.loggedIn = "true";
        } else {
            loginButton.textContent = "LOGIN";
            loginButton.dataset.loggedIn = "false";
        }

    } catch (error) {
        console.error("로그인 상태 확인 오류:", error);
    }
}

if (loginForm) {
    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        const username = document
            .getElementById("loginUsername")
            .value.trim()
            .toLowerCase();

        const password = document
            .getElementById("loginPassword")
            .value;

        const submitButton = loginForm.querySelector(
            'button[type="submit"]'
        );

        if (!loginMessage || !submitButton) return;

        submitButton.disabled = true;
        submitButton.textContent = "PROCESSING...";
        loginMessage.textContent = "로그인 확인 중입니다.";

        try {
            const response = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    username,
                    password
                })
            });

            const result = await response.json();

            if (!response.ok || result.success !== true) {
                throw new Error(
                    result.error ||
                    "아이디 또는 비밀번호를 확인해 주세요."
                );
            }

            loginMessage.textContent = "로그인되었습니다!";

            loginForm.reset();

            await checkLoginStatus();

            setTimeout(() => {
                closeLoginModal();
            }, 1000);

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

/* 페이지 접속 시 로그인 상태 확인 */
checkLoginStatus();



/* =========================
   REGISTER
========================= */

async function registerUser(request, env) {
  try {
    const data = await request.json();

    const email = String(data.email || "")
      .trim()
      .toLowerCase();

    const username = String(data.username || "")
      .trim()
      .toLowerCase();

    const password = String(data.password || "");
    const passwordConfirm = String(data.passwordConfirm || "");

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email) || email.length > 254) {
      return Response.json({
        success: false,
        error: "올바른 이메일 주소를 입력해 주세요."
      }, { status: 400 });
    }

    const usernamePattern =
      /^(?=.*[a-z])(?=.*[0-9])[a-z0-9]{4,20}$/;

    if (!usernamePattern.test(username)) {
      return Response.json({
        success: false,
        error: "아이디는 영문과 숫자를 조합한 4~20자로 입력해 주세요."
      }, { status: 400 });
    }

    if (password.length < 8 || password.length > 128) {
      return Response.json({
        success: false,
        error: "비밀번호는 8~128자로 입력해 주세요."
      }, { status: 400 });
    }

    if (password !== passwordConfirm) {
      return Response.json({
        success: false,
        error: "비밀번호가 일치하지 않습니다."
      }, { status: 400 });
    }

    const existingEmail = await env.DB
      .prepare("SELECT id FROM users WHERE email = ?")
      .bind(email)
      .first();

    if (existingEmail) {
      return Response.json({
        success: false,
        error: "이미 가입된 이메일 주소입니다."
      }, { status: 409 });
    }

    const existingUsername = await env.DB
      .prepare(`
        SELECT id FROM users
        WHERE username = ? COLLATE NOCASE
      `)
      .bind(username)
      .first();

    if (existingUsername) {
      return Response.json({
        success: false,
        error: "이미 사용 중인 아이디입니다."
      }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const userId = crypto.randomUUID();

    await env.DB.prepare(`
      INSERT INTO users (
        id,
        email,
        username,
        password_hash
      )
      VALUES (?, ?, ?, ?)
    `)
      .bind(
        userId,
        email,
        username,
        passwordHash
      )
      .run();

    return Response.json({
      success: true,
      message: "회원가입이 완료되었습니다."
    }, { status: 201 });

  } catch (error) {
    console.error("회원가입 오류:", error);

    if (error.message && error.message.includes("UNIQUE")) {
      return Response.json({
        success: false,
        error: "이미 사용 중인 이메일 또는 아이디입니다."
      }, { status: 409 });
    }

    return Response.json({
      success: false,
      error: "회원가입 처리 중 오류가 발생했습니다."
    }, { status: 500 });
  }
}


/* =========================
   LOGIN
========================= */

async function loginUser(request, env) {
  try {
    const data = await request.json();

    const username = String(data.username || "")
      .trim()
      .toLowerCase();

    const password = String(data.password || "");

    if (
      !/^(?=.*[a-z])(?=.*[0-9])[a-z0-9]{4,20}$/.test(username) ||
      password.length < 8 ||
      password.length > 128
    ) {
      return Response.json({
        success: false,
        error: "아이디 또는 비밀번호를 확인해 주세요."
      }, { status: 400 });
    }

    const user = await env.DB.prepare(`
      SELECT id, username, password_hash
      FROM users
      WHERE username = ? COLLATE NOCASE
    `)
      .bind(username)
      .first();

    if (!user) {
      await hashPassword(password);

      await recordLogin(
        env,
        request,
        username,
        null,
        "failure"
      );

      return Response.json({
        success: false,
        error: "아이디 또는 비밀번호가 올바르지 않습니다."
      }, { status: 401 });
    }

    const passwordValid = await verifyPassword(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      await recordLogin(
        env,
        request,
        username,
        user.id,
        "failure"
      );

      return Response.json({
        success: false,
        error: "아이디 또는 비밀번호가 올바르지 않습니다."
      }, { status: 401 });
    }

    const token = createSessionToken();
    const tokenHash = await hashToken(token);

    const expiresAt = new Date(
      Date.now() + SESSION_DURATION * 1000
    ).toISOString();

    await env.DB.prepare(`
      INSERT INTO sessions (
        id,
        user_id,
        token_hash,
        expires_at,
        last_seen_at
      )
      VALUES (?, ?, ?, ?, ?)
    `)
      .bind(
        crypto.randomUUID(),
        user.id,
        tokenHash,
        expiresAt,
        new Date().toISOString()
      )
      .run();

    await recordLogin(
      env,
      request,
      username,
      user.id,
      "success"
    );

    return Response.json({
      success: true,
      message: "로그인되었습니다.",
      user: {
        id: user.id,
        username: user.username
      }
    }, {
      headers: {
        "Set-Cookie": createSessionCookie(token),
        "Cache-Control": "no-store"
      }
    });

  } catch (error) {
    console.error("로그인 오류:", error);

    return Response.json({
      success: false,
      error: "로그인 처리 중 오류가 발생했습니다."
    }, { status: 500 });
  }
}


/* =========================
   SESSION CHECK
========================= */


async function getCurrentUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);

  if (!token) {
    return null;
  }

  const tokenHash = await hashToken(token);
  const now = new Date().toISOString();

  const session = await env.DB.prepare(`
    SELECT
      sessions.id AS session_id,
      users.id AS user_id,
      users.username AS username,
      users.email AS email,
      users.created_at AS created_at
    FROM sessions
    INNER JOIN users
      ON users.id = sessions.user_id
    WHERE sessions.token_hash = ?
      AND sessions.revoked_at IS NULL
      AND sessions.expires_at > ?
    LIMIT 1
  `)
    .bind(tokenHash, now)
    .first();

  if (!session) {
    return null;
  }

  await env.DB.prepare(`
    UPDATE sessions
    SET last_seen_at = ?
    WHERE id = ?
  `)
    .bind(now, session.session_id)
    .run();

  return {
    id: session.user_id,
    username: session.username,
    email: session.email,
    createdAt: session.created_at
  };
}

async function checkSession(request, env) {
  try {
    const user = await getCurrentUser(request, env);

    if (!user) {
      return Response.json({
        success: true,
        loggedIn: false
      }, {
        headers: {
          "Cache-Control": "no-store"
        }
      });
    }

    return Response.json({
      success: true,
      loggedIn: true,
      user
    }, {
      headers: {
        "Cache-Control": "no-store"
      }
    });

  } catch (error) {
    console.error("세션 확인 오류:", error);

    return Response.json({
      success: false,
      error: "로그인 상태를 확인할 수 없습니다."
    }, { status: 500 });
  }
}


/* =========================
   LOGOUT
========================= */

async function logoutUser(request, env) {
  try {
    const token = getCookie(request, SESSION_COOKIE);

    if (token) {
      const tokenHash = await hashToken(token);

      await env.DB.prepare(`
        UPDATE sessions
        SET revoked_at = ?
        WHERE token_hash = ?
          AND revoked_at IS NULL
      `)
        .bind(
          new Date().toISOString(),
          tokenHash
        )
        .run();
    }

    return Response.json({
      success: true,
      message: "로그아웃되었습니다."
    }, {
      headers: {
        "Set-Cookie": clearSessionCookie(),
        "Cache-Control": "no-store"
      }
    });

  } catch (error) {
    console.error("로그아웃 오류:", error);

    return Response.json({
      success: false,
      error: "로그아웃 처리 중 오류가 발생했습니다."
    }, { status: 500 });
  }
}


/* =========================
   MAIL TEST PAGE
========================= */

function testPage() {
  return new Response(`<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>셀레리아 메일 테스트</title>
<style>
* { box-sizing: border-box; }
body {
  margin: 0;
  padding: 24px 18px;
  background: #f5f1fa;
  color: #393044;
  font-family: sans-serif;
}
main {
  max-width: 440px;
  margin: 50px auto;
  padding: 26px 22px;
  background: white;
  border: 1px solid #e4d9ed;
  border-radius: 18px;
}
h2 { color: #79618f; }
p { line-height: 1.6; color: #756c7d; }
input, button {
  width: 100%;
  padding: 15px;
  margin-top: 12px;
  border-radius: 10px;
  font-size: 15px;
}
input { border: 1px solid #d8cde2; }
button {
  border: 0;
  background: #88709f;
  color: white;
  font-weight: bold;
}
button:disabled { opacity: .6; }
#result { margin-top: 18px; overflow-wrap: anywhere; }
</style>
</head>
<body>
<main>
<h2>SELERIA MAIL</h2>
<p>셀레리아 이메일 발송 시스템 테스트</p>
<p>받는 사람: hwarin1019@gmail.com</p>
<input id="token" type="password"
 placeholder="테스트 보안 키 입력"
 autocomplete="off">
<button id="send">테스트 메일 발송</button>
<div id="result" role="status"></div>
</main>
<script>
const button = document.getElementById("send");
const result = document.getElementById("result");

button.addEventListener("click", async () => {
  const token = document.getElementById("token").value;

  if (!token) {
    result.textContent = "보안 키를 입력해 주세요.";
    return;
  }

  button.disabled = true;
  result.textContent = "메일 발송 요청 중입니다...";

  try {
    const response = await fetch("/api/mail-test", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + token
      }
    });

    const data = await response.json();

    result.textContent = data.success
      ? "테스트 메일 발송 성공! 받은 편지함을 확인해 주세요."
      : "발송 실패: " + (data.error || "오류 발생");

  } catch (error) {
    result.textContent = "연결 오류가 발생했습니다.";
  } finally {
    document.getElementById("token").value = "";
    button.disabled = false;
  }
});
</script>
</body>
</html>`, {
    headers: {
      "Content-Type": "text/html; charset=UTF-8",
      "Cache-Control": "no-store"
    }
  });
}


/* =========================
   MAIN ROUTER
========================= */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/register") {
      if (request.method !== "POST") {
        return Response.json({
          success: false,
          error: "Method not allowed"
        }, { status: 405 });
      }

      return registerUser(request, env);
    }

    if (path === "/api/login") {
      if (request.method !== "POST") {
        return Response.json({
          success: false,
          error: "Method not allowed"
        }, { status: 405 });
      }

      return loginUser(request, env);
    }

    if (path === "/api/me") {
      if (request.method !== "GET") {
        return Response.json({
          success: false,
          error: "Method not allowed"
        }, { status: 405 });
      }

      return checkSession(request, env);
    }

    if (path === "/api/logout") {
      if (request.method !== "POST") {
        return Response.json({
          success: false,
          error: "Method not allowed"
        }, { status: 405 });
      }

      return logoutUser(request, env);
    }

    if (path === "/api/mail-config-check") {
      return Response.json({
        testToken: Boolean(env.MAIL_TEST_TOKEN),
        mailApiUrl: Boolean(env.MAIL_API_URL),
        mailApiSecret: Boolean(env.MAIL_API_SECRET)
      });
    }

    if (path === "/api/health") {
      try {
        const result = await env.DB
          .prepare("SELECT 1 AS connected")
          .first();

        return Response.json({
          success: true,
          database: result.connected === 1
            ? "connected"
            : "error"
        });

      } catch (error) {
        return Response.json({
          success: false,
          error: "Database connection failed"
        }, { status: 500 });
      }
    }

    if (path === "/api/mail-test-page") {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", {
          status: 405
        });
      }

      return testPage();
    }

    if (path === "/api/mail-test") {
      if (request.method !== "POST") {
        return Response.json({
          success: false,
          error: "Method not allowed"
        }, { status: 405 });
      }

      const token = request.headers.get("Authorization");

      if (
        !env.MAIL_TEST_TOKEN ||
        token !== `Bearer ${env.MAIL_TEST_TOKEN}`
      ) {
        return Response.json({
          success: false,
          error: "Unauthorized"
        }, { status: 401 });
      }

      try {
        await sendEmail(env, {
          to: "hwarin1019@gmail.com",
          subject: "[셀레리아] 이메일 발송 테스트",
          body: "안녕하세요. 셀레리아입니다.\n\n이메일 발송 시스템 테스트가 진행되었습니다."
        });

        return Response.json({
          success: true,
          message: "Test email sent"
        });

      } catch (error) {
        return Response.json({
          success: false,
          error: "Email sending failed"
        }, { status: 500 });
      }
    }

    if (
      path === "/api" ||
      path.startsWith("/api/")
    ) {
      return Response.json({
        success: false,
        error: "API endpoint not found"
      }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  }
};
