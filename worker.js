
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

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
