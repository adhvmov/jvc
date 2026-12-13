'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFilterStore } from '@/store/filterStore'
import { getCategories } from '@/utils/api'
import { useLanguage } from '@/contexts/LanguageContext'

interface CategoryFilterBarProps {
  selectedCategory?: string
}

export default function CategoryFilterBar({ selectedCategory }: CategoryFilterBarProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setFilters } = useFilterStore()
  const { t, language } = useLanguage()
  const isAr = language === 'ar'
  const [categories, setCategories] = useState<any[]>([])

  useEffect(() => {
    getCategories()
      .then((cats) => setCategories(cats as any))
      .catch(() => setCategories([]))
  }, [])

  const handleCategoryClick = (categorySlug: string) => {
    const params = new URLSearchParams()

    if (categorySlug === 'all') {
      // "All TVs" clears ALL filters - start completely fresh
      // Keep only search if it exists
      const search = searchParams.get('search')
      if (search) {
        params.set('search', search)
      }
      // Clear everything else - no category, no brand, no tags, no price, no screen size
      // Also clear the store immediately - explicitly set all to undefined to clear them
      setFilters({
        category: undefined,
        brand: undefined,
        tags: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        screenSize: undefined,
        search: search || undefined
      })
    } else if (selectedCategory === categorySlug) {
      // Deselect if already selected - go back to All TVs (clear all filters)
      const search = searchParams.get('search')
      if (search) {
        params.set('search', search)
      }
      // Clear the store immediately - explicitly set all to undefined to clear them
      setFilters({
        category: undefined,
        brand: undefined,
        tags: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        screenSize: undefined,
        search: search || undefined
      })
    } else {
      // Set the selected category
      params.set('category', categorySlug)
      // Preserve other filters (except category which we're setting)
      const search = searchParams.get('search')
      if (search) {
        params.set('search', search)
      }
      const brand = searchParams.get('brand')
      if (brand) {
        params.set('brand', brand)
      }
      const tags = searchParams.get('tags')
      if (tags) {
        params.set('tags', tags)
      }
      const minPrice = searchParams.get('minPrice')
      if (minPrice) {
        params.set('minPrice', minPrice)
      }
      const maxPrice = searchParams.get('maxPrice')
      if (maxPrice) {
        params.set('maxPrice', maxPrice)
      }
      const screenSize = searchParams.get('screenSize')
      if (screenSize) {
        params.set('screenSize', screenSize)
      }
      // Update store with new category
      setFilters({
        category: [categorySlug],
        search: search || undefined,
        brand: brand ? brand.split(',') : undefined,
        tags: tags ? tags.split(',') : undefined,
        minPrice: minPrice ? parseFloat(minPrice) : undefined,
        maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
        screenSize: screenSize ? screenSize.split(',') : undefined,
      })
    }
    // Always reset to first page
    params.delete('page')

    router.push(`/products?${params.toString()}`)
  }

  return (
    <div className="w-full">
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[95%] border-b border-gray-200 overflow-x-auto overflow-y-hidden scrollbar-hide">
          <nav className="flex justify-start md:justify-center items-center h-12 relative min-w-max md:min-w-0">
            <div className="flex gap-6 md:gap-8 flex-nowrap justify-start md:justify-center h-full px-4 md:px-0">
              {/* All TVs - Always first */}
              <button
                onClick={() => handleCategoryClick('all')}
                className={`text-sm md:text-base font-medium whitespace-nowrap transition-colors relative px-1 h-full flex items-center ${!selectedCategory
                  ? 'text-black font-semibold'
                  : 'text-gray-600 hover:text-black'
                  }`}
              >
                {isAr ? 'جميع التلفزيونات' : 'All TVs'}
                {!selectedCategory && (
                  <span className="absolute bottom-0 left-0 w-full h-[2px] bg-black translate-y-[1px]"></span>
                )}
              </button>

              {/* Other Categories */}
              {categories
                .filter((cat) => cat.slug !== 'all')
                .map((category) => {
                  const isSelected = selectedCategory === category.slug

                  return (
                    <button
                      key={category.id}
                      onClick={() => handleCategoryClick(category.slug)}
                      className={`text-sm md:text-base font-medium whitespace-nowrap transition-colors relative px-1 h-full flex items-center ${isSelected
                        ? 'text-black font-semibold'
                        : 'text-gray-600 hover:text-black'
                        }`}
                    >
                      {(isAr && category.name_ar) ? category.name_ar : category.name}
                      {isSelected && (
                        <span className="absolute bottom-0 left-0 w-full h-[2px] bg-black translate-y-[1px]"></span>
                      )}
                    </button>
                  )
                })}
            </div>
          </nav>
        </div>
      </div>
    </div>
  )
}

