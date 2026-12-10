const API = "";

const $ = id => document.getElementById(id);

let products = [];
let categories = [];
let settings = {};

let productImageUploadPromise = null;
let productImageSelectionVersion = 0;

/* =========================================================
   AUTHENTICATION & API
   ========================================================= */

function getCookie(name) {
    const cookies = document.cookie.split(";");

    for (const cookie of cookies) {
        const separator = cookie.indexOf("=");

        if (separator === -1) continue;

        const key = cookie.slice(0, separator).trim();
        const value = cookie.slice(separator + 1).trim();

        if (key === name) return value;
    }

    return "";
}

function getCsrfToken() {
    return getCookie("__Host-restaurant_csrf");
}

async function api(path, options = {}) {
    const method = (options.method || "GET").toUpperCase();

    const headers = {
        ...(options.headers || {})
    };

    if (
        options.body !== undefined &&
        !(options.body instanceof FormData)
    ) {
        headers["Content-Type"] = "application/json";
    }

    if (["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
        const csrfToken = getCsrfToken();

        if (!csrfToken) {
            location.replace("login.html");
            throw new Error("انتهت الجلسة. سجّل الدخول مجدداً.");
        }

        headers["X-CSRF-Token"] = csrfToken;
    }

    const response = await fetch(`${API}${path}`, {
        ...options,
        method,
        credentials: "same-origin",
        headers
    });

    let data = {};

    try {
        data = await response.json();
    } catch {
        data = {};
    }

    if (response.status === 401) {
        location.replace("login.html");
        throw new Error(data.message || "انتهت الجلسة.");
    }

    if (response.status === 403) {
        throw new Error(data.message || "تم رفض الطلب لأسباب أمنية.");
    }

    if (!response.ok || data.success === false) {
        throw new Error(data.message || "تعذر تنفيذ الطلب.");
    }

    return data;
}

/* =========================================================
   GENERAL HELPERS
   ========================================================= */

function message(text, error = false) {
    const el = $("globalMessage");

    el.textContent = text;
    el.className = "global-message show" + (error ? " error" : "");

    setTimeout(() => {
        el.classList.remove("show");
    }, 4500);
}

function esc(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[character]));
}

// تحويل مسار الصورة ليعمل من داخل dashboard أيضاً
function productImageUrl(path) {
    const image = String(path || "").trim();

    if (!image) return "";

    if (/^(https?:)?\/\//i.test(image)) {
        return image;
    }

    if (image.startsWith("/")) {
        return image;
    }

    return `../${image.replace(/^\.?\//, "")}`;
}

/* =========================================================
   NAVIGATION
   ========================================================= */

function showView(name) {
    document.querySelectorAll(".admin-view").forEach(element => {
        element.classList.toggle(
            "active",
            element.id === `view-${name}`
        );
    });

    document.querySelectorAll(".nav-button").forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.view === name
        );
    });
}

document.querySelectorAll(".nav-button").forEach(button => {
    button.addEventListener("click", () => {
        showView(button.dataset.view);
    });
});

/* =========================================================
   LOAD DATA
   ========================================================= */

async function loadAll() {
    try {
        const [
            productsResponse,
            categoriesResponse,
            settingsResponse
        ] = await Promise.all([
            api("/api/admin/products"),
            api("/api/admin/categories"),
            api("/api/admin/settings")
        ]);

        products = productsResponse.products || [];
        categories = categoriesResponse.categories || [];
        settings = settingsResponse.settings || {};

        renderProducts();
        renderCategories();
        fillSettings();

    } catch (error) {
        message(error.message, true);
    }
}

/* =========================================================
   PRODUCT IMAGE UPLOAD
   ========================================================= */

function setProductImagePreview(path) {
    const preview = $("productImagePreview");

    if (!preview) return;

    if (!path) {
        preview.removeAttribute("src");
        preview.style.display = "none";
        return;
    }

    preview.src = productImageUrl(path);
    preview.style.display = "block";
}

function setProductImageStatus(text, error = false) {
    const status = $("productImageStatus");

    if (!status) return;

    status.textContent = text;
    status.style.color = error ? "#B42318" : "";
}

async function uploadProductImage(file) {
    const formData = new FormData();

    formData.append("image", file);

    return await api("/api/admin/uploads/products", {
        method: "POST",
        body: formData
    });
}

