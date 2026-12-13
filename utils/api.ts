import { Product, Category, Brand, Feature } from '@/data/types'

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000'

// Ensure API_BASE_URL is never undefined (safety check)
const getBaseUrl = () => {
  return API_BASE_URL || 'http://localhost:4000'
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getBaseUrl()
  try {
    const res = await fetch(`${baseUrl}${path}`, {
      ...init,
      // Avoid stale cache while developing
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    })

    if (!res.ok) {
      const text = await res.text().catch(() => '')
      throw new Error(`API ${res.status} ${res.statusText}: ${text}`)
    }
    return (await res.json()) as T
  } catch (error: any) {
    // If it's a network/connection error, provide helpful message
    if (error?.message?.includes('fetch failed') || error?.code === 'ECONNREFUSED') {
      throw new Error(`Cannot connect to API server at ${API_BASE_URL}. Please make sure the API server is running on port 4000.`)
    }
    throw error
  }
}

export interface ProductFilters {
  category?: string[]
  brand?: string[]
  tags?: string[]
  minPrice?: number
  maxPrice?: number
  screenSize?: string[]
  search?: string
}

export interface ProductSort {
  field: 'name' | 'price' | 'releaseDate' | 'rating'
  order: 'asc' | 'desc'
}

export interface PaginationParams {
  page: number
  perPage: number
}

export interface ProductListResponse {
  products: Product[]
  total: number
  page: number
  perPage: number
  totalPages: number
}

// API: Get all products with filters, sort, and pagination
export async function getProducts(
  filters?: ProductFilters,
  sort?: ProductSort,
  pagination?: PaginationParams
): Promise<ProductListResponse> {
  const params = new URLSearchParams()

  if (filters?.category?.length) params.set('category', filters.category.join(','))
  if (filters?.brand?.length) params.set('brand', filters.brand.join(','))
  if (filters?.tags?.length) params.set('tags', filters.tags.join(','))
  if (filters?.screenSize?.length) params.set('screenSize', filters.screenSize.join(','))
  if (filters?.minPrice !== undefined) params.set('minPrice', String(filters.minPrice))
  if (filters?.maxPrice !== undefined) params.set('maxPrice', String(filters.maxPrice))
  if (filters?.search) params.set('search', filters.search)

  if (sort?.field) params.set('sortField', sort.field)
  if (sort?.order) params.set('sortOrder', sort.order)

  if (pagination?.page) params.set('page', String(pagination.page))
  if (pagination?.perPage) params.set('perPage', String(pagination.perPage))

  return await apiFetch<ProductListResponse>(`/api/products?${params.toString()}`)
}

// API: Get product by slug
export async function getProductBySlug(slug: string): Promise<Product | null> {
  try {
    // Ensure slug is properly encoded
    const encodedSlug = encodeURIComponent(slug)
    return await apiFetch<Product>(`/api/products/${encodedSlug}`)
  } catch (error) {
    console.error('Error fetching product by slug:', slug, error)
    return null
  }
}

// API: Get product by ID (not exposed publicly yet; keep signature for compatibility)
export async function getProductById(id: string): Promise<Product | null> {
  // Not implemented in API yet
  return null
}

// API: Get all categories
export async function getCategories(): Promise<Category[]> {
  return await apiFetch<Category[]>(`/api/categories`)
}

// API: Get category by slug (client filters by slug from list)
export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const all = await getCategories()
  return all.find((c) => c.slug === slug) || null
}

// API: Get all brands
export async function getBrands(): Promise<Brand[]> {
  return await apiFetch<Brand[]>(`/api/brands`)
}

// API: Get all features
export async function getFeatures(): Promise<Feature[]> {
  return await apiFetch<Feature[]>(`/api/features`)
}

// API: Get brand by slug (client filters by slug from list)
export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const all = await getBrands()
  return all.find((b) => b.slug === slug) || null
}

// API: Get related products (approximation by category/brand)
export async function getRelatedProducts(
  productId: string,
  limit: number = 4
): Promise<Product[]> {
  // Fetch the product first, then query list filtered by its category/brand
  // (Backend can add a dedicated endpoint later.)
  const product = await getProductById(productId)
  if (!product) return []
  const result = await getProducts(
    {
      category: product.category ? [product.category] : [],
      brand: [product.brand]
    },
    { field: 'releaseDate', order: 'desc' },
    { page: 1, perPage: Math.max(limit + 1, 6) }
  )
  return result.products.filter((p) => p.id !== productId).slice(0, limit)
}

// API: Get featured products
export async function getFeaturedProducts(limit: number = 6): Promise<Product[]> {
  const result = await getProducts(
    {},
    { field: 'rating', order: 'desc' },
    { page: 1, perPage: limit }
  )
  return result.products
}

