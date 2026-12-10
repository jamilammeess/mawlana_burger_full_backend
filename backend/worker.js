import {
  handleLogin,
  handleLogout,
  requireAdmin
} from "./auth.js";

import {
  listProducts,
  createProduct,
  updateProduct,
  deleteProduct
} from "./products.js";

import {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory
} from "./categories.js";

import {
  getSettings,
  updateSettings,
  getPublicSettings
} from "./settings.js";

/* =========================================================
   GENERAL CONFIGURATION
   ========================================================= */

const GITHUB_OWNER = "jamilammeess";
const GITHUB_REPO = "mawlana_burger_full_backend";
const GITHUB_BRANCH = "main";

const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store"
    }
  });

const fail = (message, status = 400) =>
  json({ success: false, message }, status);

const readBody = async request => {
  try {
    return await request.json();
  } catch {
    return null;
  }
};

/* =========================================================
   IMAGE VALIDATION
   ========================================================= */

function detectImageType(bytes) {
  // JPEG
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xFF &&
    bytes[1] === 0xD8 &&
    bytes[2] === 0xFF
  ) {
    return {
      mime: "image/jpeg",
      extension: "jpg"
    };
  }

  // PNG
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
      mime: "image/png",
      extension: "png"
    };
  }

  // GIF
  if (
    bytes.length >= 6 &&
    String.fromCharCode(...bytes.slice(0, 6))
      .match(/^GIF8[79]a$/)
  ) {
    return {
      mime: "image/gif",
      extension: "gif"
    };
  }

  // WEBP
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return {
      mime: "image/webp",
      extension: "webp"
    };
  }

  return null;
}

/* =========================================================
   BASE64 CONVERSION
   ========================================================= */

function bytesToBase64(bytes) {
  let result = "";

  // حجم القطعة من مضاعفات 3 لتجنب كسر Base64
  const chunkSize = 24576;

  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    const chunk = bytes.subarray(
      offset,
      Math.min(offset + chunkSize, bytes.length)
    );

    result += btoa(String.fromCharCode(...chunk));
  }

  return result;
}

/* =========================================================
   GITHUB IMAGE UPLOAD
   ========================================================= */

async function uploadImageToGitHub(file, env) {
  if (!env.GITHUB_TOKEN) {
    throw Object.assign(
      new Error("لم يتم إعداد GITHUB_TOKEN في Cloudflare."),
      { status: 503 }
    );
  }

  if (!file || typeof file.arrayBuffer !== "function") {
    throw Object.assign(
      new Error("لم يتم اختيار صورة صالحة."),
      { status: 400 }
    );
  }

  if (file.size <= 0) {
    throw Object.assign(
      new Error("ملف الصورة فارغ."),
      { status: 400 }
    );
  }

  if (file.size > MAX_IMAGE_SIZE) {
    throw Object.assign(
      new Error("حجم الصورة يتجاوز الحد المسموح وهو 5 MB."),
      { status: 413 }
    );
  }

  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);

  const detected = detectImageType(bytes);

  if (!detected) {
    throw Object.assign(
      new Error("نوع الصورة غير مدعوم أو أن الملف غير صالح."),
      { status: 415 }
    );
  }

  const declaredType = String(file.type || "").toLowerCase();

  if (
    declaredType &&
    declaredType !== detected.mime &&
    !(
      declaredType === "image/jpg" &&
      detected.mime === "image/jpeg"
    )
  ) {
    throw Object.assign(
      new Error("امتداد الصورة لا يتوافق مع محتواها."),
      { status: 415 }
    );
  }

  const filename =
    `${crypto.randomUUID()}.${detected.extension}`;

  const imagePath = `images/products/${filename}`;

  const base64Content = bytesToBase64(bytes);

  const githubUrl =
    `https://api.github.com/repos/` +
    `${GITHUB_OWNER}/${GITHUB_REPO}/contents/` +
    imagePath
      .split("/")
      .map(encodeURIComponent)
      .join("/");

  const githubResponse = await fetch(githubUrl, {
    method: "PUT",

    headers: {
      "Authorization": `Bearer ${env.GITHUB_TOKEN}`,
      "Accept": "application/vnd.github+json",
      "Content-Type": "application/json",
      "User-Agent": "mawlana-burger-worker",
      "X-GitHub-Api-Version": "2022-11-28"
    },

    body: JSON.stringify({
      message: `Upload product image: ${filename}`,
      content: base64Content,
      branch: GITHUB_BRANCH
    })
  });

  if (!githubResponse.ok) {
    let githubError = {};

    try {
      githubError = await githubResponse.json();
    } catch {
      githubError = {};
    }

    // لا نعيد تفاصيل GitHub أو أي بيانات حساسة للعميل
    if (
      githubResponse.status === 401 ||
      githubResponse.status === 403
    ) {
      throw Object.assign(
        new Error(
          "رفض GitHub عملية الرفع. تحقق من صلاحية GITHUB_TOKEN وصلاحيات المستودع."
        ),
        { status: 502 }
      );
    }

    if (githubResponse.status === 404) {
      throw Object.assign(
        new Error(
          "تعذر الوصول إلى المستودع أو الفرع المحدد. تحقق من إعدادات GitHub."
        ),
        { status: 502 }
      );
    }

    throw Object.assign(
      new Error(
        "فشل رفع الصورة إلى GitHub. حاول مرة أخرى."
      ),
      { status: 502 }
    );
  }

  return {
    image: imagePath,
    filename
  };
}

/* =========================================================
   PRODUCT IMAGE UPLOAD ROUTE
   ========================================================= */

