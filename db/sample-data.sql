-- Sample data for JVC Product Catalog Database
-- Insert sample categories, brands, and products

-- Insert categories
INSERT INTO categories (id, name, slug, description) VALUES
('cat-oled', 'OLED', 'oled', 'Premium OLED displays with perfect blacks and infinite contrast'),
('cat-qled', 'QLED', 'qled', 'Quantum Dot LED technology for vibrant colors and brightness'),
('cat-led', 'LED', 'led', 'Affordable LED TVs with excellent value and performance')
ON CONFLICT (id) DO NOTHING;

-- Insert brands
INSERT INTO brands (id, name, slug, description) VALUES
('brand-jvc', 'JVC', 'jvc', 'Japan Victor Company - Innovation in display technology')
ON CONFLICT (id) DO NOTHING;

-- Insert sample products
INSERT INTO products (id, sku, name, slug, brand_id, category_id, short_description, description, price, release_date, rating) VALUES
('p-001', 'JVC-55QX', 'JVC 55" OLED X-Series', 'jvc-55-oled-x-series', 'brand-jvc', 'cat-oled', 
 '55-inch OLED with HDR and smart features.',
 'Experience stunning picture quality with our 55-inch OLED X-Series TV. Featuring true-to-life colors, infinite contrast, and HDR10+ support, this TV delivers an immersive viewing experience.',
 899.00, '2024-10-01', 4.6),
('p-002', 'JVC-65QX', 'JVC 65" QLED Pro', 'jvc-65-qled-pro', 'brand-jvc', 'cat-qled',
 '65-inch QLED with premium color.',
 'The JVC 65" QLED Pro features Quantum Dot technology for exceptional color accuracy and brightness. With local dimming zones and a 120Hz refresh rate, it delivers smooth motion for sports and gaming.',
 1299.00, '2024-06-15', 4.4),
('p-003', 'JVC-43X', 'JVC 43" Smart Basic', 'jvc-43-smart-basic', 'brand-jvc', 'cat-led',
 'Affordable 43-inch smart TV.',
 'Perfect for bedrooms or smaller spaces, this 43-inch LED TV offers Full HD resolution and smart features at an affordable price.',
 299.00, '2023-11-20', 4.0),
('p-004', 'JVC-75OLE', 'JVC 75" OLED Ultra', 'jvc-75-oled-ultra', 'brand-jvc', 'cat-oled',
 'Cinematic 75-inch OLED experience.',
 'Transform your living room with this massive 75-inch OLED display. Perfect for movie nights and gaming, featuring Dolby Vision IQ, Dolby Atmos support, and an ultra-thin design.',
 2499.00, '2024-09-01', 4.8),
('p-005', 'JVC-50QLED', 'JVC 50" QLED Standard', 'jvc-50-qled-standard', 'brand-jvc', 'cat-qled',
 'Mid-range 50-inch QLED TV.',
 'Balance performance and price with this 50-inch QLED TV. Quantum Dot technology ensures vibrant colors, while 4K resolution and HDR support deliver excellent picture quality.',
 649.00, '2024-03-10', 4.3)
ON CONFLICT (id) DO NOTHING;

-- Insert product specifications
INSERT INTO product_specs (product_id, spec_key, spec_value) VALUES
('p-001', 'Screen Size', '55"'),
('p-001', 'Resolution', '4K UHD (3840x2160)'),
('p-001', 'Display Type', 'OLED'),
('p-001', 'HDR', 'HDR10+, Dolby Vision'),
('p-001', 'Smart Platform', 'Android TV'),
('p-002', 'Screen Size', '65"'),
('p-002', 'Resolution', '4K UHD (3840x2160)'),
('p-002', 'Display Type', 'QLED'),
('p-002', 'HDR', 'HDR10+, HDR10'),
('p-002', 'Refresh Rate', '120Hz'),
('p-003', 'Screen Size', '43"'),
('p-003', 'Resolution', 'Full HD (1920x1080)'),
('p-003', 'Display Type', 'LED'),
('p-003', 'HDR', 'HDR10'),
('p-004', 'Screen Size', '75"'),
('p-004', 'Resolution', '4K UHD (3840x2160)'),
('p-004', 'Display Type', 'OLED'),
('p-004', 'HDR', 'HDR10+, Dolby Vision IQ'),
('p-005', 'Screen Size', '50"'),
('p-005', 'Resolution', '4K UHD (3840x2160)'),
('p-005', 'Display Type', 'QLED'),
('p-005', 'HDR', 'HDR10+');

-- Insert product images
INSERT INTO product_images (product_id, url, alt_text, display_order) VALUES
('p-001', 'https://via.placeholder.com/800x450?text=JVC+55+OLED+1', 'JVC 55 OLED X-Series front view', 0),
('p-001', 'https://via.placeholder.com/800x450?text=JVC+55+OLED+2', 'JVC 55 OLED X-Series side view', 1),
('p-002', 'https://via.placeholder.com/800x450?text=JVC+65+QLED+1', 'JVC 65 QLED Pro front view', 0),
('p-002', 'https://via.placeholder.com/800x450?text=JVC+65+QLED+2', 'JVC 65 QLED Pro detail', 1),
('p-003', 'https://via.placeholder.com/800x450?text=JVC+43+LED+1', 'JVC 43 Smart Basic front view', 0),
('p-004', 'https://via.placeholder.com/800x450?text=JVC+75+OLED+1', 'JVC 75 OLED Ultra front view', 0),
('p-004', 'https://via.placeholder.com/800x450?text=JVC+75+OLED+2', 'JVC 75 OLED Ultra detail', 1),
('p-005', 'https://via.placeholder.com/800x450?text=JVC+50+QLED+1', 'JVC 50 QLED Standard front view', 0);

-- Insert tags
INSERT INTO tags (name, slug) VALUES
('oled', 'oled'),
('qled', 'qled'),
('led', 'led'),
('4k', '4k'),
('smart-tv', 'smart-tv'),
('hdr', 'hdr'),
('gaming', 'gaming'),
('premium', 'premium'),
('budget', 'budget'),
('compact', 'compact')
ON CONFLICT (slug) DO NOTHING;

-- Insert product tags
INSERT INTO product_tags (product_id, tag_id) 
SELECT p.id, t.id
FROM products p, tags t
WHERE (p.id = 'p-001' AND t.slug IN ('oled', '4k', 'smart-tv', 'hdr'))
   OR (p.id = 'p-002' AND t.slug IN ('qled', '4k', 'gaming'))
   OR (p.id = 'p-003' AND t.slug IN ('led', 'smart-tv', 'budget'))
   OR (p.id = 'p-004' AND t.slug IN ('oled', '4k', 'premium', 'hdr'))
   OR (p.id = 'p-005' AND t.slug IN ('qled', '4k'))
ON CONFLICT DO NOTHING;

