import { ProductFilters, ProductSort } from './api'

// Parse URL search params to filters
export function parseFiltersFromURL(searchParams: URLSearchParams): ProductFilters {
  const filters: ProductFilters = {}

  const category = searchParams.get('category')
  if (category) {
    filters.category = category.split(',').filter(Boolean)
  }

  const brand = searchParams.get('brand')
  if (brand) {
    filters.brand = brand.split(',').filter(Boolean)
  }

  const tags = searchParams.get('tags')
  if (tags) {
    filters.tags = tags.split(',').filter(Boolean)
  }

  const minPrice = searchParams.get('minPrice')
  if (minPrice) {
    filters.minPrice = parseFloat(minPrice)
  }

  const maxPrice = searchParams.get('maxPrice')
  if (maxPrice) {
    filters.maxPrice = parseFloat(maxPrice)
  }

  const screenSize = searchParams.get('screenSize')
  if (screenSize) {
    filters.screenSize = screenSize.split(',').filter(Boolean)
  }

  const search = searchParams.get('search')
  if (search) {
    filters.search = search
  }

  return filters
}

// Parse URL search params to sort
export function parseSortFromURL(searchParams: URLSearchParams): ProductSort | null {
  const sortField = searchParams.get('sortField')
  const sortOrder = searchParams.get('sortOrder')

  if (sortField && sortOrder && ['asc', 'desc'].includes(sortOrder)) {
    const field = sortField as 'name' | 'price' | 'releaseDate' | 'rating'
    if (['name', 'price', 'releaseDate', 'rating'].includes(field)) {
      return {
        field,
        order: sortOrder as 'asc' | 'desc',
      }
    }
  }

  return null
}

// Build URL search params from filters and sort
export function buildURLParams(
  filters: ProductFilters,
  sort: ProductSort | null,
  page?: number,
  perPage?: number
): URLSearchParams {
  const params = new URLSearchParams()

  if (filters.category && filters.category.length > 0) {
    params.set('category', filters.category.join(','))
  }

  if (filters.brand && filters.brand.length > 0) {
    params.set('brand', filters.brand.join(','))
  }

  if (filters.tags && filters.tags.length > 0) {
    params.set('tags', filters.tags.join(','))
  }

  if (filters.minPrice !== undefined) {
    params.set('minPrice', filters.minPrice.toString())
  }

  if (filters.maxPrice !== undefined) {
    params.set('maxPrice', filters.maxPrice.toString())
  }

  if (filters.screenSize && filters.screenSize.length > 0) {
    params.set('screenSize', filters.screenSize.join(','))
  }

  if (filters.search) {
    params.set('search', filters.search)
  }

  if (sort) {
    params.set('sortField', sort.field)
    params.set('sortOrder', sort.order)
  }

  if (page && page > 1) {
    params.set('page', page.toString())
  }

  if (perPage && perPage !== 12) {
    params.set('perPage', perPage.toString())
  }

  return params
}

