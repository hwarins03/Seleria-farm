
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