async function handleProductImageUpload(request, env) {
  let formData;

  try {
    formData = await request.formData();
  } catch {
    return fail("تعذر قراءة ملف الصورة.", 400);
  }

  const file = formData.get("image");

  if (!file || typeof file.arrayBuffer !== "function") {
    return fail("لم يتم إرسال ملف الصورة.", 400);
  }

  try {
    const result = await uploadImageToGitHub(file, env);

    return json({
      success: true,
      image: result.image,
      filename: result.filename,
      message: "تم رفع الصورة إلى GitHub بنجاح."
    }, 201);

  } catch (error) {
    return fail(
      error.message || "تعذر رفع الصورة.",
      error.status || 500
    );
  }
}

/* =========================================================
   MAIN WORKER
   ========================================================= */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "") || "/";
    const method = request.method.toUpperCase();

    // فحص اتصال قاعدة البيانات
    if (path === "/api/health" && method === "GET") {
      try {
        await env.DB.prepare("SELECT 1").first();

        return json({
          success: true,
          service: "restaurant-menu-api",
          database: "connected",
          imageStorage: env.GITHUB_TOKEN
            ? "github-configured"
            : "not-configured"
        });

      } catch {
        return json({
          success: false,
          service: "restaurant-menu-api",
          database: "not-ready"
        }, 503);
      }
    }

    // تسجيل الدخول
    if (path === "/api/auth/login" && method === "POST") {
      return handleLogin(request, env);
    }

    // تسجيل الخروج
    if (path === "/api/auth/logout" && method === "POST") {
      return handleLogout(request, env);
    }

    // المنيو العام
    if (path === "/api/public/menu" && method === "GET") {
      try {
        const [settings, categories, products] = await Promise.all([
          getPublicSettings(env.DB),
          listCategories(env.DB, { activeOnly: true }),
          listProducts(env.DB, { activeOnly: true })
        ]);

        return json({
          success: true,
          settings,
          delivery: {
            latitude: Number(settings.latitude ?? 0),
            longitude: Number(settings.longitude ?? 0),
            pricePerKm: Number(settings.pricePerKm ?? 0)
          },
          categories,
          products
        });

      } catch {
        return fail(
          "تعذر تحميل بيانات المنيو من قاعدة البيانات.",
          500
        );
      }
    }

    // جميع مسارات الإدارة
    if (path.startsWith("/api/admin/")) {
      const changesData = [
        "POST",
        "PUT",
        "PATCH",
        "DELETE"
      ].includes(method);

      const auth = await requireAdmin(request, env, {
        csrf: changesData
      });

      if (!auth.ok) {
        return fail(auth.message, 401);
      }

      try {
        // رفع صور المنتجات إلى GitHub
        if (
          path === "/api/admin/uploads/products" &&
          method === "POST"
        ) {
          return await handleProductImageUpload(request, env);
        }

        // المنتجات
        if (path === "/api/admin/products") {
          if (method === "GET") {
            return json({
              success: true,
              products: await listProducts(env.DB, {
                activeOnly: false
              })
            });
          }

          if (method === "POST") {
            const body = await readBody(request);

            if (!body) {
              return fail("بيانات المنتج غير صالحة.");
            }

            return json({
              success: true,
              product: await createProduct(env.DB, body)
            }, 201);
          }
        }

        const productMatch = path.match(
          /^\/api\/admin\/products\/([^/]+)$/
        );

        if (productMatch) {
          const id = decodeURIComponent(productMatch[1]);

          if (method === "PUT") {
            const body = await readBody(request);

            if (!body) {
              return fail("بيانات المنتج غير صالحة.");
            }

            return json({
              success: true,
              product: await updateProduct(env.DB, id, body)
            });
          }

          if (method === "DELETE") {
            return json({
              success: true,
              deleted: await deleteProduct(env.DB, id)
            });
          }
        }

        // الأقسام
        if (path === "/api/admin/categories") {
          if (method === "GET") {
            return json({
              success: true,
              categories: await listCategories(env.DB, {
                activeOnly: false
              })
            });
          }

          if (method === "POST") {
            const body = await readBody(request);

            if (!body) {
              return fail("بيانات القسم غير صالحة.");
            }

            return json({
              success: true,
              category: await createCategory(env.DB, body)
            }, 201);
          }
        }

        const categoryMatch = path.match(
          /^\/api\/admin\/categories\/([^/]+)$/
        );

        if (categoryMatch) {
          const id = decodeURIComponent(categoryMatch[1]);

          if (method === "PUT") {
            const body = await readBody(request);

            if (!body) {
              return fail("بيانات القسم غير صالحة.");
            }

            return json({
              success: true,
              category: await updateCategory(env.DB, id, body)
            });
          }

          if (method === "DELETE") {
            return json({
              success: true,
              deleted: await deleteCategory(env.DB, id)
            });
          }
        }

        // إعدادات المطعم
        if (path === "/api/admin/settings") {
          if (method === "GET") {
            return json({
              success: true,
              settings: await getSettings(env.DB)
            });
          }

          if (method === "PUT") {
            const body = await readBody(request);

            if (!body) {
              return fail("إعدادات غير صالحة.");
            }

            return json({
              success: true,
              settings: await updateSettings(env.DB, body)
            });
          }
        }

        return fail("المسار غير موجود.", 404);

      } catch (error) {
        const status = error.status || 500;

        return fail(
          error.message || "حدث خطأ في الخادم.",
          status
        );
      }
    }

    // الملفات الثابتة: المنيو ولوحة الإدارة والصور
    // الملفات الثابتة: المنيو ولوحة الإدارة والصور
if (
  !env.ASSETS ||
  typeof env.ASSETS.fetch !== "function"
) {
  return fail(
    "خدمة الملفات الثابتة غير متاحة في بيئة Worker الحالية.",
    503
  );
}

return env.ASSETS.fetch(request);
  }
};