-- =============================================================
-- Sample catalogue data. Images are served by the frontend from
-- /public/cars (see frontend/public/cars/CREDITS.txt).
-- =============================================================

INSERT INTO categories (name, slug, description) VALUES
    ('Economy', 'economy', 'Compact, fuel-efficient cars ideal for city driving and tight budgets.'),
    ('Sedan',   'sedan',   'Comfortable saloons for business trips and long-distance travel.'),
    ('SUV',     'suv',     'Spacious sport utility vehicles with a commanding driving position.'),
    ('Luxury',  'luxury',  'Premium vehicles with top-tier comfort, technology and performance.'),
    ('Van',     'van',     'People carriers for families and groups of up to 7 passengers.');

INSERT INTO brands (name, slug, country) VALUES
    ('BMW',           'bmw',           'Germany'),
    ('Mercedes-Benz', 'mercedes-benz', 'Germany'),
    ('Audi',          'audi',          'Germany'),
    ('Land Rover',    'land-rover',    'United Kingdom'),
    ('Volkswagen',    'volkswagen',    'Germany'),
    ('Peugeot',       'peugeot',       'France'),
    ('Tesla',         'tesla',         'United States'),
    ('Toyota',        'toyota',        'Japan'),
    ('Renault',       'renault',       'France'),
    ('Kia',           'kia',           'South Korea');

-- Helper: insert cars using brand/category slugs for readability.
INSERT INTO cars (brand_id, category_id, model, trim_level, manufacture_year, price_per_day, seats, doors,
                  transmission, fuel_type, engine, horsepower, luggage_capacity, color, air_conditioning,
                  availability, rating, review_count, featured, description, main_image_url,
                  deposit_amount, min_driver_age, mileage_limit_km)
SELECT b.id, c.id, v.model, v.trim_level, v.manufacture_year, v.price_per_day, v.seats, v.doors,
       v.transmission, v.fuel_type, v.engine, v.horsepower, v.luggage_capacity, v.color, TRUE,
       v.availability, v.rating, v.review_count, v.featured, v.description, v.main_image_url,
       v.deposit_amount, v.min_driver_age, v.mileage_limit_km
