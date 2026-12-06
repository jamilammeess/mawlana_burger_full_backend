
const ALLOWED = new Set([
  "name",
  "englishName",
  "tagline",
  "pageTitle",
  "description",
  "primaryColor",
  "currency",
  "logo",
  "heroImage",
  "whatsapp",
  "alibabaWhatsapp",
  "footerDeliveryWhatsapp",
  "footerAdminWhatsapp",
  "googleAnalyticsId",
  "latitude",
  "longitude",
  "pricePerKm"
]);

const PUBLIC_KEYS = new Set([
  "name",
  "englishName",
  "tagline",
  "pageTitle",
  "description",
  "primaryColor",
  "currency",
  "logo",
  "heroImage",
  "whatsapp",
  "alibabaWhatsapp",
  "footerDeliveryWhatsapp",
  "footerAdminWhatsapp",
  "latitude",
  "longitude",
  "pricePerKm"
]);

const DEFAULTS = {
  name: "المطعم",
  englishName: "RESTAURANT",
  tagline: "أهلاً بكم",
  pageTitle: "Restaurant Menu",
  description: "المنيو الإلكتروني",
  primaryColor: "#7C0434",
  currency: "ل.س",
  logo: "images/logo.jpg",
  heroImage: "images/hero-burger.png",
  whatsapp: "",
  alibabaWhatsapp: "",
  footerDeliveryWhatsapp: "",
  footerAdminWhatsapp: "",
  googleAnalyticsId: "",
  latitude: 0,
  longitude: 0,
  pricePerKm: 0
};

const NUMERIC_KEYS = new Set([
  "latitude",
  "longitude",
  "pricePerKm"
]);

function validationError(message) {
  return Object.assign(new Error(message), { status: 400 });
}

function parseValue(value) {
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function validateText(key, value) {
  const normalized = String(value ?? "").trim();

  const limits = {
    name: 120,
    englishName: 120,
    tagline: 250,
    pageTitle: 180,
    description: 2000,
    currency: 20,
    logo: 1000,
    heroImage: 1000,
    whatsapp: 20,
    alibabaWhatsapp: 20,
    footerDeliveryWhatsapp: 20,
    footerAdminWhatsapp: 20,
    googleAnalyticsId: 50
  };

  if (normalized.length > limits[key]) {
    throw validationError(`قيمة ${key} تجاوزت الحد المسموح.`);
  }

  if (/[\u0000-\u001F\u007F]/.test(normalized)) {
    throw validationError(`قيمة ${key} تحتوي على أحرف غير مسموحة.`);
  }

  return normalized;
}

function validateImagePath(key, value) {
  const normalized = validateText(key, value);

  if (!normalized) return "";

  if (/^(javascript|data|vbscript):/i.test(normalized)) {
    throw validationError(`مسار ${key} غير مسموح.`);
  }

  if (/^https?:\/\//i.test(normalized)) {
    return normalized;
  }

  if (
    normalized.startsWith("/") ||
    normalized.includes("\\") ||
    normalized.split("/").includes("..")
  ) {
    throw validationError(`مسار ${key} غير صالح.`);
  }

  return normalized;
}

function validatePhone(key, value) {
  const normalized = validateText(key, value);

  if (normalized && !/^[0-9]{7,15}$/.test(normalized)) {
    throw validationError(`رقم واتساب في ${key} يجب أن يحتوي على 7 إلى 15 رقماً دون رموز أو مسافات.`);
  }

  return normalized;
}

function normalizeSetting(key, value) {
  if (NUMERIC_KEYS.has(key)) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
      throw validationError(`قيمة ${key} يجب أن تكون رقماً صالحاً.`);
    }

    if (key === "latitude" && (number < -90 || number > 90)) {
      throw validationError("خط العرض يجب أن يكون بين -90 و90.");
    }

    if (key === "longitude" && (number < -180 || number > 180)) {
      throw validationError("خط الطول يجب أن يكون بين -180 و180.");
    }

    if (key === "pricePerKm" && number < 0) {
      throw validationError("سعر التوصيل لكل كيلومتر لا يمكن أن يكون سالباً.");
    }

    return number;
  }

  if (key === "primaryColor") {
    const color = validateText(key, value);

    if (!/^#[0-9a-fA-F]{6}$/.test(color)) {
      throw validationError("اللون الأساسي يجب أن يكون بصيغة HEX مثل #7C0434.");
    }

    return color;
  }

  if ([
    "whatsapp",
    "alibabaWhatsapp",
    "footerDeliveryWhatsapp",
    "footerAdminWhatsapp"
  ].includes(key)) {
    return validatePhone(key, value);
  }

  if (key === "logo" || key === "heroImage") {
    return validateImagePath(key, value);
  }

  if (key === "googleAnalyticsId") {
    const id = validateText(key, value);

    if (id && !/^[A-Za-z0-9_-]+$/.test(id)) {
      throw validationError("معرّف Google Analytics غير صالح.");
    }

    return id;
  }

  return validateText(key, value);
}

export async function getSettings(db) {
  const { results = [] } = await db
    .prepare("SELECT key, value FROM settings")
    .all();

  const out = { ...DEFAULTS };

  for (const row of results) {
    if (ALLOWED.has(row.key)) {
      out[row.key] = parseValue(row.value);
    }
  }

  return out;
}

export async function getPublicSettings(db) {
  const settings = await getSettings(db);
  const publicSettings = {};

  for (const key of PUBLIC_KEYS) {
    publicSettings[key] = settings[key];
  }

  return publicSettings;
}

export async function updateSettings(db, input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw validationError("بيانات الإعدادات غير صالحة.");
  }

  const entries = Object.entries(input)
    .filter(([key]) => ALLOWED.has(key));

  if (entries.length === 0) {
    throw validationError("لم يتم إرسال إعدادات صالحة للحفظ.");
  }

  const statements = entries.map(([key, value]) => {
    const normalized = normalizeSetting(key, value);

    return db
      .prepare(`
        INSERT INTO settings (key, value, updated_at)
        VALUES (?, ?, CURRENT_TIMESTAMP)
        ON CONFLICT(key)
        DO UPDATE SET
          value = excluded.value,
          updated_at = CURRENT_TIMESTAMP
      `)
      .bind(key, JSON.stringify(normalized));
  });

  await db.batch(statements);

  return await getSettings(db);
}