async function handleProductImageSelection(event) {
    const file = event.target.files?.[0];

    if (!file) return;

    const version = ++productImageSelectionVersion;

    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
        "image/gif"
    ];

    if (!allowedTypes.includes(file.type)) {
        event.target.value = "";

        setProductImageStatus(
            "نوع الصورة غير مدعوم. استخدم JPG أو PNG أو WebP أو GIF.",
            true
        );

        message("نوع الصورة غير مدعوم.", true);
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        event.target.value = "";

        setProductImageStatus(
            "حجم الصورة أكبر من 5 MB.",
            true
        );

        message("حجم الصورة يتجاوز 5 MB.", true);
        return;
    }

    if (file.size <= 0) {
        event.target.value = "";

        setProductImageStatus("ملف الصورة فارغ.", true);
        return;
    }

    const localPreview = URL.createObjectURL(file);

    const preview = $("productImagePreview");

    preview.src = localPreview;
    preview.style.display = "block";

    setProductImageStatus("جارٍ رفع الصورة إلى GitHub...");

    const uploadTask = (async () => {
        try {
            const response = await uploadProductImage(file);

            // تجاهل نتيجة أي رفع سابق إذا اختار المستخدم صورة أحدث
            if (version !== productImageSelectionVersion) {
                return response;
            }

            $("productImage").value = response.image;

            setProductImagePreview(response.image);

            setProductImageStatus(
                "تم رفع الصورة بنجاح. أصبحت جاهزة للحفظ."
            );

            message("تم رفع صورة المنتج بنجاح.");

            return response;

        } catch (error) {
            if (version === productImageSelectionVersion) {
                setProductImageStatus(error.message, true);
            }

            throw error;

        } finally {
            URL.revokeObjectURL(localPreview);
        }
    })();

    productImageUploadPromise = uploadTask;

    try {
        await uploadTask;
    } catch {
        // تتم معالجة الخطأ في رسالة حالة الصورة
    }
}

$("productImageFile").addEventListener(
    "change",
    handleProductImageSelection
);

/* =========================================================
   PRODUCTS
   ========================================================= */

function renderProducts() {
    const query = $("productSearch").value.trim().toLowerCase();
    const categoryFilter = $("productCategoryFilter").value;

    const filtered = products.filter(product =>
        (!categoryFilter || product.category_id === categoryFilter) &&
        (
            !query ||
            `${product.name} ${product.english_name} ${product.id}`
                .toLowerCase()
                .includes(query)
        )
    );

    $("productsCount").textContent = products.length;

    $("activeProductsCount").textContent =
        products.filter(product => Number(product.is_active)).length;

    $("categoriesCount").textContent = categories.length;

    const options =
        '<option value="">كل الأقسام</option>' +
        categories.map(category =>
            `<option value="${esc(category.id)}">${esc(category.name)}</option>`
        ).join("");

    const filter = $("productCategoryFilter");
    const selected = filter.value;

    filter.innerHTML = options;
    filter.value = selected;

    $("productCategory").innerHTML = categories.map(category =>
        `<option value="${esc(category.id)}">${esc(category.name)}</option>`
    ).join("");

    $("productsTable").innerHTML = filtered.length
        ? filtered.map(product => `
            <tr>
                <td>
                    <div class="product-cell">
                        ${
                            product.image
                                ? `<img src="${esc(productImageUrl(product.image))}" alt="">`
                                : "<span>🍔</span>"
                        }
                        <div>
                            <strong>${esc(product.name)}</strong>
                            <small>${esc(product.id)}</small>
                        </div>
                    </div>
                </td>

                <td>
                    ${esc(
                        categories.find(category =>
                            category.id === product.category_id
                        )?.name || product.category_id
                    )}
                </td>

                <td>${Number(product.price).toLocaleString("ar")}</td>

                <td>
                    <span class="status ${Number(product.is_active) ? "" : "off"}">
                        ${Number(product.is_active) ? "ظاهر" : "مخفي"}
                    </span>
                </td>

                <td>
                    <div class="table-actions">
                        <button data-edit-product="${esc(product.id)}">
                            تعديل
                        </button>

                        <button
                            class="delete"
                            data-delete-product="${esc(product.id)}"
                        >
                            حذف
                        </button>
                    </div>
                </td>
            </tr>
        `).join("")
        : '<tr><td colspan="5">لا توجد منتجات مطابقة.</td></tr>';
}

function resetProductForm() {
    // إبطال أي عملية رفع سابقة
    productImageSelectionVersion++;
    productImageUploadPromise = null;

    $("productForm").reset();

    $("productOriginalId").value = "";
    $("productId").disabled = false;
    $("productActive").checked = true;

    $("productImage").value = "";
    $("productImageFile").value = "";

    setProductImagePreview("");
    setProductImageStatus("");

    $("productFormTitle").textContent = "إضافة منتج";
    $("productForm").classList.add("hidden");

    $("saveProductButton").disabled = false;
}

