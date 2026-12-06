/* =========================================================
   RESTAURANT CONFIGURATION — WHITE LABEL
   غيّر بيانات المطعم من هذا الملف عند إنشاء نسخة جديدة.
   لا تضع كلمات مرور أو مفاتيح سرية هنا.
   ========================================================= */
window.RESTAURANT_CONFIG = {
    restaurant: {
        name: "مولانا برغر",
        englishName: "MAWLANA BURGER",
        tagline: "طعم يستحق التجربة",
        pageTitle: "مولانا برغر | MAWLANA BURGER",
        description: "منيو مولانا برغر الإلكتروني - البرغر والوجبات والمشروبات.",
        primaryColor: "#7C0434",
        currency: "ل.س",
        logo: "images/logo.jpg",
        heroImage: "images/hero-burger.png",
        whatsapp: "963982147864",
        alibabaWhatsapp: "963982147864",
        footerDeliveryWhatsapp: "963980517535",
        footerAdminWhatsapp: "971545685441",
        googleAnalyticsId: "G-SKNPFX1ZD3"
    },
    delivery: {
        latitude: 32.633352420849704,
        longitude: 36.10342464451504,
        pricePerKm: 30
    },
    api: {
        // اتركه فارغاً عند الاختبار المحلي. عند النشر على Worker نفسه يبقى المسار نسبيّاً.
        baseUrl: ""
    },
    menu: {
        offers: [
        {
            "id": "family-offer",
            "name": "وجبة العيلة الكبرى",
            "englishName": "FAMILY MEGA OFFER",
            "price": 2500,
            "image": "images/offers/family_offer.jpg",
            "description": "توليفة مميزة تشمل الوجبات الرئيسية مع المشروبات والبطاطا بأسعار تنافسية",
            "isNew": true,
            "isFeatured": true,
            "badge": "خصم خاص",
            "alt": "وجبة العيلة الكبرى"
        },
        {
            "id": "alibaba-combo",
            "name": "عرض علي بابا المزدوج",
            "englishName": "ALIBABA COMBO",
            "price": 1200,
            "image": "images/offers/combo.jpg",
            "description": "سندويشين مع بطاطا ومشروب غازي بسعر مميز لفترة محدودة",
            "isNew": false,
            "isFeatured": true,
            "badge": "عرض حصري",
            "alt": "عرض علي بابا المزدوج"
        }
    ],
        burgers: [
        {
            id: "mawlana-burger",
            name: "مولانا برغر",
            englishName: "MAWLANA BURGER",
            price: 600,
            image: "images/burgers/mawlana_burger.png",
            description: "قطعتين من اللحم مع الخس والجبن والصوص الخاص",
            isNew: false,
            isFeatured: true,
            badge: "الأكثر طلباً",
            alt: "مولانا برغر"
        },
        {
            id: "m4-burger",
            name: "M4 برغر",
            englishName: "M4 BURGER",
            price: 550,
            image: "images/burgers/M4.png",
            description: "قطعة من اللحم مع البصل المكرمل والجبن والصوص الحار الخاص",
            isNew: false,
            isFeatured: true,
            badge: "",
            alt: "M4 برغر"
        },
        {
            id: "chicken-in-burger",
            name: "تشيكن إن برغر",
            englishName: "CHICKEN IN BURGER",
            price: 550,
            image: "images/burgers/chikenIN.png",
            description: "قطعتين من الدجاج مع الطماطم والجبن والصوص الحار الخاص",
            isNew: false,
            isFeatured: true,
            badge: "",
            alt: "تشيكن إن برغر"
        },
        {
            id: "classic-burger",
            name: "كلاسيك برغر",
            englishName: "CLASSIC BURGER",
            price: 500,
            image: "images/burgers/classic.png",
            description: "قطعة لحم بقري مشوية مع جبنة وخس وطماطم وبصل وصوص البرغر الخاص",
            isNew: false,
            isFeatured: false,
            badge: "",
            alt: "كلاسيك برغر"
        },
        {
            id: "sanofghan-burger",
            name: "صن أوف غن برغر",
            englishName: "SANOFGHAN BURGER",
            price: 600,
            image: "images/burgers/sanofghan.png",
            description: "قطعتين من الدجاج مع شريحتين من الجبن والصوص الخاص وهالبينو وذرة مغطاة",
            isNew: false,
            isFeatured: true,
            badge: "",
            alt: "صن أوف غن برغر"
        },
        {
            id: "crispy-fay",
            name: "كريسبي فاي",
            englishName: "CRISPY FAY",
            price: 480,
            image: "images/burgers/crispyFay_burger.png",
            description: "قطعة دجاج مقلية مع خس وطماطم وجبنة وصوص البرغر الخاص",
            isNew: false,
            isFeatured: false,
            badge: "",
            alt: "كريسبي فاي"
        }
    ],
        meals: [
        {
            id: "mawlana-meal",
            name: "وجبة مولانا",
            englishName: "MAWLANA MEAL",
            price: 750,
            image: "images/meals/meal1.png",
            description: "وجبة الدجاج الدبل أو اللحم مع البطاطا وعلبة صوص",
            isFeatured: true,
            badge: "الأكثر طلباً",
            alt: "وجبة مولانا"
        },
        {
            id: "mawlana-classic-meal",
            name: "وجبة مولانا كلاسيك",
            englishName: "MAWLANA CLASSIC MEAL",
            price: 650,
            image: "images/meals/meal1.png",
            description: "وجبة كلاسيك بالدجاج أو اللحم مع البطاطا والصوص",
            isFeatured: true,
            badge: "",
            alt: "وجبة مولانا كلاسيك"
        },
        {
            id: "dynamite-shrimp",
            name: "داينمت شريمب",
            englishName: "DYNAMITE SHRIMP",
            price: 600,
            image: "images/burgers/daynamet shrimp.png",
            description: "قطع روبيان بصوص الداينمت المميز",
            isFeatured: true,
            badge: "",
            alt: "داينمت شريمب"
        },
        {
            id: "dynamite-fries",
            name: "دانيمت فرايز",
            englishName: "DYNAMITE FRIES",
            price: 350,
            image: "images/burgers/dainametFraiz.png",
            description: "بطاطا مع صوص الداينمت المميز",
            isFeatured: true,
            badge: "",
            alt: "دانيمت فرايز"
        },
        {
            id: "mawlana-fries",
            name: "مولانا فرايز",
            englishName: "MAWLANA FRIES",
            price: 270,
            image: "images/burgers/fraiz.png",
            description: "بطاطا مقلية مع إضافات وصوص مولانا الخاص",
            isFeatured: false,
            badge: "",
            alt: "مولانا فرايز"
        },
        {
            id: "salted-fries",
            name: "بطاطا مملحة",
            englishName: "SALTED FRIES",
            price: 160,
            image: "images/burgers/fraizm.png",
            description: "بطاطا مقلية ومملحة",
            isFeatured: false,
            badge: "",
            alt: "بطاطا مملحة"
        },
        {
            id: "potato-sandwich",
            name: "سندويش بطاطا",
            englishName: "POTATO SANDWICH",
            price: 250,
            image: "images/burgers/botatoSandwish.png",
            description: "بطاطا مقلية داخل الخبز مع الصوص",
            isFeatured: false,
            badge: "",
            alt: "سندويش بطاطا"
        }
    ],
        specialDrinks: [
        {
            id: "strawberry-mojito",
            name: "موهيتو بطعم الفريز",
            englishName: "STRAWBERRY MOJITO",
            price: 300,
            image: "images/drinks/mohito.jpg",
            description: "موهيتو منعش بطعم الفريز",
            alt: "موهيتو الفريز"
        },
        {
            id: "passion-juice",
            name: "عصير باشون",
            englishName: "PASSION JUICE",
            price: 300,
            image: "images/drinks/bation.jpg",
            description: "عصير بنكهة فاكهة الباشون الطازجة",
            alt: "عصير باشون"
        },
        {
            id: "ocean-juice",
            name: "عصير المحيط",
            englishName: "OCEAN JUICE",
            price: 300,
            image: "images/drinks/blueSerron.jpg",
            description: "العصير الأزرق المنعش بنكهة المحيط",
            alt: "عصير المحيط"
        }
    ],
        drinks: [
        {
            id: "cola-liter",
            name: "كولا ليتر",
            price: 110
        },
        {
            id: "sprite",
            name: "سبرايت",
            price: 90
        },
        {
            id: "water",
            name: "ماء",
            price: 50
        },
        {
            id: "cola-can",
            name: "بيبسي / كولا تنك",
            price: 90
        }
    ]
    }
};