FROM (VALUES
    ('bmw', 'sedan', '320i', 'M Sport', 2023, 75.00, 5, 4, 'AUTOMATIC', 'PETROL', '2.0L Turbo', 184, 480, 'Black Sapphire',
     'AVAILABLE', 4.8, 120, TRUE,
     'The BMW 320i M Sport is the benchmark of the executive sports sedan. Its 2.0-litre TwinPower Turbo engine and rear-wheel-drive chassis deliver a sharp, engaging drive, while the curved display, ambient lighting and supportive M sport seats keep every journey refined. Perfect for business travel and weekend escapes alike.',
     '/cars/bmw-320i-1.jpg', 500.00, 23, 300),

    ('mercedes-benz', 'luxury', 'C-Class', 'C 200 AMG Line', 2023, 90.00, 5, 4, 'AUTOMATIC', 'PETROL', '1.5L Turbo + EQ Boost', 204, 455, 'Polar White',
     'AVAILABLE', 4.7, 98, TRUE,
     'The Mercedes-Benz C-Class brings S-Class inspired luxury to a compact executive sedan. The mild-hybrid EQ Boost system adds smooth, efficient power, and the 11.9-inch MBUX touchscreen, premium upholstery and whisper-quiet cabin make it a first-class way to travel.',
     '/cars/mercedes-c-class-1.jpg', 700.00, 25, 300),

    ('audi', 'suv', 'Q5', '40 TDI quattro S line', 2022, 110.00, 5, 5, 'AUTOMATIC', 'DIESEL', '2.0L TDI', 204, 520, 'Mythos Black',
     'AVAILABLE', 4.9, 75, TRUE,
     'The Audi Q5 combines premium SUV practicality with quattro all-wheel-drive confidence. Its efficient 2.0 TDI engine offers strong torque for motorway cruising, while the Virtual Cockpit, three-zone climate control and generous 520-litre boot make it ideal for families and long trips.',
     '/cars/audi-q5-1.jpg', 800.00, 25, NULL),

    ('land-rover', 'luxury', 'Range Rover Evoque', 'P250 R-Dynamic SE', 2023, 135.00, 5, 5, 'AUTOMATIC', 'PETROL', '2.0L Turbo', 249, 472, 'Santorini Black',
     'AVAILABLE', 4.8, 64, TRUE,
     'The Range Rover Evoque is the definitive luxury compact SUV: unmistakable design, a beautifully crafted interior and genuine all-terrain capability. Enjoy Pivi Pro infotainment, ClearSight rear-view mirror and Meridian sound on every journey, from city boulevards to mountain roads.',
     '/cars/range-rover-evoque-1.jpg', 1000.00, 25, NULL),

    ('volkswagen', 'economy', 'Golf', '1.5 TSI Life', 2022, 45.00, 5, 5, 'MANUAL', 'PETROL', '1.5L TSI', 130, 380, 'Atlantic Blue',
     'AVAILABLE', 4.6, 142, FALSE,
     'The Volkswagen Golf is the reference compact hatchback: comfortable, economical and remarkably refined. The 1.5 TSI engine is lively yet frugal, and the digital cockpit, App-Connect smartphone integration and adaptive cruise control make daily driving effortless.',
     '/cars/vw-golf-1.jpg', 300.00, 21, NULL),

    ('peugeot', 'economy', '208', '1.2 PureTech Allure', 2023, 35.00, 5, 5, 'MANUAL', 'PETROL', '1.2L PureTech', 100, 311, 'Elixir Red',
     'AVAILABLE', 4.5, 188, FALSE,
     'Stylish and agile, the Peugeot 208 is the perfect city companion. Its compact footprint makes parking easy, the 1.2 PureTech engine sips fuel, and the futuristic 3D i-Cockpit with smartphone mirroring gives it a premium feel well above its class.',
     '/cars/peugeot-208-1.jpg', 250.00, 21, NULL),

    ('tesla', 'sedan', 'Model 3', 'Long Range AWD', 2024, 120.00, 5, 4, 'AUTOMATIC', 'ELECTRIC', 'Dual Motor Electric', 498, 594, 'Pearl White',
     'AVAILABLE', 4.9, 57, TRUE,
     'Experience instant electric performance with the Tesla Model 3 Long Range. Up to 629 km of range, 0-100 km/h in 4.4 seconds, a minimalist cabin with a 15.4-inch touchscreen and Autopilot driver assistance. Includes a Supercharger-compatible charging cable.',
     '/cars/tesla-model-3-1.jpg', 900.00, 25, NULL),

    ('toyota', 'suv', 'RAV4', '2.5 Hybrid AWD-i', 2023, 95.00, 5, 5, 'AUTOMATIC', 'HYBRID', '2.5L Hybrid', 222, 580, 'Pure White',
     'AVAILABLE', 4.7, 83, TRUE,
     'The Toyota RAV4 Hybrid pairs SUV space and intelligent all-wheel drive with remarkable fuel economy. Its self-charging hybrid system glides silently through town, and Toyota Safety Sense, a large boot and a high driving position make it ideal for family holidays.',
     '/cars/toyota-rav4-1.jpg', 600.00, 23, NULL),

    ('mercedes-benz', 'van', 'V-Class', 'V 300 d Avantgarde', 2023, 150.00, 7, 5, 'AUTOMATIC', 'DIESEL', '2.0L Diesel', 237, 1030, 'Obsidian Black',
     'AVAILABLE', 4.8, 41, FALSE,
     'The Mercedes-Benz V-Class is the premium people carrier for groups and families. Seven individual leather seats, sliding doors on both sides, a vast luggage area and a refined 9G-TRONIC automatic make airport transfers and road trips genuinely comfortable.',
     '/cars/mercedes-v-class-1.jpg', 1000.00, 25, NULL),

    ('renault', 'economy', 'Clio', '1.5 Blue dCi Evolution', 2022, 38.00, 5, 5, 'MANUAL', 'DIESEL', '1.5L dCi', 100, 391, 'Valencia Orange',
     'UNAVAILABLE', 4.4, 156, FALSE,
     'The Renault Clio is a modern, well-equipped supermini with exceptional diesel economy. Its 1.5 Blue dCi engine is ideal for long distances on a budget, and the 9.3-inch Easy Link touchscreen, LED headlights and comfortable cabin punch above its price point.',
     '/cars/renault-clio-1.jpg', 250.00, 21, NULL),

    ('toyota', 'sedan', 'Corolla', '1.8 Hybrid Dynamic', 2023, 55.00, 5, 4, 'AUTOMATIC', 'HYBRID', '1.8L Hybrid', 140, 471, 'Precious Silver',
     'AVAILABLE', 4.6, 97, FALSE,
     'The Toyota Corolla Hybrid Sedan is a smooth, reliable and extremely economical saloon. Its self-charging hybrid powertrain averages under 4.5 L/100 km, while adaptive cruise control, lane assist and a spacious rear bench make it a stress-free choice for any trip.',
     '/cars/toyota-corolla-1.jpg', 350.00, 21, NULL),

    ('kia', 'suv', 'Sportage', '1.6 CRDi GT-Line', 2023, 70.00, 5, 5, 'MANUAL', 'DIESEL', '1.6L CRDi', 136, 591, 'Steel Grey',
     'MAINTENANCE', 4.5, 68, FALSE,
     'The Kia Sportage stands out with bold design and a high-tech panoramic curved display. The efficient 1.6 CRDi engine and 591-litre boot make it a smart, practical SUV for families who want style and value in one package.',
     '/cars/kia-sportage-1.jpg', 450.00, 23, NULL),

    ('audi', 'suv', 'Q3', '35 TFSI S tronic', 2018, 80.00, 5, 5, 'AUTOMATIC', 'PETROL', '1.4L TFSI', 150, 460, 'Samoa Orange',
     'AVAILABLE', 4.6, 52, FALSE,
     'Compact, premium and eye-catching in Samoa Orange, the Audi Q3 is the perfect urban SUV. The smooth S tronic gearbox and responsive TFSI engine make light work of city traffic, while the raised seating and practical boot handle weekend getaways with ease.',
     '/cars/audi-q3-1.jpg', 500.00, 23, NULL)
) AS v(brand_slug, category_slug, model, trim_level, manufacture_year, price_per_day, seats, doors,
       transmission, fuel_type, engine, horsepower, luggage_capacity, color,
       availability, rating, review_count, featured, description, main_image_url,
       deposit_amount, min_driver_age, mileage_limit_km)
