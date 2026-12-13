const { initializeEmbeddings, chat, getStatus } = require('./chatService')
require('dotenv').config()

const express = require('express')
const cors = require('cors')
const { query, closePool } = require('./db')
const { PRODUCT_SELECT } = require('./sql')
const { signToken, requireAuth } = require('./auth')
const multer = require('multer')
const fs = require('fs')
const path = require('path')
const Client = require('ssh2-sftp-client')

// Multer setup
const uploadDir = path.join(__dirname, '../public/uploads')
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir)
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9)
    const ext = path.extname(file.originalname)
    cb(null, 'img-' + uniqueSuffix + ext)
  }
})

const upload = multer({ storage: storage })

async function uploadToSFTP(localPath, remoteName) {
  const sftp = new Client()
  try {
    await sftp.connect({
      host: process.env.SFTP_HOST,
      port: 22,
      username: process.env.SFTP_USER,
      password: process.env.SFTP_PASS,
    })

    // Remote path structure: /var/www/html/storage/products/image/s/
    // This matches the URL: https://jvctv.eu/storage/products/image/s/
    // Remote path from .env or default
    const remoteDir = process.env.SFTP_REMOTE_PATH || '/var/www/html/jvc/public/images'

    // Ensure remote dir exists
    const exists = await sftp.exists(remoteDir)
    if (!exists) {
      console.log(`[SFTP] Creating directory: ${remoteDir}`)
      await sftp.mkdir(remoteDir, true)
    }

    const remotePath = `${remoteDir}/${remoteName}`
    console.log(`[SFTP] Uploading ${localPath} to ${remotePath}`)

    await sftp.put(localPath, remotePath)
    await sftp.end()

    const baseUrl = process.env.SFTP_WEB_URL || 'https://bh.jvctv.bh/images'
    return `${baseUrl}/${remoteName}`
  } catch (err) {
    console.error('[SFTP] Upload Error:', err)
    throw err
  }
}

const app = express()

app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '2mb' }))

app.get('/health', async (_req, res) => {
  try {
    await query('SELECT 1')
    res.json({ ok: true })
  } catch (e) {
    console.error('[health] Database check failed:', e.message)
    res.status(500).json({ ok: false, error: 'db_unreachable', message: e.message })
  }
})

// Auth - Login from database
app.post('/api/auth/login', async (req, res) => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' })
  }

  try {
    const result = await query(
      'SELECT id, username, password_hash FROM admins WHERE username = $1',
      [username]
    )

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const admin = result.rows[0]

    // Simple password check (in production, use bcrypt)
    if (password !== admin.password_hash) {
      return res.status(401).json({ error: 'Invalid credentials' })
    }

    const token = signToken({ role: 'admin', username: admin.username, adminId: admin.id })
    return res.json({ token })
  } catch (err) {
    console.error('[login] Error:', err)
    return res.status(500).json({ error: 'Login failed' })
  }
})

// Admin Management - Get all admins
app.get('/api/admin/admins', requireAuth, async (req, res) => {
  try {
    const result = await query(
      'SELECT id, username, created_at FROM admins ORDER BY created_at DESC'
    )
    res.json(result.rows)
  } catch (err) {
    console.error('[admins] Error:', err)
    res.status(500).json({ error: 'Failed to fetch admins' })
  }
})

// Admin Management - Add new admin
app.post('/api/admin/admins', requireAuth, async (req, res) => {
  const { username, password } = req.body || {}

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' })
  }

  if (username.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' })
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' })
  }

  try {
    // Check if username already exists
    const existing = await query('SELECT id FROM admins WHERE username = $1', [username])
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Username already exists' })
    }

    const id = `admin_${Date.now()}`
    await query(
      'INSERT INTO admins (id, username, password_hash) VALUES ($1, $2, $3)',
      [id, username, password]
    )

    res.json({ success: true, id, username })
  } catch (err) {
    console.error('[admins] Error adding admin:', err)
    res.status(500).json({ error: 'Failed to add admin' })
  }
})

// Admin Management - Delete admin
app.delete('/api/admin/admins/:id', requireAuth, async (req, res) => {
  const { id } = req.params

  try {
    // Prevent deleting the main admin
    if (id === 'admin_main_akram') {
      return res.status(400).json({ error: 'Cannot delete the main admin' })
    }

    const result = await query('DELETE FROM admins WHERE id = $1 RETURNING id', [id])

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Admin not found' })
    }

    res.json({ success: true })
  } catch (err) {
    console.error('[admins] Error deleting admin:', err)
    res.status(500).json({ error: 'Failed to delete admin' })
  }
})


