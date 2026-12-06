-- Mawlana Burger / White-label restaurant menu system
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  english_name TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL,
  name TEXT NOT NULL,
  english_name TEXT DEFAULT '',
  price REAL NOT NULL DEFAULT 0 CHECK (price >= 0),
  image TEXT DEFAULT '',
  description TEXT DEFAULT '',
  is_new INTEGER NOT NULL DEFAULT 0 CHECK (is_new IN (0,1)),
  is_featured INTEGER NOT NULL DEFAULT 0 CHECK (is_featured IN (0,1)),
  badge TEXT DEFAULT '',
  alt TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_products_category_sort ON products(category_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_products_active ON products(is_active);

INSERT OR IGNORE INTO settings(key,value) VALUES ('name','"مولانا برغر"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('englishName','"MAWLANA BURGER"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('tagline','"طعم يستحق التجربة"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('pageTitle','"مولانا برغر | MAWLANA BURGER"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('description','"منيو مولانا برغر الإلكتروني - البرغر والوجبات والمشروبات."');
INSERT OR IGNORE INTO settings(key,value) VALUES ('primaryColor','"#7C0434"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('currency','"ل.س"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('logo','"images/logo.jpg"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('heroImage','"images/hero-burger.png"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('whatsapp','"963982147864"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('alibabaWhatsapp','"963982147864"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('footerDeliveryWhatsapp','"963980517535"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('footerAdminWhatsapp','"971545685441"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('googleAnalyticsId','"G-SKNPFX1ZD3"');
INSERT OR IGNORE INTO settings(key,value) VALUES ('latitude','32.633352420849704');
INSERT OR IGNORE INTO settings(key,value) VALUES ('longitude','36.10342464451504');
INSERT OR IGNORE INTO settings(key,value) VALUES ('pricePerKm','30');

-- Categories
INSERT OR IGNORE INTO categories(id,name,english_name,sort_order,is_active) VALUES ('offers','العروض','Offers',1,1);
INSERT OR IGNORE INTO categories(id,name,english_name,sort_order,is_active) VALUES ('burgers','البرغر','Burgers',2,1);
INSERT OR IGNORE INTO categories(id,name,english_name,sort_order,is_active) VALUES ('meals','الوجبات والإضافات','Meals & Sides',3,1);
INSERT OR IGNORE INTO categories(id,name,english_name,sort_order,is_active) VALUES ('special_drinks','المشروبات المميزة','Special Drinks',4,1);
INSERT OR IGNORE INTO categories(id,name,english_name,sort_order,is_active) VALUES ('drinks','المشروبات','Drinks',5,1);

-- Products from the existing Mawlana Burger menu
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('family-offer', 'offers', 'وجبة العيلة الكبرى', 'FAMILY MEGA OFFER', 2500, 'images/offers/family_offer.jpg', 'توليفة مميزة تشمل الوجبات الرئيسية مع المشروبات والبطاطا بأسعار تنافسية', 1, 1, 'خصم خاص', 'وجبة العيلة الكبرى', 1, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('alibaba-combo', 'offers', 'عرض علي بابا المزدوج', 'ALIBABA COMBO', 1200, 'images/offers/combo.jpg', 'سندويشين مع بطاطا ومشروب غازي بسعر مميز لفترة محدودة', 0, 1, 'عرض حصري', 'عرض علي بابا المزدوج', 2, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('mawlana-burger', 'burgers', 'مولانا برغر', 'MAWLANA BURGER', 600, 'images/burgers/mawlana_burger.png', 'قطعتين من اللحم مع الخس والجبن والصوص الخاص', 0, 1, 'الأكثر طلباً', 'مولانا برغر', 1, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('m4-burger', 'burgers', 'M4 برغر', 'M4 BURGER', 550, 'images/burgers/M4.png', 'قطعة من اللحم مع البصل المكرمل والجبن والصوص الحار الخاص', 0, 1, '', 'M4 برغر', 2, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('chicken-in-burger', 'burgers', 'تشيكن إن برغر', 'CHICKEN IN BURGER', 550, 'images/burgers/chikenIN.png', 'قطعتين من الدجاج مع الطماطم والجبن والصوص الحار الخاص', 0, 1, '', 'تشيكن إن برغر', 3, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('classic-burger', 'burgers', 'كلاسيك برغر', 'CLASSIC BURGER', 500, 'images/burgers/classic.png', 'قطعة لحم بقري مشوية مع جبنة وخس وطماطم وبصل وصوص البرغر الخاص', 0, 0, '', 'كلاسيك برغر', 4, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('sanofghan-burger', 'burgers', 'صن أوف غن برغر', 'SANOFGHAN BURGER', 600, 'images/burgers/sanofghan.png', 'قطعتين من الدجاج مع شريحتين من الجبن والصوص الخاص وهالبينو وذرة مغطاة', 0, 1, '', 'صن أوف غن برغر', 5, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('crispy-fay', 'burgers', 'كريسبي فاي', 'CRISPY FAY', 480, 'images/burgers/crispyFay_burger.png', 'قطعة دجاج مقلية مع خس وطماطم وجبنة وصوص البرغر الخاص', 0, 0, '', 'كريسبي فاي', 6, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('mawlana-meal', 'meals', 'وجبة مولانا', 'MAWLANA MEAL', 750, 'images/meals/meal1.png', 'وجبة الدجاج الدبل أو اللحم مع البطاطا وعلبة صوص', 0, 1, 'الأكثر طلباً', 'وجبة مولانا', 1, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('mawlana-classic-meal', 'meals', 'وجبة مولانا كلاسيك', 'MAWLANA CLASSIC MEAL', 650, 'images/meals/meal1.png', 'وجبة كلاسيك بالدجاج أو اللحم مع البطاطا والصوص', 0, 1, '', 'وجبة مولانا كلاسيك', 2, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('dynamite-shrimp', 'meals', 'داينمت شريمب', 'DYNAMITE SHRIMP', 600, 'images/burgers/daynamet shrimp.png', 'قطع روبيان بصوص الداينمت المميز', 0, 1, '', 'داينمت شريمب', 3, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('dynamite-fries', 'meals', 'دانيمت فرايز', 'DYNAMITE FRIES', 350, 'images/burgers/dainametFraiz.png', 'بطاطا مع صوص الداينمت المميز', 0, 1, '', 'دانيمت فرايز', 4, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('mawlana-fries', 'meals', 'مولانا فرايز', 'MAWLANA FRIES', 270, 'images/burgers/fraiz.png', 'بطاطا مقلية مع إضافات وصوص مولانا الخاص', 0, 0, '', 'مولانا فرايز', 5, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('salted-fries', 'meals', 'بطاطا مملحة', 'SALTED FRIES', 160, 'images/burgers/fraizm.png', 'بطاطا مقلية ومملحة', 0, 0, '', 'بطاطا مملحة', 6, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('potato-sandwich', 'meals', 'سندويش بطاطا', 'POTATO SANDWICH', 250, 'images/burgers/botatoSandwish.png', 'بطاطا مقلية داخل الخبز مع الصوص', 0, 0, '', 'سندويش بطاطا', 7, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('strawberry-mojito', 'special_drinks', 'موهيتو بطعم الفريز', 'STRAWBERRY MOJITO', 300, 'images/drinks/mohito.jpg', 'موهيتو منعش بطعم الفريز', 0, 0, '', 'موهيتو الفريز', 1, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('passion-juice', 'special_drinks', 'عصير باشون', 'PASSION JUICE', 300, 'images/drinks/bation.jpg', 'عصير بنكهة فاكهة الباشون الطازجة', 0, 0, '', 'عصير باشون', 2, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('ocean-juice', 'special_drinks', 'عصير المحيط', 'OCEAN JUICE', 300, 'images/drinks/blueSerron.jpg', 'العصير الأزرق المنعش بنكهة المحيط', 0, 0, '', 'عصير المحيط', 3, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('cola-liter', 'drinks', 'كولا ليتر', '', 110, '', '', 0, 0, '', 'كولا ليتر', 1, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('sprite', 'drinks', 'سبرايت', '', 90, '', '', 0, 0, '', 'سبرايت', 2, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('water', 'drinks', 'ماء', '', 50, '', '', 0, 0, '', 'ماء', 3, 1);
INSERT OR IGNORE INTO products(id,category_id,name,english_name,price,image,description,is_new,is_featured,badge,alt,sort_order,is_active) VALUES ('cola-can', 'drinks', 'بيبسي / كولا تنك', '', 90, '', '', 0, 0, '', 'بيبسي / كولا تنك', 4, 1);
