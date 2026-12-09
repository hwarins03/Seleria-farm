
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

  const toBase64 = (bytes) =>
    btoa(String.fromCharCode(...bytes));

  return [
    "pbkdf2_sha256",
    "310000",
    toBase64(salt),
    toBase64(new Uint8Array(hash))
  ].join("$");
}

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

    // 이메일 검사
    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email) || email.length > 254) {
      return Response.json({
        success: false,
        error: "올바른 이메일 주소를 입력해 주세요."
      }, { status: 400 });
    }

    // 아이디 검사: 영문과 숫자 조합, 4~20자
    const usernamePattern =
      /^(?=.*[a-z])(?=.*[0-9])[a-z0-9]{4,20}$/;

    if (!usernamePattern.test(username)) {
      return Response.json({
        success: false,
        error: "아이디는 영문과 숫자를 조합한 4~20자로 입력해 주세요."
      }, { status: 400 });
    }

    // 비밀번호 검사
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

    // 이메일 중복 검사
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

    // 아이디 중복 검사
    const existingUsername = await env.DB
      .prepare("SELECT id FROM users WHERE username = ? COLLATE NOCASE")
      .bind(username)
      .first();

    if (existingUsername) {
      return Response.json({
        success: false,
        error: "이미 사용 중인 아이디입니다."
      }, { status: 409 });
    }

    // 비밀번호 해시 처리
    const passwordHash = await hashPassword(password);

    // 회원 정보 저장
    const userId = crypto.randomUUID();

    await env.DB
      .prepare(`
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

    return Response.json({
      success: false,
      error: "회원가입 처리 중 오류가 발생했습니다.",
      detail: error.message || "Unknown error"
    }, { status: 500 });
  }
}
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    
    if (url.pathname === "/api/register") {
      if (request.method !== "POST") {
        return Response.json({
          success: false,
          error: "Method not allowed"
        }, { status: 405 });
      }

      return registerUser(request, env);
    }

if (url.pathname === "/api/mail-config-check") {
  return Response.json({
    testToken: Boolean(env.MAIL_TEST_TOKEN),
    mailApiUrl: Boolean(env.MAIL_API_URL),
    mailApiSecret: Boolean(env.MAIL_API_SECRET)
  });
}
    if (url.pathname === "/api/health") {
      try {
        const result = await env.DB
          .prepare("SELECT 1 AS connected")
          .first();

        return Response.json({
          success: true,
          database: result.connected === 1 ? "connected" : "error"
        });
      } catch (error) {
        return Response.json({
          success: false,
          error: "Database connection failed"
        }, { status: 500 });
      }
    }

    if (url.pathname === "/api/mail-test-page") {
      if (request.method !== "GET") {
        return new Response("Method Not Allowed", { status: 405 });
      }

      return testPage();
    }

    if (url.pathname === "/api/mail-test") {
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
      url.pathname === "/api" ||
      url.pathname.startsWith("/api/")
    ) {
      return Response.json({
        error: "API endpoint not found"
      }, { status: 404 });
    }

    return env.ASSETS.fetch(request);
  }
};