JOIN brands b ON b.slug = v.brand_slug
JOIN categories c ON c.slug = v.category_slug;

-- Gallery images (position 0 = main image).
INSERT INTO car_images (car_id, position, image_url)
SELECT c.id, g.position, g.image_url
FROM (VALUES
    ('/cars/bmw-320i-1.jpg', 0, '/cars/bmw-320i-1.jpg'),
    ('/cars/bmw-320i-1.jpg', 1, '/cars/bmw-320i-2.jpg'),
    ('/cars/bmw-320i-1.jpg', 2, '/cars/bmw-320i-3.jpg'),
    ('/cars/mercedes-c-class-1.jpg', 0, '/cars/mercedes-c-class-1.jpg'),
    ('/cars/mercedes-c-class-1.jpg', 1, '/cars/mercedes-c-class-2.jpg'),
    ('/cars/mercedes-c-class-1.jpg', 2, '/cars/mercedes-c-class-3.jpg'),
    ('/cars/audi-q5-1.jpg', 0, '/cars/audi-q5-1.jpg'),
    ('/cars/audi-q5-1.jpg', 1, '/cars/audi-q5-2.jpg'),
    ('/cars/audi-q5-1.jpg', 2, '/cars/audi-q5-3.jpg'),
    ('/cars/range-rover-evoque-1.jpg', 0, '/cars/range-rover-evoque-1.jpg'),
    ('/cars/range-rover-evoque-1.jpg', 1, '/cars/range-rover-evoque-2.jpg'),
    ('/cars/range-rover-evoque-1.jpg', 2, '/cars/range-rover-evoque-3.jpg'),
    ('/cars/range-rover-evoque-1.jpg', 3, '/cars/range-rover-evoque-4.jpg'),
    ('/cars/vw-golf-1.jpg', 0, '/cars/vw-golf-1.jpg'),
    ('/cars/vw-golf-1.jpg', 1, '/cars/vw-golf-2.jpg'),
    ('/cars/vw-golf-1.jpg', 2, '/cars/vw-golf-3.jpg'),
    ('/cars/peugeot-208-1.jpg', 0, '/cars/peugeot-208-1.jpg'),
    ('/cars/peugeot-208-1.jpg', 1, '/cars/peugeot-208-2.jpg'),
    ('/cars/tesla-model-3-1.jpg', 0, '/cars/tesla-model-3-1.jpg'),
    ('/cars/tesla-model-3-1.jpg', 1, '/cars/tesla-model-3-2.jpg'),
    ('/cars/tesla-model-3-1.jpg', 2, '/cars/tesla-model-3-3.jpg'),
    ('/cars/toyota-rav4-1.jpg', 0, '/cars/toyota-rav4-1.jpg'),
    ('/cars/toyota-rav4-1.jpg', 1, '/cars/toyota-rav4-2.jpg'),
    ('/cars/toyota-rav4-1.jpg', 2, '/cars/toyota-rav4-3.jpg'),
    ('/cars/mercedes-v-class-1.jpg', 0, '/cars/mercedes-v-class-1.jpg'),
    ('/cars/mercedes-v-class-1.jpg', 1, '/cars/mercedes-v-class-2.jpg'),
    ('/cars/mercedes-v-class-1.jpg', 2, '/cars/mercedes-v-class-3.jpg'),
    ('/cars/renault-clio-1.jpg', 0, '/cars/renault-clio-1.jpg'),
    ('/cars/renault-clio-1.jpg', 1, '/cars/renault-clio-2.jpg'),
    ('/cars/renault-clio-1.jpg', 2, '/cars/renault-clio-3.jpg'),
    ('/cars/toyota-corolla-1.jpg', 0, '/cars/toyota-corolla-1.jpg'),
    ('/cars/toyota-corolla-1.jpg', 1, '/cars/toyota-corolla-2.jpg'),
    ('/cars/toyota-corolla-1.jpg', 2, '/cars/toyota-corolla-3.jpg'),
    ('/cars/kia-sportage-1.jpg', 0, '/cars/kia-sportage-1.jpg'),
    ('/cars/kia-sportage-1.jpg', 1, '/cars/kia-sportage-2.jpg'),
    ('/cars/kia-sportage-1.jpg', 2, '/cars/kia-sportage-3.jpg'),
    ('/cars/audi-q3-1.jpg', 0, '/cars/audi-q3-1.jpg'),
    ('/cars/audi-q3-1.jpg', 1, '/cars/audi-q3-2.jpg')
) AS g(main_image_url, position, image_url)
JOIN cars c ON c.main_image_url = g.main_image_url;