// Public: Categories
app.get('/api/categories', async (_req, res) => {
  const sql = `
    SELECT
      c.id,
      c.name,
      c.name_ar,
      c.slug,
      c.description,
      c.description_ar,
      c.background_image AS "backgroundImage",
      c.created_at AS "createdAt",
      (
        SELECT COUNT(DISTINCT pc.product_id)::int
        FROM product_categories pc
        WHERE pc.category_id = c.id
      ) AS count
    FROM categories c
    ORDER BY c.display_order ASC, c.created_at ASC, c.id ASC;
  `
  const result = await query(sql)
  res.json(result.rows)
})

// Public: Brands
app.get('/api/brands', async (_req, res) => {
  try {
    const sql = `
      SELECT
        b.id,
        b.name,
        b.name_ar,
        b.slug,
        b.description,
        b.description_ar,
        COUNT(p.id)::int AS count
      FROM brands b
      LEFT JOIN products p ON p.brand_id = b.id
      GROUP BY b.id
      ORDER BY b.name ASC;
    `
    const result = await query(sql)
    res.json(result.rows)
  } catch (error) {
    console.error('[api/brands] Error:', error.message)
    res.status(500).json({ error: 'Failed to fetch brands', message: error.message })
  }
})

// Public: Features
app.get('/api/features', async (_req, res) => {
  try {
    const sql = 'SELECT * FROM features ORDER BY name ASC;'
    const result = await query(sql)
    res.json(result.rows)
  } catch (error) {
    console.error('[api/features] Error:', error.message)
    res.status(500).json({ error: 'Failed to fetch features', message: error.message })
  }
})

// Public: Facets for filters (tags, screen sizes, min/max price)
app.get('/api/facets', async (_req, res) => {
  const priceRes = await query(
    `SELECT
      COALESCE(MIN(price), 0)::float AS "minPrice",
      COALESCE(MAX(price), 0)::float AS "maxPrice"
    FROM products;`
  )

  const tagsRes = await query(`SELECT slug FROM tags ORDER BY slug ASC;`)

  // Pull distinct screen sizes from specs (assumes values like 55" or 55 inches etc.)
  const sizesRes = await query(
    `
    WITH size_extracted AS (
      SELECT DISTINCT regexp_replace(spec_value, '[^0-9]+', '', 'g') AS size
      FROM product_specs
      WHERE lower(spec_key) LIKE '%screen size%'
        AND regexp_replace(spec_value, '[^0-9]+', '', 'g') <> ''
    )
    SELECT size FROM size_extracted ORDER BY size::int ASC;
  `
  )

  res.json({
    minPrice: priceRes.rows[0]?.minPrice ?? 0,
    maxPrice: priceRes.rows[0]?.maxPrice ?? 0,
    tags: tagsRes.rows.map((r) => r.slug),
    screenSizes: sizesRes.rows.map((r) => r.size),
  })
})

