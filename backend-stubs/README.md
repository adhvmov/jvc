# Backend API Stubs

This folder contains TypeScript stubs for the backend API. These are not fully functional implementations but provide the structure and contracts for future backend integration.

## API Contract

### Products

#### GET /api/products
Get a list of products with optional filters, sorting, and pagination.

**Query Parameters:**
- `category` (string[], comma-separated): Filter by category slugs
- `brand` (string[], comma-separated): Filter by brand slugs
- `tags` (string[], comma-separated): Filter by tags
- `minPrice` (number): Minimum price filter
- `maxPrice` (number): Maximum price filter
- `screenSize` (string[], comma-separated): Filter by screen sizes
- `search` (string): Search query
- `sortField` (string): Field to sort by (`name`, `price`, `releaseDate`, `rating`)
- `sortOrder` (string): Sort order (`asc`, `desc`)
- `page` (number): Page number (default: 1)
- `perPage` (number): Items per page (default: 12)

**Response:**
```json
{
  "products": Product[],
  "total": number,
  "page": number,
  "perPage": number,
  "totalPages": number
}
```

#### GET /api/products/:slug
Get a single product by slug.

**Response:**
```json
Product
```

### Categories

#### GET /api/categories
Get all categories.

**Response:**
```json
Category[]
```

#### GET /api/categories/:slug
Get a single category by slug.

**Response:**
```json
Category
```

### Brands

#### GET /api/brands
Get all brands.

**Response:**
```json
Brand[]
```

#### GET /api/brands/:slug
Get a single brand by slug.

**Response:**
```json
Brand
```

### Admin

#### POST /api/admin/products
Create or update a product (requires authentication).

**Headers:**
- `Authorization: Bearer <token>`

**Body:**
```json
Product
```

**Response:**
```json
Product
```

#### DELETE /api/admin/products/:id
Delete a product (requires authentication).

**Headers:**
- `Authorization: Bearer <token>`

**Response:**
```json
{
  "success": boolean
}
```

## Implementation Notes

1. All endpoints should return appropriate HTTP status codes (200, 201, 400, 401, 404, 500).
2. Implement proper error handling and validation.
3. Use the database schema provided in `db/schema.sql`.
4. Implement authentication middleware for admin endpoints.
5. Add rate limiting for public endpoints.
6. Implement caching where appropriate.