function editProduct(id) {
    const product = products.find(item => item.id === id);

    if (!product) return;

    // إبطال أي رفع سابق
    productImageSelectionVersion++;
    productImageUploadPromise = null;

    showView("products");

    $("productForm").classList.remove("hidden");
    $("productFormTitle").textContent = "تعديل المنتج";

    $("productOriginalId").value = product.id;
    $("productId").value = product.id;
    $("productId").disabled = true;

    $("productName").value = product.name;
    $("productEnglishName").value = product.english_name || "";
    $("productCategory").value = product.category_id;
    $("productPrice").value = product.price;

    $("productImage").value = product.image || "";
    $("productImageFile").value = "";

    setProductImagePreview(product.image || "");

    setProductImageStatus(
        product.image
            ? "الصورة الحالية محفوظة. اختر صورة جديدة إذا أردت تغييرها."
            : "لم يتم تعيين صورة لهذا المنتج."
    );

    $("productDescription").value = product.description || "";
    $("productBadge").value = product.badge || "";
    $("productSort").value = product.sort_order || 0;

    $("productFeatured").checked = !!Number(product.is_featured);
    $("productNew").checked = !!Number(product.is_new);
    $("productActive").checked = !!Number(product.is_active);

    $("productForm").scrollIntoView({
        behavior: "smooth"
    });
}

$("newProductButton").addEventListener("click", () => {
    resetProductForm();

    $("productForm").classList.remove("hidden");
    $("productName").focus();
});

$("cancelProductEdit").addEventListener(
    "click",
    resetProductForm
);

$("productSearch").addEventListener(
    "input",
    renderProducts
);

$("productCategoryFilter").addEventListener(
    "change",
    renderProducts
);

$("productsTable").addEventListener("click", async event => {
    const edit = event.target.closest("[data-edit-product]");
    const remove = event.target.closest("[data-delete-product]");

    if (edit) {
        editProduct(edit.dataset.editProduct);
    }

    if (remove && confirm("هل تريد حذف هذا المنتج نهائياً؟")) {
        try {
            await api(
                `/api/admin/products/${encodeURIComponent(remove.dataset.deleteProduct)}`,
                { method: "DELETE" }
            );

            message("تم حذف المنتج");

            await loadAll();

        } catch (error) {
            message(error.message, true);
        }
    }
});

$("productForm").addEventListener("submit", async event => {
    event.preventDefault();

    const original = $("productOriginalId").value;
    const saveButton = $("saveProductButton");

    try {
        saveButton.disabled = true;

        // انتظار اكتمال رفع الصورة قبل حفظ بيانات المنتج
        if (productImageUploadPromise) {
            await productImageUploadPromise;
        }

        const payload = {
            id: $("productId").value.trim(),
            name: $("productName").value.trim(),
            english_name: $("productEnglishName").value.trim(),
            category_id: $("productCategory").value,
            price: Number($("productPrice").value),
            image: $("productImage").value.trim(),
            description: $("productDescription").value.trim(),
            badge: $("productBadge").value.trim(),
            sort_order: Number($("productSort").value || 0),
            is_featured: $("productFeatured").checked,
            is_new: $("productNew").checked,
            is_active: $("productActive").checked,
            alt: $("productName").value.trim()
        };

        await api(
            original
                ? `/api/admin/products/${encodeURIComponent(original)}`
                : "/api/admin/products",
            {
                method: original ? "PUT" : "POST",
                body: JSON.stringify(payload)
            }
        );

        message("تم حفظ المنتج");

        resetProductForm();

        await loadAll();

    } catch (error) {
        message(error.message, true);

    } finally {
        saveButton.disabled = false;
    }
});

/* =========================================================
   CATEGORIES
   ========================================================= */

function renderCategories() {
    $("categoriesTable").innerHTML = categories.map(category => `
        <tr>
            <td>
                ${esc(category.name)}
                <br>
                <small>${esc(category.english_name || "")}</small>
            </td>

            <td>${esc(category.id)}</td>

            <td>${category.sort_order}</td>

            <td>
                <span class="status ${Number(category.is_active) ? "" : "off"}">
                    ${Number(category.is_active) ? "ظاهر" : "مخفي"}
                </span>
            </td>

            <td>
                <div class="table-actions">
                    <button data-edit-category="${esc(category.id)}">
                        تعديل
                    </button>

                    <button
                        class="delete"
                        data-delete-category="${esc(category.id)}"
                    >
                        حذف
                    </button>
                </div>
            </td>
        </tr>
    `).join("") || '<tr><td colspan="5">لا توجد أقسام.</td></tr>';

    renderProducts();
}