-- Equipment / features per car.
INSERT INTO car_features (car_id, position, feature)
SELECT c.id, f.ord - 1, f.feature
FROM cars c
JOIN LATERAL unnest(
    CASE c.main_image_url
        WHEN '/cars/bmw-320i-1.jpg'           THEN ARRAY['Apple CarPlay & Android Auto', 'Navigation system', 'Parking sensors', 'Rear-view camera', 'Heated seats', 'Cruise control']
        WHEN '/cars/mercedes-c-class-1.jpg'   THEN ARRAY['MBUX infotainment', 'Navigation system', 'Leather seats', 'Ambient lighting', 'Keyless start', 'Rear-view camera']
        WHEN '/cars/audi-q5-1.jpg'            THEN ARRAY['quattro all-wheel drive', 'Virtual Cockpit', 'Three-zone climate', 'Power tailgate', 'Parking sensors', 'Apple CarPlay & Android Auto']
        WHEN '/cars/range-rover-evoque-1.jpg' THEN ARRAY['All-wheel drive', 'Pivi Pro infotainment', 'Meridian sound system', 'Panoramic roof', 'ClearSight mirror', 'Heated leather seats']
        WHEN '/cars/vw-golf-1.jpg'            THEN ARRAY['Digital cockpit', 'App-Connect', 'Adaptive cruise control', 'Lane assist', 'Bluetooth', 'LED headlights']
        WHEN '/cars/peugeot-208-1.jpg'        THEN ARRAY['3D i-Cockpit', 'Smartphone mirroring', 'Bluetooth', 'Rear parking sensors', 'LED daytime lights', 'Cruise control']
        WHEN '/cars/tesla-model-3-1.jpg'      THEN ARRAY['Autopilot', '15.4" touchscreen', 'Up to 629 km range', 'Glass roof', 'Heated seats', 'Charging cable included']
        WHEN '/cars/toyota-rav4-1.jpg'        THEN ARRAY['AWD-i intelligent all-wheel drive', 'Toyota Safety Sense', 'Apple CarPlay & Android Auto', 'Rear-view camera', 'Dual-zone climate', 'Power tailgate']
        WHEN '/cars/mercedes-v-class-1.jpg'   THEN ARRAY['7 leather seats', 'Dual sliding doors', 'MBUX infotainment', 'Rear climate control', 'Rear-view camera', 'Large luggage area']
        WHEN '/cars/renault-clio-1.jpg'       THEN ARRAY['Easy Link 9.3" screen', 'Apple CarPlay & Android Auto', 'LED headlights', 'Cruise control', 'Bluetooth', 'Rear parking sensors']
        WHEN '/cars/toyota-corolla-1.jpg'     THEN ARRAY['Self-charging hybrid', 'Adaptive cruise control', 'Lane assist', 'Apple CarPlay & Android Auto', 'Rear-view camera', 'Dual-zone climate']
        WHEN '/cars/kia-sportage-1.jpg'       THEN ARRAY['Panoramic curved display', 'Navigation system', 'Wireless charging', 'Rear-view camera', 'Heated seats', 'Lane keeping assist']
        WHEN '/cars/audi-q3-1.jpg'            THEN ARRAY['S tronic automatic', 'MMI navigation', 'Bluetooth', 'Parking sensors', 'Cruise control', 'Xenon headlights']
    END
) WITH ORDINALITY AS f(feature, ord) ON TRUE;