// Public: Products list (filters + sort + pagination)
app.get('/api/products', async (req, res) => {
  const {
    category,
    brand,
    tags,
    minPrice,
    maxPrice,
    screenSize,
    search,
    sortField,
    sortOrder,
    page = '1',
    perPage = '12',
  } = req.query

  const pageNum = Math.max(parseInt(String(page), 10) || 1, 1)
  const perPageNum = Math.min(Math.max(parseInt(String(perPage), 10) || 12, 1), 48)
  const offset = (pageNum - 1) * perPageNum

  const where = []
  const params = []
  let i = 1

  const categories = typeof category === 'string' ? category.split(',').filter(Boolean) : []
  const brands = typeof brand === 'string' ? brand.split(',').filter(Boolean) : []
  const tagSlugs = typeof tags === 'string' ? tags.split(',').filter(Boolean) : []
  const sizes = typeof screenSize === 'string' ? screenSize.split(',').filter(Boolean) : []

  if (categories.length) {
    // Check product_categories junction table (all categories are stored there, including primary)
    where.push(`
      EXISTS (
        SELECT 1 FROM product_categories pc
        JOIN categories cat ON cat.id = pc.category_id
        WHERE pc.product_id = p.id
          AND cat.slug = ANY($${i}::text[])
      )
    `)
    params.push(categories)
    i++
  }
  if (brands.length) {
    where.push(`b.slug = ANY($${i}::text[])`)
    params.push(brands)
    i++
  }
  if (minPrice !== undefined) {
    where.push(`p.price >= $${i}`)
    params.push(Number(minPrice))
    i++
  }
  if (maxPrice !== undefined) {
    where.push(`p.price <= $${i}`)
    params.push(Number(maxPrice))
    i++
  }
  if (search && typeof search === 'string' && search.trim()) {
    where.push(`to_tsvector('english', p.name || ' ' || COALESCE(p.short_description,'') || ' ' || COALESCE(p.description,'')) @@ plainto_tsquery('english', $${i})`)
    params.push(search.trim())
    i++
  }
  if (sizes.length) {
    // Match spec_key containing "screen size" and spec_value containing a size token
    where.push(`
      EXISTS (
        SELECT 1 FROM product_specs ps
        WHERE ps.product_id = p.id
          AND lower(ps.spec_key) LIKE '%screen size%'
          AND (${sizes.map((_, idx) => `ps.spec_value ILIKE $${i + idx}`).join(' OR ')})
      )
    `)
    sizes.forEach((s) => params.push(`%${s}%`))
    i += sizes.length
  }
  if (tagSlugs.length) {
    where.push(`
      EXISTS (
        SELECT 1
        FROM product_tags pt
        JOIN tags t ON t.id = pt.tag_id
        WHERE pt.product_id = p.id
          AND t.slug = ANY($${i}::text[])
      )
    `)
    params.push(tagSlugs)
    i++
  }

  const orderFieldMap = {
    name: 'p.name',
    price: 'p.price',
    releaseDate: 'p.release_date',
    rating: 'p.rating',
  }
  const field = typeof sortField === 'string' ? sortField : 'releaseDate'
  const order = String(sortOrder || 'desc').toLowerCase() === 'asc' ? 'ASC' : 'DESC'
  const orderBy = `${orderFieldMap[field] || 'p.release_date'} ${order} NULLS LAST`

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''

  const countSql = `
    SELECT COUNT(DISTINCT p.id)::int AS total
    FROM products p
    JOIN brands b ON b.id = p.brand_id
    JOIN categories c ON c.id = p.category_id
    ${whereSql};
  `
  const countResult = await query(countSql, params)
  const total = countResult.rows[0]?.total || 0
  const totalPages = Math.max(Math.ceil(total / perPageNum), 1)

  const listSql = `
    ${PRODUCT_SELECT}
    ${whereSql}
    ORDER BY ${orderBy}
    LIMIT $${i} OFFSET $${i + 1};
  `
  const listParams = params.concat([perPageNum, offset])
  const listResult = await query(listSql, listParams)

  res.json({
    products: listResult.rows,
    total,
    page: pageNum,
    perPage: perPageNum,
    totalPages,
  })
})

// Public: Product by slug
app.get('/api/products/:slug', async (req, res) => {
  const { slug } = req.params
  // Decode URL-encoded slug
  const decodedSlug = decodeURIComponent(slug)
  const sql = `
    ${PRODUCT_SELECT}
    WHERE p.slug = $1
    LIMIT 1;
  `
  const result = await query(sql, [decodedSlug])
  if (!result.rows[0]) {
    // Try case-insensitive search as fallback
    const caseInsensitiveSql = `
      ${PRODUCT_SELECT}
      WHERE LOWER(p.slug) = LOWER($1)
      LIMIT 1;
    `
    const caseResult = await query(caseInsensitiveSql, [decodedSlug])
    if (caseResult.rows[0]) {
      return res.json(caseResult.rows[0])
    }
    console.error(`Product not found for slug: "${decodedSlug}" (original: "${slug}")`)
    // Debug: list recent slugs for troubleshooting
    const allSlugs = await query('SELECT slug, name FROM products ORDER BY created_at DESC LIMIT 10')
    console.error('Recent slugs in DB:', allSlugs.rows.map(r => ({ slug: r.slug, name: r.name })))
    return res.status(404).json({ error: 'Not found' })
  }
  res.json(result.rows[0])
})

