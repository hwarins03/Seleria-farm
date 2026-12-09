
/* =========================
   SELERIA FARM
   CLOUDFLARE WORKER
========================= */

const SESSION_COOKIE = "seleria_session";
const SESSION_DURATION = 30 * 24 * 60 * 60;

const MASTER_GM_USER_ID =
  "4ad83469-0610-49a9-892a-3d95660e5e25";

const ROLES = ["GM", "MANAGER", "GUIDE", "USER"];

const ROLE_NAMES = {
  GM: "관리자",
  MANAGER: "매니저",
  GUIDE: "가이드",
  USER: "일반 회원"
};

const MAX_AVATAR_SIZE = 2 * 1024 * 1024;


/* =========================
   RESPONSE HELPERS
========================= */

function json(data, status = 200, headers = {}) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...headers
    }
  });
}

function errorResponse(message, status = 400) {
  return json({
    success: false,
    error: message
  }, status);
}

function normalizeRole(role) {
  const value = String(role || "USER").toUpperCase();

  return ROLES.includes(value) ? value : "USER";
}

function getAvatarUrl(userId) {
  return userId
    ? `/api/profile-image?userId=${encodeURIComponent(userId)}`
    : null;
}

function isMasterGM(user) {
  return user?.id === MASTER_GM_USER_ID;
}

function canManageRoles(user) {
  return isMasterGM(user) || user?.role === "GM";
}


/* =========================
   SECURITY
========================= */

function checkSameOrigin(request) {
  const origin = request.headers.get("Origin");

  if (!origin) return false;

  try {
    return new URL(origin).origin ===
      new URL(request.url).origin;
  } catch {
    return false;
  }
}

function requireSameOrigin(request) {
  return checkSameOrigin(request);
}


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
  const salt = crypto.getRandomValues(
    new Uint8Array(16)
  );

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt,
      iterations: 100000,
      hash: "SHA-256"
    },
    key,
    256
  );

  return [
    "pbkdf2_sha256",
    "100000",
    toBase64(salt),
    toBase64(new Uint8Array(hash))
  ].join("$");
}

