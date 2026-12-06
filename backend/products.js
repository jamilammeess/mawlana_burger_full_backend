
const clean = value => String(value ?? "").trim();

function validationError(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function parseBoolean(value, defaultValue = false) {
  if (value === undefined || value === null || value === "") {
    return defaultValue ? 1 : 0;
  }

  if (value === true || value === 1 || value === "1" || value === "true") {
    return 1;
  }

  if (value === false || value === 0 || value === "0" || value === "false") {
    return 0;
  }

  throw validationError("إحدى القيم المنطقية المرسلة غير صالحة.");
}

function validateImagePath(value) {
  const image = clean(value);

  if (!image) return "";

  if (image.length > 1000) {
    throw validationError("مسار الصورة طويل جداً.");
  }

  if (/[\u0000-\u001F\u007F]/.test(image)) {
    throw validationError("مسار الصورة يحتوي على أحرف غير مسموحة.");
  }

  if (/^(javascript|data|vbscript):/i.test(image)) {
    throw validationError("نوع مسار الصورة غير مسموح.");
  }

  if (/^https?:\/\//i.test(image)) {
    return image;
  }

  if (
    image.startsWith("/") ||
    image.includes("\\") ||
    image.split("/").includes("..")
  ) {
    throw validationError("مسار الصورة غير صالح.");
  }

  return image;
}

function validateProduct(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("بيانات المنتج غير صالحة.");
  }

  const product = {
    id: clean(input.id),
    category_id: clean(input.category_id),
    name: clean(input.name),
    english_name: clean(input.english_name),
    price: Number(input.price),
    image: validateImagePath(input.image),
    description: clean(input.description),
    is_new: parseBoolean(input.is_new, false),
    is_featured: parseBoolean(input.is_featured, false),
    badge: clean(input.badge),
    alt: clean(input.alt),
    sort_order: Number(input.sort_order ?? 0),
    is_active: parseBoolean(input.is_active, true)
  };

  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(product.id)) {
    throw validationError(
      "معرّف المنتج يجب أن يتكون من 2 إلى 80 حرفاً إنجليزياً أو رقماً أو شرطة."
    );
  }

  if (!product.category_id) {
    throw validationError("يجب اختيار قسم للمنتج.");
  }

  if (!product.name) {
    throw validationError("اسم المنتج مطلوب.");
  }

  if (product.name.length > 120) {
    throw validationError("اسم المنتج يجب ألا يتجاوز 120 حرفاً.");
  }

  if (product.english_name.length > 120) {
    throw validationError("الاسم الإنجليزي يجب ألا يتجاوز 120 حرفاً.");
  }

  if (product.description.length > 2000) {
    throw validationError("وصف المنتج يجب ألا يتجاوز 2000 حرف.");
  }

  if (product.badge.length > 80) {
    throw validationError("شارة المنتج يجب ألا تتجاوز 80 حرفاً.");
  }

  if (product.alt.length > 300) {
    throw validationError("النص البديل للصورة طويل جداً.");
  }

  if (!Number.isFinite(product.price) || product.price < 0) {
    throw validationError("السعر يجب أن يكون رقماً موجباً أو صفراً.");
  }

  if (!Number.isSafeInteger(product.sort_order)) {
    throw validationError("ترتيب المنتج يجب أن يكون رقماً صحيحاً.");
  }

  if (!product.alt) {
    product.alt = product.name;
  }

  return product;
}

async function ensureCategoryExists(db, categoryId) {
  const category = await db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .bind(categoryId)
    .first();

  if (!category) {
    throw validationError("القسم المحدد غير موجود. اختر قسماً موجوداً.");
  }
}

function handleDatabaseError(error) {
  const message = String(error?.message || "");

  if (message.includes("UNIQUE constraint failed: products.id")) {
    return Object.assign(
      new Error("معرّف المنتج مستخدم مسبقاً. اختر معرّفاً آخر."),
      { status: 409 }
    );
  }

  if (message.includes("FOREIGN KEY constraint failed")) {
    return Object.assign(
      new Error("تعذر حفظ المنتج بسبب ارتباطه بقسم غير موجود."),
      { status: 400 }
    );
  }

  return error;
}

export async function listProducts(db, { activeOnly = false } = {}) {
  const where = activeOnly
    ? "WHERE p.is_active = 1 AND c.is_active = 1"
    : "";

  const { results = [] } = await db
    .prepare(`
      SELECT
        p.*,
        c.name AS category_name
      FROM products p
      LEFT JOIN categories c ON c.id = p.category_id
      ${where}
      ORDER BY c.sort_order, p.sort_order, p.name
    `)
    .all();

  return results;
}

export async function createProduct(db, input) {
  const p = validateProduct(input);

  await ensureCategoryExists(db, p.category_id);

  try {
    await db
      .prepare(`
        INSERT INTO products (
          id,
          category_id,
          name,
          english_name,
          price,
          image,
          description,
          is_new,
          is_featured,
          badge,
          alt,
          sort_order,
          is_active
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .bind(
        p.id,
        p.category_id,
        p.name,
        p.english_name,
        p.price,
        p.image,
        p.description,
        p.is_new,
        p.is_featured,
        p.badge,
        p.alt,
        p.sort_order,
        p.is_active
      )
      .run();
  } catch (error) {
    throw handleDatabaseError(error);
  }

  return await db
    .prepare("SELECT * FROM products WHERE id = ?")
    .bind(p.id)
    .first();
}

export async function updateProduct(db, id, input) {
  const productId = clean(id);

  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(productId)) {
    throw validationError("معرّف المنتج غير صالح.");
  }

  const p = validateProduct({
    ...input,
    id: productId
  });

  await ensureCategoryExists(db, p.category_id);

  try {
    const result = await db
      .prepare(`
        UPDATE products
        SET
          category_id = ?,
          name = ?,
          english_name = ?,
          price = ?,
          image = ?,
          description = ?,
          is_new = ?,
          is_featured = ?,
          badge = ?,
          alt = ?,
          sort_order = ?,
          is_active = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `)
      .bind(
        p.category_id,
        p.name,
        p.english_name,
        p.price,
        p.image,
        p.description,
        p.is_new,
        p.is_featured,
        p.badge,
        p.alt,
        p.sort_order,
        p.is_active,
        productId
      )
      .run();

    if (!result.meta?.changes) {
      throw Object.assign(
        new Error("المنتج غير موجود."),
        { status: 404 }
      );
    }
  } catch (error) {
    throw handleDatabaseError(error);
  }

  return await db
    .prepare("SELECT * FROM products WHERE id = ?")
    .bind(productId)
    .first();
}

export async function deleteProduct(db, id) {
  const productId = clean(id);

  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(productId)) {
    throw validationError("معرّف المنتج غير صالح.");
  }

  const result = await db
    .prepare("DELETE FROM products WHERE id = ?")
    .bind(productId)
    .run();

  if (!result.meta?.changes) {
    throw Object.assign(
      new Error("المنتج غير موجود."),
      { status: 404 }
    );
  }

  return true;
}