// Admin: Upload image via SFTP
app.post('/api/admin/upload', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' })
  }

  try {
    const localPath = req.file.path
    const filename = req.file.filename

    console.log(`[UPLOAD] Received file: ${localPath}`)
    const publicUrl = await uploadToSFTP(localPath, filename)

    // Cleanup local file
    fs.unlinkSync(localPath)

    res.json({ url: publicUrl })
  } catch (err) {
    console.error('Upload failed:', err)
    res.status(500).json({ error: 'Upload failed: ' + err.message })
  }
})

// Admin: List media from SFTP
app.get('/api/admin/media', requireAuth, async (req, res) => {
  const sftp = new Client()
  try {
    await sftp.connect({
      host: process.env.SFTP_HOST,
      port: 22,
      username: process.env.SFTP_USER,
      password: process.env.SFTP_PASS,
    })

    const remoteDir = process.env.SFTP_REMOTE_PATH || '/var/www/html/jvc/public/images'
    const baseUrl = process.env.SFTP_WEB_URL || 'https://bh.jvctv.bh/images'

    console.log(`[SFTP] Listing directory: ${remoteDir}`)
    const list = await sftp.list(remoteDir)
    console.log(`[SFTP] Found ${list.length} items in raw list`)
    console.log(`[SFTP] First 3 items:`, list.slice(0, 3).map(i => i.name))

    await sftp.end()

    // Filter for images and map to objects
    const files = list
      .filter(item => item.type === '-' && /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(item.name))
      .map(item => ({
        name: item.name,
        url: `${baseUrl}/${item.name}`,
        size: item.size,
        modifyTime: item.modifyTime
      }))
      // Sort by newest first
      .sort((a, b) => b.modifyTime - a.modifyTime)

    res.json(files)
  } catch (err) {
    console.error('Media list failed:', err)
    // Don't crash if dir doesn't exist, just return empty
    res.json([])
  }
})

