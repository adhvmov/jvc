// Backend API stub for categories
// TODO: Implement actual database queries

import { Category } from '../../data/types'

/**
 * GET /api/categories
 * Get all categories with product counts
 */
export async function getCategoriesHandler(): Promise<Category[]> {
  // TODO: Replace with actual database query
  // Example SQL:
  // SELECT c.*, COUNT(p.id) as count
  // FROM categories c
  // LEFT JOIN products p ON c.id = p.category_id
  // GROUP BY c.id
  // ORDER BY c.name
  
  throw new Error('Not implemented - replace with actual database query')
}

/**
 * GET /api/categories/:slug
 * Get a single category by slug
 */
export async function getCategoryBySlugHandler(slug: string): Promise<Category | null> {
  // TODO: Replace with actual database query
  // SELECT * FROM categories WHERE slug = $1
  
  throw new Error('Not implemented - replace with actual database query')
}

