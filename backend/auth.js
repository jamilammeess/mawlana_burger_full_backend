
const encoder = new TextEncoder();
const decoder = new TextDecoder();

const SESSION_COOKIE = "__Host-restaurant_session";
const CSRF_COOKIE = "__Host-restaurant_csrf";

const SESSION_SECONDS = 8 * 60 * 60;
const LOGIN_WINDOW_SECONDS = 15 * 60;
const MAX_LOGIN_ATTEMPTS = 5;

function response(data, status = 200, cookies = []) {
  const headers = new Headers({
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store"
  });

  for (const cookie of cookies) {
    headers.append("Set-Cookie", cookie);
  }

  return new Response(JSON.stringify(data), { status, headers });
}

function toBase64Url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), char => char.charCodeAt(0));
}

function randomToken() {
  return toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
}

async function hash(value) {
  const result = await crypto.subtle.digest("SHA-256", encoder.encode(value));

  return Array.from(new Uint8Array(result))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < a.length; i++) {
    difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }

  return difference === 0;
}

async function keyFor(secret) {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}

async function sign(payload, secret) {
  const body = toBase64Url(encoder.encode(JSON.stringify(payload)));
  const key = await keyFor(secret);

  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(body)
  );

  return `${body}.${toBase64Url(signature)}`;
}

async function verify(token, secret) {
  try {
    if (typeof token !== "string" || !secret) return null;

    const parts = token.split(".");
    if (parts.length !== 2) return null;

    const [body, signature] = parts;
    if (!body || !signature) return null;

    const key = await keyFor(secret);

    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      fromBase64Url(signature),
      encoder.encode(body)
    );

    if (!valid) return null;

    const payload = JSON.parse(decoder.decode(fromBase64Url(body)));

    if (
      !payload ||
      typeof payload.sub !== "string" ||
      typeof payload.jti !== "string" ||
      !Number.isSafeInteger(payload.exp) ||
      payload.exp <= Math.floor(Date.now() / 1000)
    ) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

function getCookie(request, name) {
  const cookieHeader = request.headers.get("Cookie") || "";

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");

    if (separator === -1) continue;

    const key = part.slice(0, separator).trim();
    const value = part.slice(separator + 1).trim();

    if (key === name) return value;
  }

  return "";
}

function sessionCookie(token) {
  return `${SESSION_COOKIE}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; HttpOnly; Secure; SameSite=Strict`;
}

function csrfCookie(token) {
  return `${CSRF_COOKIE}=${token}; Path=/; Max-Age=${SESSION_SECONDS}; Secure; SameSite=Strict`;
}

function clearCookies() {
  return [
    `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict`,
    `${CSRF_COOKIE}=; Path=/; Max-Age=0; Secure; SameSite=Strict`
  ];
}

function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

async function loginKey(request, env) {
  return hash(`${env.AUTH_SECRET}:${clientIp(request)}`);
}

async function isRateLimited(request, env) {
  const key = await loginKey(request, env);
  const now = Math.floor(Date.now() / 1000);

  const record = await env.DB
    .prepare(`
      SELECT attempts, window_started_at
      FROM auth_login_attempts
      WHERE ip_hash = ?
    `)
    .bind(key)
    .first();

  if (!record) return false;

  if (now - Number(record.window_started_at) >= LOGIN_WINDOW_SECONDS) {
    await env.DB
      .prepare("DELETE FROM auth_login_attempts WHERE ip_hash = ?")
      .bind(key)
      .run();

    return false;
  }

  return Number(record.attempts) >= MAX_LOGIN_ATTEMPTS;
}

async function recordFailedAttempt(request, env) {
  const key = await loginKey(request, env);
  const now = Math.floor(Date.now() / 1000);
  const resetBefore = now - LOGIN_WINDOW_SECONDS;

  await env.DB.prepare(`
    INSERT INTO auth_login_attempts (
      ip_hash,
      attempts,
      window_started_at
    )
    VALUES (?, 1, ?)
    ON CONFLICT(ip_hash) DO UPDATE SET
      attempts = CASE
        WHEN window_started_at <= ? THEN 1
        ELSE attempts + 1
      END,
      window_started_at = CASE
        WHEN window_started_at <= ? THEN excluded.window_started_at
        ELSE window_started_at
      END
  `)
    .bind(key, now, resetBefore, resetBefore)
    .run();
}

async function validCsrf(request, session) {
  const cookieToken = getCookie(request, CSRF_COOKIE);
  const headerToken = request.headers.get("X-CSRF-Token") || "";

  if (!cookieToken || !headerToken || !safeEqual(cookieToken, headerToken)) {
    return false;
  }

  const storedHash = await hash(cookieToken);

  return safeEqual(storedHash, session.csrf_hash);
}