// Admin: create/update product (basic upsert by slug)
app.post('/api/admin/products', requireAuth, async (req, res) => {
  const body = req.body || {}
  const {
    id,
    sku,
    name,
    slug,
    brand, // expects brand slug
    category, // expects category slug (backward compatibility, use first from categories if available)
    categories = [], // expects array of category slugs
    shortDescription,
    description,
    price,
    releaseDate,
    rating,
    images = [],
    specs = [],
    tags = [],
    features = [],
  } = body

  // Support both single category (backward compat) and categories array
  const categorySlugs = categories && categories.length > 0 ? categories : (category ? [category] : [])

  if (!name || !slug || !brand || categorySlugs.length === 0) {
    return res.status(400).json({ error: 'name, slug, brand, and at least one category are required' })
  }

  const brandRow = await query('SELECT id FROM brands WHERE slug = $1', [brand])
  if (!brandRow.rows[0]) return res.status(400).json({ error: 'Invalid brand' })

  // Validate all categories exist
  const categoryRows = await Promise.all(
    categorySlugs.map((catSlug) => query('SELECT id FROM categories WHERE slug = $1', [catSlug]))
  )
  if (categoryRows.some((row) => !row.rows[0])) {
    return res.status(400).json({ error: 'One or more invalid categories' })
  }

  const productId = id || `prod_${Date.now()}`
  // Use first category as primary category_id for backward compatibility
  const primaryCategoryId = categoryRows[0].rows[0].id

  await query(
    `
    INSERT INTO products (id, sku, name, slug, brand_id, category_id, short_description, description, price, release_date, rating)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
    ON CONFLICT (slug) DO UPDATE SET
      sku = EXCLUDED.sku,
      name = EXCLUDED.name,
      brand_id = EXCLUDED.brand_id,
      category_id = EXCLUDED.category_id,
      short_description = EXCLUDED.short_description,
      description = EXCLUDED.description,
      price = EXCLUDED.price,
      release_date = EXCLUDED.release_date,
      rating = EXCLUDED.rating,
      updated_at = CURRENT_TIMESTAMP;
  `,
    [
      productId,
      sku || null,
      name,
      slug,
      brandRow.rows[0].id,
      primaryCategoryId,
      shortDescription || null,
      description || null,
      price ?? null,
      releaseDate ? new Date(releaseDate) : null,
      rating ?? null,
    ]
  )

  // Replace images/specs/tags/categories for simplicity
  const prod = await query('SELECT id FROM products WHERE slug = $1', [slug])
  const pid = prod.rows[0].id

  await query('DELETE FROM product_images WHERE product_id = $1', [pid])
  await query('DELETE FROM product_specs WHERE product_id = $1', [pid])
  await query('DELETE FROM product_tags WHERE product_id = $1', [pid])
  await query('DELETE FROM product_categories WHERE product_id = $1', [pid])
  await query('DELETE FROM product_features WHERE product_id = $1', [pid])

  // Insert all categories into product_categories table (skip duplicates)
  console.log(`Saving ${categorySlugs.length} categories for product ${pid} (${slug}):`, categorySlugs)
  for (let idx = 0; idx < categoryRows.length; idx++) {
    const catRow = categoryRows[idx]
    const catSlug = categorySlugs[idx]
    if (!catRow.rows[0]) {
      console.error(`Category ${catSlug} not found in database`)
      continue
    }
    const insertResult = await query(
      'INSERT INTO product_categories (product_id, category_id) VALUES ($1,$2) ON CONFLICT (product_id, category_id) DO NOTHING RETURNING *',
      [pid, catRow.rows[0].id]
    )
    if (insertResult.rows.length > 0) {
      console.log(`✓ Added category ${catSlug} (${catRow.rows[0].id}) to product ${pid}`)
    } else {
      console.log(`⚠ Category ${catSlug} (${catRow.rows[0].id}) already exists for product ${pid}`)
    }
  }

  // Also ensure the primary category is in the junction table (in case it wasn't in the categories array)
  await query(
    'INSERT INTO product_categories (product_id, category_id) VALUES ($1,$2) ON CONFLICT (product_id, category_id) DO NOTHING',
    [pid, primaryCategoryId]
  )

  // Verify all categories were saved
  const verifyResult = await query(
    'SELECT cat.slug FROM product_categories pc JOIN categories cat ON cat.id = pc.category_id WHERE pc.product_id = $1 ORDER BY cat.slug',
    [pid]
  )
  console.log(`✓ Product ${pid} (${slug}) now has ${verifyResult.rows.length} categories:`, verifyResult.rows.map(r => r.slug).join(', '))

  for (let idx = 0; idx < images.length; idx++) {
    await query(
      'INSERT INTO product_images (product_id, url, display_order) VALUES ($1,$2,$3)',
      [pid, images[idx], idx]
    )
  }

  for (const s of specs) {
    if (!s?.key || s?.value === undefined) continue
    await query(
      'INSERT INTO product_specs (product_id, spec_key, spec_value) VALUES ($1,$2,$3)',
      [pid, String(s.key), String(s.value)]
    )
  }

  // Deduplicate tags before processing to avoid duplicate key errors
  const uniqueTags = [...new Set(tags.map(t => String(t).toLowerCase().trim()))]
  for (const t of uniqueTags) {
    const slugVal = String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    const tagRes = await query(
      'INSERT INTO tags (name, slug) VALUES ($1,$2) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id',
      [String(t), slugVal]
    )
    await query(
      'INSERT INTO product_tags (product_id, tag_id) VALUES ($1,$2) ON CONFLICT (product_id, tag_id) DO NOTHING',
      [pid, tagRes.rows[0].id]
    )
  }

  // Insert features (deduplicate to avoid conflicts)
  if (Array.isArray(features)) {
    for (const f of features) {
      let featureId = null
      if (typeof f === 'object' && f !== null && f.id) {
        featureId = f.id
      } else if (typeof f === 'string' || typeof f === 'number') {
        // If it's a number, use it directly
        if (!isNaN(parseInt(f))) {
          featureId = parseInt(f)
        } else {
          // If it's a string name, look it up or create it
          const fResult = await query('SELECT id FROM features WHERE name = $1', [f])
          if (fResult.rows.length > 0) {
            featureId = fResult.rows[0].id
          } else {
            // Optionally create the feature if it doesn't exist
            const insertResult = await query('INSERT INTO features (name) VALUES ($1) RETURNING id', [f])
            featureId = insertResult.rows[0].id
          }
        }
      }

      if (featureId) {
        await query(
          'INSERT INTO product_features (product_id, feature_id) VALUES ($1,$2) ON CONFLICT (product_id, feature_id) DO NOTHING',
          [pid, featureId]
        )
      }
    }
  }

  const out = await query(
    `
      ${PRODUCT_SELECT}
      WHERE p.id = $1
      LIMIT 1;
    `,
    [pid]
  )
  res.json(out.rows[0])
})

