export interface ProductSpec {
  key: string
  value: string
}

export interface Feature {
  id: string | number
  name: string
  name_ar?: string
  description?: string
  description_ar?: string
  image_url?: string
  created_at?: string
}

export interface Product {
  id: string
  sku?: string
  name: string
  slug: string
  brand: string
  category?: string // backward compatibility - use categories instead
  categories?: Category[] // array of Category objects
  images: string[]
  shortDescription: string
  description: string
  specs: ProductSpec[]
  tags: string[]
  features?: Feature[] // updated to use Feature objects
  price?: number
  releaseDate?: string
  rating?: number
}

export interface Category {
  id: string
  name: string
  name_ar?: string
  slug: string
  description?: string
  description_ar?: string
  image?: string
  backgroundImage?: string
  count?: number
  createdAt?: string
}

export interface Brand {
  id: string
  name: string
  name_ar?: string
  slug: string
  description?: string
  description_ar?: string
  count?: number
}