export async function handleLogin(request, env) {
  if (!env.ADMIN_USERNAME || !env.ADMIN_PASSWORD || !env.AUTH_SECRET) {
    return response({
      success: false,
      message: "لم يتم إعداد بيانات دخول المدير وأسرار المصادقة في Cloudflare."
    }, 503);
  }

  if (!env.DB) {
    return response({
      success: false,
      message: "قاعدة البيانات غير متاحة."
    }, 503);
  }

  try {
    if (await isRateLimited(request, env)) {
      return response({
        success: false,
        message: "تم تجاوز عدد محاولات تسجيل الدخول. حاول مجدداً بعد 15 دقيقة."
      }, 429);
    }

    const body = await request.json();

    if (
      !body ||
      typeof body !== "object" ||
      Array.isArray(body) ||
      typeof body.username !== "string" ||
      typeof body.password !== "string"
    ) {
      return response({
        success: false,
        message: "بيانات الدخول غير صالحة."
      }, 400);
    }

    const username = body.username.trim();
    const password = body.password;

    if (
      username !== env.ADMIN_USERNAME ||
      password !== env.ADMIN_PASSWORD
    ) {
      await recordFailedAttempt(request, env);

      return response({
        success: false,
        message: "اسم المستخدم أو كلمة المرور غير صحيحة."
      }, 401);
    }

    const now = Math.floor(Date.now() / 1000);
    const expiresAt = now + SESSION_SECONDS;

    const sessionId = randomToken();
    const csrfToken = randomToken();
    const csrfHash = await hash(csrfToken);

    await env.DB.prepare(`
      INSERT INTO admin_sessions (
        id,
        username,
        csrf_hash,
        expires_at,
        created_at
      )
      VALUES (?, ?, ?, ?, ?)
    `)
      .bind(
        sessionId,
        env.ADMIN_USERNAME,
        csrfHash,
        expiresAt,
        now
      )
      .run();

    const token = await sign({
      sub: env.ADMIN_USERNAME,
      jti: sessionId,
      exp: expiresAt
    }, env.AUTH_SECRET);

    const attemptKey = await loginKey(request, env);

    await env.DB
      .prepare("DELETE FROM auth_login_attempts WHERE ip_hash = ?")
      .bind(attemptKey)
      .run();

    return response({
      success: true,
      expiresIn: SESSION_SECONDS
    }, 200, [
      sessionCookie(token),
      csrfCookie(csrfToken)
    ]);

  } catch {
    return response({
      success: false,
      message: "تعذر إتمام تسجيل الدخول حالياً."
    }, 500);
  }
}

export async function requireAdmin(request, env, { csrf = false } = {}) {
  if (!env.AUTH_SECRET || !env.DB) {
    return {
      ok: false,
      message: "إعداد المصادقة غير مكتمل."
    };
  }

  try {
    const token = getCookie(request, SESSION_COOKIE);
    const payload = await verify(token, env.AUTH_SECRET);

    if (!payload || payload.sub !== env.ADMIN_USERNAME) {
      return {
        ok: false,
        message: "انتهت الجلسة أو لا تملك صلاحية الوصول. سجّل الدخول مجدداً."
      };
    }

    const now = Math.floor(Date.now() / 1000);

    const session = await env.DB.prepare(`
      SELECT id, username, csrf_hash, expires_at
      FROM admin_sessions
      WHERE id = ? AND username = ? AND expires_at > ?
    `)
      .bind(payload.jti, env.ADMIN_USERNAME, now)
      .first();

    if (!session) {
      return {
        ok: false,
        message: "الجلسة غير صالحة أو انتهت. سجّل الدخول مجدداً."
      };
    }

    if (csrf && !(await validCsrf(request, session))) {
      return {
        ok: false,
        message: "تعذر التحقق من أمان الطلب. حدّث الصفحة وحاول مجدداً."
      };
    }

    return {
      ok: true,
      user: session.username,
      sessionId: session.id
    };

  } catch {
    return {
      ok: false,
      message: "تعذر التحقق من الجلسة."
    };
  }
}

export async function handleLogout(request, env) {
  try {
    const token = getCookie(request, SESSION_COOKIE);
    const payload = await verify(token, env.AUTH_SECRET);

    if (payload && env.DB) {
      const session = await env.DB.prepare(`
        SELECT id, csrf_hash
        FROM admin_sessions
        WHERE id = ?
      `)
        .bind(payload.jti)
        .first();

      if (session && await validCsrf(request, session)) {
        await env.DB
          .prepare("DELETE FROM admin_sessions WHERE id = ?")
          .bind(payload.jti)
          .run();
      }
    }
  } catch {
    // نمسح ملفات الارتباط حتى لو كانت الجلسة غير صالحة.
  }

  return response({
    success: true,
    message: "تم تسجيل الخروج."
  }, 200, clearCookies());
}