app.delete('/api/admin/products/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  await query('DELETE FROM products WHERE id = $1', [id])
  res.json({ success: true })
})

// Admin: categories + brands basic create/update/delete
app.post('/api/admin/categories', requireAuth, async (req, res) => {
  const { id, name, name_ar, slug, description, description_ar, backgroundImage, delete: shouldDelete } = req.body || {}
  console.log('[DEBUG] UPSERT CATEGORY:', { id, name, name_ar, slug, backgroundImage })

  // Support delete via POST to avoid method issues.
  // If delete flag is true OR there is an id but no name/slug, treat as delete.
  if (id && (shouldDelete || (!name && !slug))) {
    try {
      await query('DELETE FROM categories WHERE id = $1', [id])
      return res.json({ success: true })
    } catch (err) {
      console.error('Delete category error:', err)
      // If it's a foreign key constraint error, give a helpful message
      if (err.code === '23503' || err.message?.includes('foreign key')) {
        return res.status(400).json({
          error: 'Cannot delete category: there are still products using this category. Please delete or reassign those products first.'
        })
      }
      return res.status(500).json({ error: err.message || 'Failed to delete category' })
    }
  }

  if (!name || !slug) {
    return res.status(400).json({ error: 'name and slug are required for create/update' })
  }
  const cid = id || `cat_${Date.now()}`
  await query(
    `
    INSERT INTO categories (id, name, name_ar, slug, description, description_ar, background_image)
    VALUES ($1,$2,$3,$4,$5,$6,$7)
    ON CONFLICT (slug) DO UPDATE SET
      name = EXCLUDED.name,
      name_ar = EXCLUDED.name_ar,
      description = EXCLUDED.description,
      description_ar = EXCLUDED.description_ar,
      background_image = EXCLUDED.background_image,
      updated_at = CURRENT_TIMESTAMP;
  `,
    [cid, name, name_ar || null, slug, description || null, description_ar || null, backgroundImage || null]
  )
  const out = await query('SELECT * FROM categories WHERE slug = $1', [slug])
  res.json(out.rows[0])
})

app.post('/api/admin/categories/reorder', requireAuth, async (req, res) => {
  const { orders } = req.body || {} // expects [{id, display_order}, ...]
  if (!orders || !Array.isArray(orders)) {
    return res.status(400).json({ error: 'orders array is required' })
  }

  try {
    for (const item of orders) {
      await query(
        'UPDATE categories SET display_order = $1 WHERE id = $2',
        [item.display_order, item.id]
      )
    }
    res.json({ success: true })
  } catch (err) {
    console.error('Reorder categories error:', err)
    res.status(500).json({ error: 'Failed to reorder categories' })
  }
})

app.post('/api/admin/brands', requireAuth, async (req, res) => {
  const { id, name, name_ar, slug, description, description_ar } = req.body || {}
  if (!name || !slug) return res.status(400).json({ error: 'name and slug are required' })
  const bid = id || `brand_${Date.now()}`
  await query(
    `
    INSERT INTO brands (id, name, name_ar, slug, description, description_ar)
    VALUES ($1,$2,$3,$4,$5,$6)
    ON CONFLICT (id) DO UPDATE SET
      name = EXCLUDED.name,
      name_ar = EXCLUDED.name_ar,
      slug = EXCLUDED.slug,
      description = EXCLUDED.description,
      description_ar = EXCLUDED.description_ar,
      updated_at = CURRENT_TIMESTAMP;
  `,
    [bid, name, name_ar || null, slug, description || null, description_ar || null]
  )
  const out = await query('SELECT * FROM brands WHERE slug = $1', [slug])
  res.json(out.rows[0])
})

app.delete('/api/admin/brands/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  await query('DELETE FROM brands WHERE id = $1', [id])
  res.json({ success: true })
})

// Admin: Features CRUD
app.post('/api/admin/features', requireAuth, async (req, res) => {
  const { id, name, name_ar, description, description_ar, image_url } = req.body || {}
  if (!name) return res.status(400).json({ error: 'name is required' })

  try {
    if (id) {
      await query(
        `UPDATE features SET name = $1, name_ar = $2, description = $3, description_ar = $4, image_url = $5, updated_at = CURRENT_TIMESTAMP WHERE id = $6`,
        [name, name_ar || null, description || null, description_ar || null, image_url || null, id]
      )
    } else {
      await query(
        `INSERT INTO features (name, name_ar, description, description_ar, image_url) VALUES ($1, $2, $3, $4, $5)`,
        [name, name_ar || null, description || null, description_ar || null, image_url || null]
      )
    }
    const result = await query('SELECT * FROM features WHERE name = $1', [name])
    res.json(result.rows[0])
  } catch (error) {
    console.error('[api/admin/features] Error:', error.message)
    res.status(500).json({ error: 'Failed to save feature', message: error.message })
  }
})

