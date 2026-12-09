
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