function resetCategoryForm() {
    $("categoryForm").reset();

    $("categoryOriginalId").value = "";
    $("categoryId").disabled = false;
    $("categoryActive").checked = true;

    $("categoryFormTitle").textContent = "إضافة قسم";
    $("cancelCategoryEdit").classList.add("hidden");
}

$("cancelCategoryEdit").addEventListener(
    "click",
    resetCategoryForm
);

$("categoriesTable").addEventListener("click", async event => {
    const edit = event.target.closest("[data-edit-category]");
    const remove = event.target.closest("[data-delete-category]");

    if (edit) {
        const category = categories.find(item =>
            item.id === edit.dataset.editCategory
        );

        if (!category) return;

        $("categoryOriginalId").value = category.id;
        $("categoryId").value = category.id;
        $("categoryId").disabled = true;

        $("categoryName").value = category.name;
        $("categoryEnglishName").value = category.english_name || "";
        $("categorySort").value = category.sort_order;
        $("categoryActive").checked = !!Number(category.is_active);

        $("categoryFormTitle").textContent = "تعديل القسم";
        $("cancelCategoryEdit").classList.remove("hidden");

        showView("categories");
    }

    if (
        remove &&
        confirm("حذف القسم؟ يجب أن يكون خالياً من المنتجات.")
    ) {
        try {
            await api(
                `/api/admin/categories/${encodeURIComponent(remove.dataset.deleteCategory)}`,
                { method: "DELETE" }
            );

            message("تم حذف القسم");

            await loadAll();

        } catch (error) {
            message(error.message, true);
        }
    }
});

$("categoryForm").addEventListener("submit", async event => {
    event.preventDefault();

    const original = $("categoryOriginalId").value;

    const payload = {
        id: $("categoryId").value.trim(),
        name: $("categoryName").value.trim(),
        english_name: $("categoryEnglishName").value.trim(),
        sort_order: Number($("categorySort").value || 0),
        is_active: $("categoryActive").checked
    };

    try {
        await api(
            original
                ? `/api/admin/categories/${encodeURIComponent(original)}`
                : "/api/admin/categories",
            {
                method: original ? "PUT" : "POST",
                body: JSON.stringify(payload)
            }
        );

        message("تم حفظ القسم");

        resetCategoryForm();

        await loadAll();

    } catch (error) {
        message(error.message, true);
    }
});

/* =========================================================
   SETTINGS
   ========================================================= */

const settingsMap = {
    name: "settingName",
    englishName: "settingEnglishName",
    tagline: "settingTagline",
    pageTitle: "settingPageTitle",
    primaryColor: "settingPrimaryColor",
    currency: "settingCurrency",
    logo: "settingLogo",
    heroImage: "settingHeroImage",
    whatsapp: "settingWhatsapp",
    alibabaWhatsapp: "settingAlibabaWhatsapp",
    footerDeliveryWhatsapp: "settingFooterDeliveryWhatsapp",
    footerAdminWhatsapp: "settingFooterAdminWhatsapp",
    latitude: "settingLatitude",
    longitude: "settingLongitude",
    pricePerKm: "settingPricePerKm",
    googleAnalyticsId: "settingGoogleAnalyticsId",
    description: "settingDescription"
};

function fillSettings() {
    if (settings.primaryColor) {
        document.documentElement.style.setProperty(
            "--primary",
            settings.primaryColor
        );
    }

    for (const [key, id] of Object.entries(settingsMap)) {
        $(id).value = settings[key] ?? "";
    }
}

$("settingsForm").addEventListener("submit", async event => {
    event.preventDefault();

    const payload = {};

    for (const [key, id] of Object.entries(settingsMap)) {
        payload[key] = [
            "latitude",
            "longitude",
            "pricePerKm"
        ].includes(key)
            ? Number($(id).value || 0)
            : $(id).value.trim();
    }

    try {
        const response = await api("/api/admin/settings", {
            method: "PUT",
            body: JSON.stringify(payload)
        });

        settings = response.settings;

        fillSettings();

        message(
            "تم حفظ الإعدادات. ستظهر التغييرات في المنيو بعد تحديث الصفحة."
        );

    } catch (error) {
        message(error.message, true);
    }
});

/* =========================================================
   LOGOUT
   ========================================================= */

$("logoutButton").addEventListener("click", async () => {
    const button = $("logoutButton");

    button.disabled = true;

    try {
        await api("/api/auth/logout", {
            method: "POST"
        });

        location.replace("login.html");

    } catch (error) {
        message(error.message, true);
        button.disabled = false;
    }
});

/* =========================================================
   INITIALIZATION
   ========================================================= */

loadAll();