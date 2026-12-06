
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

  throw validationError("حالة القسم غير صالحة.");
}

function validate(input, idOverride) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("بيانات القسم غير صالحة.");
  }

  const id = idOverride || clean(input.id);

  const item = {
    id,
    name: clean(input.name),
    english_name: clean(input.english_name),
    sort_order: Number(input.sort_order ?? 0),
    is_active: parseBoolean(input.is_active, true)
  };

  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(item.id)) {
    throw validationError(
      "معرّف القسم يجب أن يتكون من 2 إلى 80 حرفاً إنجليزياً أو رقماً أو شرطة."
    );
  }

  if (!item.name) {
    throw validationError("اسم القسم مطلوب.");
  }

  if (item.name.length > 120) {
    throw validationError("اسم القسم يجب ألا يتجاوز 120 حرفاً.");
  }

  if (item.english_name.length > 120) {
    throw validationError("الاسم الإنجليزي يجب ألا يتجاوز 120 حرفاً.");
  }

  if (!Number.isSafeInteger(item.sort_order)) {
    throw validationError("ترتيب القسم يجب أن يكون رقماً صحيحاً.");
  }

  return item;
}

function handleDatabaseError(error) {
  const message = String(error?.message || "");

  if (message.includes("UNIQUE constraint failed: categories.id")) {
    return Object.assign(
      new Error("معرّف القسم مستخدم مسبقاً. اختر معرّفاً آخر."),
      { status: 409 }
    );
  }

  if (message.includes("FOREIGN KEY constraint failed")) {
    return Object.assign(
      new Error("لا يمكن تنفيذ العملية بسبب ارتباط القسم ببيانات أخرى."),
      { status: 409 }
    );
  }

  return error;
}

export async function listCategories(db, { activeOnly = false } = {}) {
  const where = activeOnly ? "WHERE is_active = 1" : "";

  const { results = [] } = await db
    .prepare(`
      SELECT *
      FROM categories
      ${where}
      ORDER BY sort_order, name
    `)
    .all();

  return results;
}

export async function createCategory(db, input) {
  const c = validate(input);

  try {
    await db
      .prepare(`
        INSERT INTO categories (
          id,
          name,
          english_name,
          sort_order,
          is_active
        )
        VALUES (?, ?, ?, ?, ?)
      `)
      .bind(
        c.id,
        c.name,
        c.english_name,
        c.sort_order,
        c.is_active
      )
      .run();
  } catch (error) {
    throw handleDatabaseError(error);
  }

  return await db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .bind(c.id)
    .first();
}

export async function updateCategory(db, id, input) {
  const categoryId = clean(id);

  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(categoryId)) {
    throw validationError("معرّف القسم غير صالح.");
  }

  const c = validate(input, categoryId);

  try {
    const result = await db
      .prepare(`
        UPDATE categories
        SET
          name = ?,
          english_name = ?,
          sort_order = ?,
          is_active = ?,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = ?
      `)
      .bind(
        c.name,
        c.english_name,
        c.sort_order,
        c.is_active,
        categoryId
      )
      .run();

    if (!result.meta?.changes) {
      throw Object.assign(
        new Error("القسم غير موجود."),
        { status: 404 }
      );
    }
  } catch (error) {
    throw handleDatabaseError(error);
  }

  return await db
    .prepare("SELECT * FROM categories WHERE id = ?")
    .bind(categoryId)
    .first();
}

export async function deleteCategory(db, id) {
  const categoryId = clean(id);

  if (!/^[a-zA-Z0-9_-]{2,80}$/.test(categoryId)) {
    throw validationError("معرّف القسم غير صالح.");
  }

  const category = await db
    .prepare("SELECT id FROM categories WHERE id = ?")
    .bind(categoryId)
    .first();

  if (!category) {
    throw Object.assign(
      new Error("القسم غير موجود."),
      { status: 404 }
    );
  }

  const count = await db
    .prepare("SELECT COUNT(*) AS total FROM products WHERE category_id = ?")
    .bind(categoryId)
    .first();

  if (Number(count?.total || 0) > 0) {
    throw Object.assign(
      new Error("لا يمكن حذف قسم يحتوي على منتجات. انقل المنتجات أو احذفها أولاً."),
      { status: 409 }
    );
  }

  try {
    const result = await db
      .prepare("DELETE FROM categories WHERE id = ?")
      .bind(categoryId)
      .run();

    if (!result.meta?.changes) {
      throw Object.assign(
        new Error("القسم غير موجود."),
        { status: 404 }
      );
    }
  } catch (error) {
    throw handleDatabaseError(error);
  }

  return true;
}