app.delete('/api/admin/features/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  try {
    await query('DELETE FROM features WHERE id = $1', [id])
    res.json({ success: true })
  } catch (error) {
    console.error('[api/admin/features/delete] Error:', error.message)
    res.status(500).json({ error: 'Failed to delete feature', message: error.message })
  }
})

// Public: Submit contact message
app.post('/api/contact', async (req, res) => {
  const { name, email, phone, message } = req.body || {}

  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email, and message are required' })
  }

  // Validate email format
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  if (!emailRegex.test(email)) {
    return res.status(400).json({ error: 'Invalid email format' })
  }

  const id = `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`

  try {
    await query(
      `INSERT INTO contact_messages (id, name, email, phone, message) 
       VALUES ($1, $2, $3, $4, $5)`,
      [id, name, email, phone || null, message]
    )
    res.json({ success: true, id })
  } catch (error) {
    console.error('Error saving contact message:', error)
    res.status(500).json({ error: 'Failed to save message' })
  }
})

// Admin: Get all contact messages
app.get('/api/admin/messages', requireAuth, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, name, email, phone, message, created_at, is_read, read_at
       FROM contact_messages
       ORDER BY created_at DESC`
    )
    res.json(result.rows)
  } catch (error) {
    console.error('Error fetching messages:', error)
    res.status(500).json({ error: 'Failed to fetch messages' })
  }
})

// Admin: Delete contact message
app.delete('/api/admin/messages/:id', requireAuth, async (req, res) => {
  const { id } = req.params
  try {
    await query('DELETE FROM contact_messages WHERE id = $1', [id])
    res.json({ success: true })
  } catch (error) {
    console.error('Error deleting message:', error)
    res.status(500).json({ error: 'Failed to delete message' })
  }
})

// Admin: Mark message as read
app.post('/api/admin/messages/:id/read', requireAuth, async (req, res) => {
  const { id } = req.params
  try {
    await query(
      'UPDATE contact_messages SET is_read = true, read_at = CURRENT_TIMESTAMP WHERE id = $1',
      [id]
    )
    res.json({ success: true })
  } catch (error) {
    console.error('Error marking message as read:', error)
    res.status(500).json({ error: 'Failed to mark message as read' })
  }
})

// AI Chat Endpoints
app.post('/api/chat', async (req, res) => {
  const { message } = req.body
  if (!message) return res.status(400).json({ error: 'Message is required' })

  const siteUrl = req.headers['referer'] || 'https://bh.jvctv.bh/'

  try {
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const result = await chat(message, (token) => {
      res.write(`data: ${JSON.stringify({ type: 'token', content: token })}\n\n`)
    }, siteUrl)

    if (result.suggestions && result.suggestions.length > 0) {
      res.write(`data: ${JSON.stringify({ type: 'suggestions', items: result.suggestions })}\n\n`)
    }

    res.write(`data: ${JSON.stringify({ type: 'done', language: result.language })}\n\n`)
    res.end()
  } catch (error) {
    console.error('[Chat API] Error:', error)
    res.write(`data: ${JSON.stringify({ type: 'error', message: error.message })}\n\n`)
    res.end()
  }
})

app.get('/api/chat/status', (req, res) => {
  res.json(getStatus())
})

const port = Number(process.env.PORT || 4000)
const server = app.listen(port, () => {
  console.log(`[api] listening on http://localhost:${port}`)
  // Initialize embeddings after server starts
  initializeEmbeddings().catch(err => {
    console.error('Failed to initialize embeddings:', err)
  })
})

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\n[api] Shutting down gracefully...')
  server.close(() => {
    console.log('[api] HTTP server closed')
  })
  await closePool()
  process.exit(0)
})

process.on('SIGTERM', async () => {
  console.log('\n[api] Shutting down gracefully...')
  server.close(() => {
    console.log('[api] HTTP server closed')
  })
  await closePool()
  process.exit(0)
})


