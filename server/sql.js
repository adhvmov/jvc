// Helper SQL fragments for returning Product in the shape the frontend expects

// Returns rows with:
// - brand (slug) and category (slug) for backward compatibility, categories (slug[]) for multiple
// - images: string[]
// - specs: [{key,value}]
// - tags: string[]
const PRODUCT_SELECT = `
  SELECT
    p.id,
    p.sku,
    p.name,
    p.slug,
    b.slug AS brand,
    c.slug AS category,
    COALESCE(
      (
        SELECT json_agg(json_build_object(
          'id', cat.id,
          'name', cat.name,
          'name_ar', cat.name_ar,
          'slug', cat.slug
        ) ORDER BY cat.name ASC)
        FROM product_categories pc
        JOIN categories cat ON cat.id = pc.category_id
        WHERE pc.product_id = p.id
      ),
      '[]'::json
    ) AS categories,
    COALESCE(p.short_description, '') AS "shortDescription",
    COALESCE(p.description, '') AS description,
    p.price,
    p.release_date AS "releaseDate",
    p.rating,
    COALESCE(
      (
        SELECT json_agg(pi.url ORDER BY pi.display_order ASC)
        FROM product_images pi
        WHERE pi.product_id = p.id
      ),
      '[]'::json
    ) AS images,
    COALESCE(
      (
        SELECT json_agg(json_build_object('key', ps.spec_key, 'value', ps.spec_value) ORDER BY ps.id ASC)
        FROM product_specs ps
        WHERE ps.product_id = p.id
      ),
      '[]'::json
    ) AS specs,
    COALESCE(
      (
        SELECT json_agg(t.slug ORDER BY t.slug ASC)
        FROM product_tags pt
        JOIN tags t ON t.id = pt.tag_id
        WHERE pt.product_id = p.id
      ),
      '[]'::json
    ) AS tags,
    COALESCE(
      (
        SELECT json_agg(json_build_object(
          'id', f.id,
          'name', f.name,
          'name_ar', f.name_ar,
          'description', f.description,
          'description_ar', f.description_ar,
          'image_url', f.image_url
        ) ORDER BY f.name ASC)
        FROM product_features pf
        JOIN features f ON f.id = pf.feature_id
        WHERE pf.product_id = p.id
      ),
      '[]'::json
    ) AS features
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN categories c ON c.id = p.category_id
`

module.exports = { PRODUCT_SELECT }


