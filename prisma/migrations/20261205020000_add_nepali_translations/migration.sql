ALTER TABLE products
    ADD COLUMN translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE gallery_items
    ADD COLUMN translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE hero_sections
    ADD COLUMN translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE content_blocks
    ADD COLUMN translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE board_members
    ADD COLUMN translations JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE users
    ADD COLUMN title_ne TEXT;

ALTER TABLE users
    ADD COLUMN full_name_ne TEXT;

UPDATE products
SET translations = '{"ne":{"name":"बेल साइलेज","description":"आधुनिक प्रविधिबाट तयार गरिएको उच्च गुणस्तरको बेल साइलेज, जसले पोषण र पशु स्वास्थ्यमा सहयोग गर्छ।","short_description":"पशुधनको स्वास्थ्य र फार्मको उत्पादनशीलताका लागि उच्च गुणस्तरको बेल साइलेज।","category":"पशु आहार","features":["उत्कृष्ट किण्वन प्रक्रिया","उच्च पोषण मूल्य","सबै प्रकारका पशुधनका लागि उपयुक्त"]}}'::jsonb
WHERE slug = 'bale-silage' AND translations = '{}'::jsonb;

UPDATE products
SET translations = '{"ne":{"name":"मास पशु आहार","description":"पशुको विभिन्न वृद्धि चरणका पोषण आवश्यकताहरू पूरा गर्न तयार गरिएको सन्तुलित मास आहार।","short_description":"हरेक वृद्धि चरणका पशुका लागि सन्तुलित मास आहार।","category":"पशु आहार","features":["सन्तुलित पोषण","मिसाउन सजिलो","स्वस्थ वृद्धि र उत्पादनमा सहयोग"]}}'::jsonb
WHERE slug = 'mash-cattle-feed' AND translations = '{}'::jsonb;

UPDATE hero_sections
SET translations = '{"ne":{"heading":"प्रोग्रेसिभ क्याटल फोडर इन्डस्ट्रिजमा स्वागत छ","subheading":"नेपालको पहिलो पशु आहार उत्पादक","description":"हामी तपाईंको पशुधनका लागि उच्च गुणस्तरको बेल साइलेज र पशु आहार समाधान प्रदान गर्छौँ।","primary_cta_text":"अहिले सम्पर्क गर्नुहोस्","secondary_cta_text":"थप हेर्नुहोस्"}}'::jsonb
WHERE translations = '{}'::jsonb;

UPDATE gallery_items
SET translations = CASE title
    WHEN 'Cattle Feeding' THEN '{"ne":{"title":"पशु आहार","description":"हाम्रो उत्कृष्ट पशु आहारको सेवन गर्दै स्वस्थ र खुसी पशुहरू।","category":"फार्म"}}'::jsonb
    WHEN 'Bale Silage Storage' THEN '{"ne":{"title":"बेल साइलेज भण्डारण","description":"राम्रोसँग बेरिएको र भण्डारण गरिएको बेल साइलेज।","category":"उत्पादन"}}'::jsonb
    WHEN 'Mash Feed Processing' THEN '{"ne":{"title":"मास आहार उत्पादन","description":"हाम्रो मास पशु आहार उत्पादन केन्द्र।","category":"उत्पादन"}}'::jsonb
    ELSE translations
END
WHERE translations = '{}'::jsonb;

UPDATE content_blocks SET translations =
    '{"ne":{"title":"PCFL को परिचय","content":"PCFL उच्च गुणस्तरको बेल साइलेज उत्पादन गर्ने विश्वसनीय कम्पनी हो। हामी पशु पोषण सुधार र दिगो कृषि अभ्यासलाई सहयोग गर्छौँ।"}}'::jsonb
WHERE key = 'about_company' AND translations = '{}'::jsonb;

UPDATE content_blocks SET translations =
    '{"ne":{"title":"हाम्रो लक्ष्य","content":"उच्च गुणस्तरको, वैज्ञानिक रूपमा तयार गरिएको र दिगो साइलेज तथा पशु आहार उत्पादन गरी पशुको स्वास्थ्य, उत्पादनशीलता र फार्मको आम्दानी बढाउनु हाम्रो लक्ष्य हो।"}}'::jsonb
WHERE key = 'mission' AND translations = '{}'::jsonb;

UPDATE content_blocks SET translations =
    '{"ne":{"title":"हाम्रो दृष्टिकोण","content":"पोषण, नवीनता, गुणस्तर र दिगोपनमार्फत नेपालबाट विश्वसनीय पशुधन पोषण कम्पनीका रूपमा स्थापित हुनु हाम्रो दृष्टिकोण हो।"}}'::jsonb
WHERE key = 'vision' AND translations = '{}'::jsonb;

UPDATE content_blocks SET translations =
    '{"ne":{"title":"हाम्रा अध्यक्षको सन्देश","content":"किसानलाई दिगो र उच्च गुणस्तरका पशु आहार समाधानमार्फत सशक्त बनाउनु हाम्रो उद्देश्य हो।"}}'::jsonb
WHERE key = 'chairman_message' AND translations = '{}'::jsonb;

UPDATE content_blocks SET translations =
    '{"ne":{"title":"सम्पर्क विवरण","content":"प्रोग्रेसिभ क्याटल फोडर इन्डस्ट्रिजसँग सम्पर्क गर्नुहोस्।","metadata":{"address":"चापाली, बुढानीलकण्ठ-०३, काठमाडौं","address_cor":"चापाली, बुढानीलकण्ठ-०३, काठमाडौं","address_pro":"सर्लाही, मधेश, नेपाल","tagline":"स्वस्थ गाई, खुसी किसान"}}}'::jsonb
WHERE key = 'contact_info' AND translations = '{}'::jsonb;

UPDATE board_members SET translations = jsonb_build_object('ne', jsonb_build_object(
    'title', CASE title WHEN 'Director' THEN 'निर्देशक' WHEN 'Executive Chairman' THEN 'कार्यकारी अध्यक्ष' ELSE title END
)) WHERE translations = '{}'::jsonb;

UPDATE users SET title_ne = CASE title
    WHEN 'Production Manager' THEN 'उत्पादन प्रबन्धक'
    WHEN 'Company Secretary' THEN 'कम्पनी सचिव'
    WHEN 'Office Manager' THEN 'कार्यालय प्रबन्धक'
    WHEN 'Plant Assistant' THEN 'कारखाना सहायक'
    WHEN 'International Business Executive' THEN 'अन्तर्राष्ट्रिय व्यवसाय कार्यकारी'
    WHEN 'IT Head' THEN 'सूचना प्रविधि प्रमुख'
    WHEN 'Accountant' THEN 'लेखापाल'
    WHEN 'Veterinary Technician' THEN 'पशु स्वास्थ्य प्राविधिक'
    ELSE title
END
WHERE title_ne IS NULL AND title IS NOT NULL;