async function verifyPassword(password, storedHash) {
  try {
    if (typeof storedHash !== "string") {
      return false;
    }

    const parts = storedHash.split("$");

    if (
      parts.length !== 4 ||
      parts[0] !== "pbkdf2_sha256" ||
      parts[1] !== "100000"
    ) {
      return false;
    }

    const salt = fromBase64(parts[2]);
    const originalHash = fromBase64(parts[3]);

    if (
      salt.length !== 16 ||
      originalHash.length !== 32
    ) {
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
        iterations: 100000,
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

  } catch {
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
  const cookieHeader =
    request.headers.get("Cookie") || "";

  for (const cookie of cookieHeader.split(";")) {
    const separator = cookie.indexOf("=");

    if (separator === -1) continue;

    const key = cookie.slice(0, separator).trim();
    const value = cookie.slice(separator + 1).trim();

    if (key === name) return value;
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
   LOGIN LOG SYSTEM
========================= */

async function recordLogin(
  env,
  request,
  identifier,
  userId,
  status
) {
  await env.DB.prepare(`
    INSERT INTO login_logs (
      id,
      user_id,
      email,
      status,
      ip_address,
      user_agent
    )
    VALUES (?, ?, ?, ?, ?, ?)
  `)
    .bind(
      crypto.randomUUID(),
      userId,
      identifier,
      status,
      request.headers.get("CF-Connecting-IP"),
      request.headers.get("User-Agent")
    )
    .run();
}


/* =========================
   REGISTER VALIDATION
========================= */

function validateUsername(username) {
  const length = Array.from(username).length;

  return (
    length >= 1 &&
    length <= 20 &&
    !/[\u0000-\u001F\u007F\s]/.test(username)
  );
}

function validateNickname(nickname) {
  const koreanPattern = /^[가-힣0-9]{1,10}$/;
  const englishPattern = /^[A-Za-z0-9]{1,20}$/;

  return (
    koreanPattern.test(nickname) ||
    englishPattern.test(nickname)
  );
}

function validateMinecraftGamertag(value) {
  const length = Array.from(value).length;

  return (
    length >= 1 &&
    length <= 32 &&
    !/[\u0000-\u001F\u007F]/.test(value)
  );
}


/* =========================
   REGISTER
========================= */

async function registerUser(request, env) {
  try {
    if (!requireSameOrigin(request)) {
      return errorResponse("잘못된 요청입니다.", 403);
    }

    const data = await request.json();

    const email = String(data.email || "")
      .trim()
      .toLowerCase();

    const username = String(data.username || "")
      .trim();

    const nickname = String(data.nickname || "")
      .trim();

    const minecraftGamertag = String(
      data.minecraftGamertag || ""
    ).trim();

    const password = String(data.password || "");

    const passwordConfirm =
      String(data.passwordConfirm || "");

    const emailPattern =
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (
      !emailPattern.test(email) ||
      email.length > 254
    ) {
      return errorResponse(
        "올바른 이메일 주소를 입력해 주세요."
      );
    }

    if (!validateUsername(username)) {
      return errorResponse(
        "게이머태그는 1~20자로 입력해 주세요."
      );
    }

    if (!validateNickname(nickname)) {
      return errorResponse(
        "닉네임은 한글 10자 또는 영문 20자 이내로 입력해 주세요. 숫자를 함께 사용할 수 있습니다."
      );
    }

    if (!validateMinecraftGamertag(minecraftGamertag)) {
      return errorResponse(
        "마인크래프트 게이머태그를 1~32자로 입력해 주세요."
      );
    }

    if (
      password.length < 8 ||
      password.length > 128
    ) {
      return errorResponse(
        "비밀번호는 8~128자로 입력해 주세요."
      );
    }

    if (password !== passwordConfirm) {
      return errorResponse(
        "비밀번호가 일치하지 않습니다."
      );
    }

    const existingEmail = await env.DB.prepare(`
      SELECT id
      FROM users
      WHERE email = ? COLLATE NOCASE
      LIMIT 1
    `)
      .bind(email)
      .first();

    if (existingEmail) {
      return errorResponse(
        "이미 가입된 이메일 주소입니다.",
        409
      );
    }

    const existingUsername = await env.DB.prepare(`
      SELECT id
      FROM users
      WHERE username = ? COLLATE NOCASE
      LIMIT 1
    `)
      .bind(username)
      .first();

    if (existingUsername) {
      return errorResponse(
        "이미 사용 중인 게이머태그입니다.",
        409
      );
    }

    const existingNickname = await env.DB.prepare(`
      SELECT id
      FROM users
      WHERE nickname = ? COLLATE NOCASE
      LIMIT 1
    `)
      .bind(nickname)
      .first();

    if (existingNickname) {
      return errorResponse(
        "이미 사용 중인 닉네임입니다.",
        409
      );
    }

    const existingGamertag = await env.DB.prepare(`
      SELECT id
      FROM users
      WHERE minecraft_gamertag = ? COLLATE NOCASE
      LIMIT 1
    `)
      .bind(minecraftGamertag)
      .first();

    if (existingGamertag) {
      return errorResponse(
        "이미 사용 중인 마인크래프트 게이머태그입니다.",
        409
      );
    }

    const passwordHash = await hashPassword(password);
    const userId = crypto.randomUUID();

    await env.DB.prepare(`
      INSERT INTO users (
        id,
        email,
        username,
        nickname,
        minecraft_gamertag,
        password_hash,
        role
      )
      VALUES (?, ?, ?, ?, ?, ?, 'USER')
    `)
      .bind(
        userId,
        email,
        username,
        nickname,
        minecraftGamertag,
        passwordHash
      )
      .run();

    return json({
      success: true,
      message: "회원가입이 완료되었습니다."
    }, 201);

  } catch (error) {
    console.error("회원가입 오류:", error);

    if (
      error.message &&
      error.message.includes("UNIQUE")
    ) {
      return errorResponse(
        "이미 사용 중인 이메일, 게이머태그 또는 닉네임입니다.",
        409
      );
    }

    return errorResponse(
      "회원가입 처리 중 오류가 발생했습니다.",
      500
    );
  }
}


/* =========================
   LOGIN
========================= */

async function loginUser(request, env) {
  try {
    if (!requireSameOrigin(request)) {
      return errorResponse("잘못된 요청입니다.", 403);
    }

    const data = await request.json();

    const username = String(data.username || "").trim();
    const password = String(data.password || "");

    if (
      !validateUsername(username) ||
      password.length < 8 ||
      password.length > 128
    ) {
      return errorResponse(
        "아이디 또는 비밀번호를 확인해 주세요."
      );
    }

    const user = await env.DB.prepare(`
      SELECT
        id,
        username,
        email,
        password_hash
      FROM users
      WHERE username = ? COLLATE NOCASE
      LIMIT 1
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

      return errorResponse(
        "아이디 또는 비밀번호가 올바르지 않습니다.",
        401
      );
    }

    const passwordValid = await verifyPassword(
      password,
      user.password_hash
    );

    if (!passwordValid) {
      await recordLogin(
        env,
        request,
        user.email,
        user.id,
        "failure"
      );

      return errorResponse(
        "아이디 또는 비밀번호가 올바르지 않습니다.",
        401
      );
    }

    const token = createSessionToken();
    const tokenHash = await hashToken(token);

    const now = new Date();

    const expiresAt = new Date(
      now.getTime() + SESSION_DURATION * 1000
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
        now.toISOString()
      )
      .run();

    await recordLogin(
      env,
      request,
      user.email,
      user.id,
      "success"
    );

    return json({
      success: true,
      message: "로그인되었습니다.",
      user: {
        id: user.id,
        username: user.username
      }
    }, 200, {
      "Set-Cookie": createSessionCookie(token)
    });

  } catch (error) {
    console.error("로그인 오류:", error);

    return errorResponse(
      "로그인 처리 중 오류가 발생했습니다.",
      500
    );
  }
}


/* =========================
   SESSION SYSTEM
========================= */

async function getCurrentUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);

  if (!token) return null;

  const tokenHash = await hashToken(token);
  const now = new Date().toISOString();

  const session = await env.DB.prepare(`
    SELECT
      sessions.id AS session_id,
      users.id AS user_id,
      users.username AS username,
      users.nickname AS nickname,
      users.minecraft_gamertag AS minecraft_gamertag,
      users.email AS email,
      users.role AS role,
      users.avatar_key AS avatar_key,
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

  if (!session) return null;

  await env.DB.prepare(`
    UPDATE sessions
    SET last_seen_at = ?
    WHERE id = ?
  `)
    .bind(now, session.session_id)
    .run();

  const role = normalizeRole(session.role);
  const master = isMasterGM({
    id: session.user_id
  });

  return {
    id: session.user_id,
    username: session.username,
    nickname: session.nickname || session.username,
    minecraftGamertag: session.minecraft_gamertag || "",
    email: session.email,
    role,
    roleName: ROLE_NAMES[role],
    avatarUrl: session.avatar_key
      ? getAvatarUrl(session.user_id)
      : null,
    createdAt: session.created_at,
    isMasterGM: master,
    canManageRoles: master || role === "GM"
  };
}


/* =========================
   SESSION CHECK
========================= */

async function checkSession(request, env) {
  try {
    const user = await getCurrentUser(request, env);

    if (!user) {
      return json({
        success: true,
        loggedIn: false
      });
    }

    return json({
      success: true,
      loggedIn: true,
      user
    });

  } catch (error) {
    console.error("세션 확인 오류:", error);

    return errorResponse(
      "로그인 상태를 확인할 수 없습니다.",
      500
    );
  }
}


/* =========================
   LOGOUT
========================= */

async function logoutUser(request, env) {
  try {
    if (!requireSameOrigin(request)) {
      return errorResponse("잘못된 요청입니다.", 403);
    }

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

    return json({
      success: true,
      message: "로그아웃되었습니다."
    }, 200, {
      "Set-Cookie": clearSessionCookie()
    });

  } catch (error) {
    console.error("로그아웃 오류:", error);

    return errorResponse(
      "로그아웃 처리 중 오류가 발생했습니다.",
      500
    );
  }
}


/* =========================
   PROFILE IMAGE VALIDATION
========================= */

async function detectImageType(buffer) {
  const bytes = new Uint8Array(buffer);

  if (
    bytes.length >= 3 &&
    bytes[0] === 0xFF &&
    bytes[1] === 0xD8 &&
    bytes[2] === 0xFF
  ) {
    return {
      extension: "jpg",
      contentType: "image/jpeg"
    };
  }

  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4E &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0D &&
    bytes[5] === 0x0A &&
    bytes[6] === 0x1A &&
    bytes[7] === 0x0A
  ) {
    return {
      extension: "png",
      contentType: "image/png"
    };
  }

  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return {
      extension: "webp",
      contentType: "image/webp"
    };
  }

  return null;
}


/* =========================
   PROFILE IMAGE UPLOAD
========================= */

async function uploadProfileImage(request, env) {
  let newKey = null;
  let uploaded = false;
  let user = null;

  try {
    if (!requireSameOrigin(request)) {
      return errorResponse("잘못된 요청입니다.", 403);
    }

    user = await getCurrentUser(request, env);

    if (!user) {
      return errorResponse("로그인이 필요합니다.", 401);
    }

    if (!env.PROFILE_BUCKET) {
      return errorResponse(
        "프로필 이미지 저장소가 설정되지 않았습니다.",
        500
      );
    }

    const contentLength = Number(
      request.headers.get("Content-Length") || 0
    );

    if (contentLength > MAX_AVATAR_SIZE + 65536) {
      return errorResponse(
        "이미지는 2MB 이하만 업로드할 수 있습니다.",
        413
      );
    }

    const formData = await request.formData();
    const file = formData.get("avatar");

    if (!file || typeof file.arrayBuffer !== "function") {
      return errorResponse(
        "프로필 사진을 선택해 주세요."
      );
    }

    if (
      file.size <= 0 ||
      file.size > MAX_AVATAR_SIZE
    ) {
      return errorResponse(
        "이미지는 2MB 이하만 업로드할 수 있습니다."
      );
    }

    const buffer = await file.arrayBuffer();
    const imageType = await detectImageType(buffer);

    if (!imageType) {
      return errorResponse(
        "JPG, PNG, WEBP 형식의 이미지만 업로드할 수 있습니다."
      );
    }

    const currentAvatar = await env.DB.prepare(`
      SELECT avatar_key
      FROM users
      WHERE id = ?
    `)
      .bind(user.id)
      .first();

    const previousKey = currentAvatar?.avatar_key || null;

    newKey =
      `avatars/${user.id}/${crypto.randomUUID()}.${imageType.extension}`;

    await env.PROFILE_BUCKET.put(newKey, buffer, {
      httpMetadata: {
        contentType: imageType.contentType,
        cacheControl: "public, max-age=3600"
      }
    });

    uploaded = true;

    const updateResult = await env.DB.prepare(`
      UPDATE users
      SET
        avatar_key = ?,
        updated_at = ?
      WHERE id = ?
    `)
      .bind(
        newKey,
        new Date().toISOString(),
        user.id
      )
      .run();

    if (
      updateResult.meta &&
      updateResult.meta.changes === 0
    ) {
      throw new Error("User avatar update failed");
    }

    if (previousKey && previousKey !== newKey) {
      try {
        await env.PROFILE_BUCKET.delete(previousKey);
      } catch (deleteError) {
        console.error(
          "이전 프로필 이미지 삭제 실패:",
          deleteError
        );
      }
    }

    return json({
      success: true,
      message: "프로필 사진이 변경되었습니다.",
      avatarUrl: getAvatarUrl(user.id)
    });

  } catch (error) {
    console.error("프로필 이미지 업로드 오류:", error);

    if (newKey && uploaded && user) {
      try {
        const saved = await env.DB.prepare(`
          SELECT avatar_key
          FROM users
          WHERE id = ?
        `)
          .bind(user.id)
          .first();

        if (saved?.avatar_key !== newKey) {
          await env.PROFILE_BUCKET.delete(newKey);
        }
      } catch (cleanupError) {
        console.error(
          "새 프로필 이미지 정리 실패:",
          cleanupError
        );
      }
    }

    return errorResponse(
      "프로필 사진 업로드에 실패했습니다.",
      500
    );
  }
}


/* =========================
   PROFILE IMAGE DELETE
========================= */

async function deleteProfileImage(request, env) {
  try {
    if (!requireSameOrigin(request)) {
      return errorResponse("잘못된 요청입니다.", 403);
    }

    const user = await getCurrentUser(request, env);

    if (!user) {
      return errorResponse("로그인이 필요합니다.", 401);
    }

    if (!env.PROFILE_BUCKET) {
      return errorResponse(
        "프로필 이미지 저장소가 설정되지 않았습니다.",
        500
      );
    }

    const currentAvatar = await env.DB.prepare(`
      SELECT avatar_key
      FROM users
      WHERE id = ?
    `)
      .bind(user.id)
      .first();

    const previousKey = currentAvatar?.avatar_key || null;

    if (!previousKey) {
      return json({
        success: true,
        message: "삭제할 프로필 사진이 없습니다.",
        avatarUrl: null
      });
    }

    await env.DB.prepare(`
      UPDATE users
      SET
        avatar_key = NULL,
        updated_at = ?
      WHERE id = ?
    `)
      .bind(
        new Date().toISOString(),
        user.id
      )
      .run();

    try {
      await env.PROFILE_BUCKET.delete(previousKey);
    } catch (deleteError) {
      console.error(
        "프로필 이미지 파일 삭제 실패:",
        deleteError
      );
    }

    return json({
      success: true,
      message: "프로필 사진이 삭제되었습니다.",
      avatarUrl: null
    });

  } catch (error) {
    console.error("프로필 이미지 삭제 오류:", error);

    return errorResponse(
      "프로필 사진 삭제에 실패했습니다.",
      500
    );
  }
}


/* =========================
   PROFILE IMAGE VIEW
========================= */

async function getProfileImage(request, env) {
  try {
    const userId = new URL(request.url)
      .searchParams.get("userId");

    if (!userId || !env.PROFILE_BUCKET) {
      return new Response("Not Found", {
        status: 404
      });
    }

    const user = await env.DB.prepare(`
      SELECT avatar_key
      FROM users
      WHERE id = ?
    `)
      .bind(userId)
      .first();

    if (!user?.avatar_key) {
      return new Response("Not Found", {
        status: 404
      });
    }

    const object = await env.PROFILE_BUCKET.get(
      user.avatar_key
    );

    if (!object) {
      return new Response("Not Found", {
        status: 404
      });
    }

    const headers = new Headers();

    object.writeHttpMetadata(headers);

    headers.set(
      "Content-Type",
      object.httpMetadata?.contentType ||
        "application/octet-stream"
    );

    headers.set(
      "Cache-Control",
      "public, max-age=3600"
    );

    headers.set(
      "X-Content-Type-Options",
      "nosniff"
    );

    return new Response(object.body, {
      status: 200,
      headers
    });

  } catch (error) {
    console.error("프로필 이미지 조회 오류:", error);

    return new Response("Internal Server Error", {
      status: 500
    });
  }
}


/* =========================
   ADMIN MEMBER LIST
========================= */

async function getMemberList(request, env) {
  try {
    const actor = await getCurrentUser(request, env);

    if (!actor) {
      return errorResponse("로그인이 필요합니다.", 401);
    }

    if (!canManageRoles(actor)) {
      return errorResponse(
        "회원 관리 권한이 없습니다.",
        403
      );
    }

    const result = await env.DB.prepare(`
      SELECT
        id,
        username,
        nickname,
        minecraft_gamertag,
        email,
        role,
        avatar_key,
        created_at
      FROM users
      ORDER BY created_at DESC
      LIMIT 200
    `).all();

    const members = (result.results || []).map(member => {
      const role = normalizeRole(member.role);

      return {
        id: member.id,
        username: member.username,
        nickname: member.nickname || member.username,
        minecraftGamertag:
          member.minecraft_gamertag || "",
        email: member.email,
        role,
        roleName: ROLE_NAMES[role],
        avatarUrl: member.avatar_key
          ? getAvatarUrl(member.id)
          : null,
        createdAt: member.created_at,
        isMasterGM: member.id === MASTER_GM_USER_ID
      };
    });

    return json({
      success: true,
      members
    });

  } catch (error) {
    console.error("회원 목록 오류:", error);

    return errorResponse(
      "회원 목록을 불러오지 못했습니다.",
      500
    );
  }
}


/* =========================
   PUBLIC MEMBER PROFILE
========================= */

async function getPublicMemberProfile(request, env, userId) {
  try {
    // 회원 전용 프로필 조회
    const actor = await getCurrentUser(request, env);

    if (!actor) {
      return errorResponse("로그인이 필요합니다.", 401);
    }

    if (!userId) {
      return errorResponse("회원 정보가 필요합니다.");
    }

    const member = await env.DB.prepare(`
      SELECT
        id,
        nickname,
        minecraft_gamertag,
        role,
        avatar_key,
        created_at
      FROM users
      WHERE id = ?
      LIMIT 1
    `)
      .bind(userId)
      .first();

    if (!member) {
      return errorResponse(
        "회원을 찾을 수 없습니다.",
        404
      );
    }

    const role = normalizeRole(member.role);

    return json({
      success: true,
      member: {
        id: member.id,
        nickname: member.nickname || "이름 없음",
        minecraftGamertag:
          member.minecraft_gamertag || "",
        role,
        roleName: ROLE_NAMES[role],
        avatarUrl: member.avatar_key
          ? getAvatarUrl(member.id)
          : null,
        createdAt: member.created_at
      }
    });

  } catch (error) {
    console.error("공개 프로필 조회 오류:", error);

    return errorResponse(
      "회원 프로필을 불러오지 못했습니다.",
      500
    );
  }
}


/* =========================
   ROLE MANAGEMENT
========================= */

async function changeMemberRole(request, env) {
  try {
    if (!requireSameOrigin(request)) {
      return errorResponse("잘못된 요청입니다.", 403);
    }

    const actor = await getCurrentUser(request, env);

    if (!actor) {
      return errorResponse("로그인이 필요합니다.", 401);
    }

    if (!canManageRoles(actor)) {
      return errorResponse(
        "권한 변경 권한이 없습니다.",
        403
      );
    }

    const data = await request.json();

    const targetId = String(data.userId || "").trim();
    const newRole = String(data.role || "").toUpperCase();

    if (!targetId || !ROLES.includes(newRole)) {
      return errorResponse(
        "올바른 회원 또는 권한을 선택해 주세요."
      );
    }

    const target = await env.DB.prepare(`
      SELECT id, username, role
      FROM users
      WHERE id = ?
    `)
      .bind(targetId)
      .first();

    if (!target) {
      return errorResponse(
        "회원을 찾을 수 없습니다.",
        404
      );
    }

    const targetIsMaster =
      target.id === MASTER_GM_USER_ID;

    const targetIsGM =
      normalizeRole(target.role) === "GM";

    const actorIsMaster =
      isMasterGM(actor);

    // GM 권한 부여는 최초 가입 계정만 가능
    if (newRole === "GM" && !actorIsMaster) {
      return errorResponse(
        "GM 권한은 최초 가입 계정만 부여할 수 있습니다.",
        403
      );
    }

    // 다른 GM은 기존 GM의 권한을 변경할 수 없음
    if (targetIsGM && !actorIsMaster) {
      return errorResponse(
        "다른 GM의 권한은 변경할 수 없습니다.",
        403
      );
    }

    // 최초 가입 계정의 권한은 다른 사람이 변경할 수 없음
    if (targetIsMaster && !actorIsMaster) {
      return errorResponse(
        "최초 가입 계정의 권한은 변경할 수 없습니다.",
        403
      );
    }

    await env.DB.prepare(`
      UPDATE users
      SET
        role = ?,
        updated_at = ?
      WHERE id = ?
    `)
      .bind(
        newRole,
        new Date().toISOString(),
        targetId
      )
      .run();

    return json({
      success: true,
      message: "회원 권한이 변경되었습니다.",
      user: {
        id: targetId,
        username: target.username,
        role: newRole,
        roleName: ROLE_NAMES[newRole]
      }
    });

  } catch (error) {
    console.error("권한 변경 오류:", error);

    return errorResponse(
      "회원 권한 변경에 실패했습니다.",
      500
    );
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

p {
  line-height: 1.6;
  color: #756c7d;
}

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

#result {
  margin-top: 18px;
  overflow-wrap: anywhere;
}
</style>
</head>
<body>
<main>
<h2>SELERIA MAIL</h2>
<p>셀레리아 이메일 발송 시스템 테스트</p>
<p>받는 사람: hwarin1019@gmail.com</p>

<input
  id="token"
  type="password"
  placeholder="테스트 보안 키 입력"
  autocomplete="off"
>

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
    const method = request.method;

    // 회원가입
    if (path === "/api/register") {
      if (method !== "POST") {
        return errorResponse("Method not allowed", 405);
      }

      return registerUser(request, env);
    }

    // 로그인
    if (path === "/api/login") {
      if (method !== "POST") {
        return errorResponse("Method not allowed", 405);
      }

      return loginUser(request, env);
    }

    // 로그인 상태
    if (path === "/api/me") {
      if (method !== "GET") {
        return errorResponse("Method not allowed", 405);
      }

      return checkSession(request, env);
    }

    // 로그아웃
    if (path === "/api/logout") {
      if (method !== "POST") {
        return errorResponse("Method not allowed", 405);
      }

      return logoutUser(request, env);
    }

    // 프로필 이미지 업로드 및 삭제
    if (path === "/api/profile/avatar") {
      if (method === "POST") {
        return uploadProfileImage(request, env);
      }

      if (method === "DELETE") {
        return deleteProfileImage(request, env);
      }

      return errorResponse("Method not allowed", 405);
    }

    // 공개 프로필 이미지
    if (path === "/api/profile-image") {
      if (method !== "GET") {
        return errorResponse("Method not allowed", 405);
      }

      return getProfileImage(request, env);
    }

    // 회원 상세 프로필
    const publicProfileMatch =
      path.match(/^\/api\/members\/([a-f0-9-]+)$/i);

    if (publicProfileMatch) {
      if (method !== "GET") {
        return errorResponse("Method not allowed", 405);
      }

      return getPublicMemberProfile(
        request,
        env,
        publicProfileMatch[1]
      );
    }

    // 회원 목록
    if (path === "/api/admin/members") {
      if (method !== "GET") {
        return errorResponse("Method not allowed", 405);
      }

      return getMemberList(request, env);
    }

    // 회원 권한 변경
    if (path === "/api/admin/members/role") {
      if (method !== "POST") {
        return errorResponse("Method not allowed", 405);
      }

      return changeMemberRole(request, env);
    }

    // 메일 설정 확인
    if (path === "/api/mail-config-check") {
      if (method !== "GET") {
        return errorResponse("Method not allowed", 405);
      }

      return json({
        testToken: Boolean(env.MAIL_TEST_TOKEN),
        mailApiUrl: Boolean(env.MAIL_API_URL),
        mailApiSecret: Boolean(env.MAIL_API_SECRET)
      });
    }

    // 데이터베이스 연결 확인
    if (path === "/api/health") {
      if (method !== "GET") {
        return errorResponse("Method not allowed", 405);
      }

      try {
        const result = await env.DB
          .prepare("SELECT 1 AS connected")
          .first();

        return json({
          success: true,
          database: result.connected === 1
            ? "connected"
            : "error"
        });

      } catch (error) {
        console.error("데이터베이스 연결 오류:", error);

        return errorResponse(
          "Database connection failed",
          500
        );
      }
    }

    // 메일 테스트 페이지
    if (path === "/api/mail-test-page") {
      if (method !== "GET") {
        return new Response("Method Not Allowed", {
          status: 405
        });
      }

      return testPage();
    }

    // 테스트 이메일 발송
    if (path === "/api/mail-test") {
      if (method !== "POST") {
        return errorResponse("Method not allowed", 405);
      }

      const token = request.headers.get("Authorization");

      if (
        !env.MAIL_TEST_TOKEN ||
        token !== `Bearer ${env.MAIL_TEST_TOKEN}`
      ) {
        return errorResponse("Unauthorized", 401);
      }

      try {
        await sendEmail(env, {
          to: "hwarin1019@gmail.com",
          subject: "[셀레리아] 이메일 발송 테스트",
          body:
            "안녕하세요. 셀레리아입니다.\n\n" +
            "이메일 발송 시스템 테스트가 진행되었습니다."
        });

        return json({
          success: true,
          message: "Test email sent"
        });

      } catch (error) {
        console.error("메일 테스트 오류:", error);

        return errorResponse(
          "Email sending failed",
          500
        );
      }
    }

    // 존재하지 않는 API
    if (
      path === "/api" ||
      path.startsWith("/api/")
    ) {
      return errorResponse(
        "API endpoint not found",
        404
      );
    }

    // 일반 홈페이지 파일
    return env.ASSETS.fetch(request);
  }
};
