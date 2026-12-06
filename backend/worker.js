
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
          database: "connected"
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
        return fail("تعذر تحميل بيانات المنيو من قاعدة البيانات.", 500);
      }
    }

    // جميع مسارات الإدارة
    if (path.startsWith("/api/admin/")) {
      const changesData = ["POST", "PUT", "PATCH", "DELETE"].includes(method);

      const auth = await requireAdmin(request, env, {
        csrf: changesData
      });

      if (!auth.ok) {
        return fail(auth.message, 401);
      }

      try {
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
    return env.ASSETS.fetch(request);
  }
};
