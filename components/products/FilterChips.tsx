'use client'

import { useRouter, useSearchParams } from 'next/navigation'
import { useFilterStore } from '@/store/filterStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { useEffect, useState } from 'react'
import { getBrands, getCategories } from '@/utils/api'

export default function FilterChips() {
  const { t, language } = useLanguage()
  const isAr = language === 'ar'
  const router = useRouter()
  const searchParams = useSearchParams()
  const { filters, setFilters } = useFilterStore()
  const [categories, setCategories] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])

  useEffect(() => {
    getCategories().then((cats) => setCategories(cats as any)).catch(() => setCategories([]))
    getBrands().then((brs) => setBrands(brs as any)).catch(() => setBrands([]))
  }, [])

  const activeFilters: { key: string; label: string; value: string }[] = []

  // Category chips
  if (filters.category && filters.category.length > 0) {
    filters.category.forEach((cat) => {
      const category = categories.find((c) => c.slug === cat)
      if (category) {
        activeFilters.push({
          key: `category-${cat}`,
          label: (isAr && category.name_ar) ? category.name_ar : category.name,
          value: cat,
        })
      }
    })
  }

  // Brand chips
  if (filters.brand && filters.brand.length > 0) {
    filters.brand.forEach((brandSlug) => {
      const brand = brands.find((b) => b.slug === brandSlug)
      if (brand) {
        activeFilters.push({
          key: `brand-${brandSlug}`,
          label: (isAr && brand.name_ar) ? brand.name_ar : brand.name,
          value: brandSlug,
        })
      }
    })
  }

  // Tag chips
  if (filters.tags && filters.tags.length > 0) {
    filters.tags.forEach((tag) => {
      activeFilters.push({
        key: `tag-${tag}`,
        label: tag,
        value: tag,
      })
    })
  }

  // Screen size chips
  if (filters.screenSize && filters.screenSize.length > 0) {
    filters.screenSize.forEach((size) => {
      activeFilters.push({
        key: `screen-${size}`,
        label: `${size}"`,
        value: size,
      })
    })
  }

  // Price chips
  if (filters.minPrice !== undefined) {
    activeFilters.push({
      key: 'minPrice',
      label: `Min: $${filters.minPrice}`,
      value: 'minPrice',
    })
  }

  if (filters.maxPrice !== undefined) {
    activeFilters.push({
      key: 'maxPrice',
      label: `Max: $${filters.maxPrice}`,
      value: 'maxPrice',
    })
  }

  const handleRemove = (key: string, value: string) => {
    if (key.startsWith('category-')) {
      const updated = filters.category?.filter((c) => c !== value) || []
      setFilters({ category: updated.length > 0 ? updated : undefined })
    } else if (key.startsWith('brand-')) {
      const updated = filters.brand?.filter((b) => b !== value) || []
      setFilters({ brand: updated.length > 0 ? updated : undefined })
    } else if (key.startsWith('tag-')) {
      const updated = filters.tags?.filter((t) => t !== value) || []
      setFilters({ tags: updated.length > 0 ? updated : undefined })
    } else if (key.startsWith('screen-')) {
      const updated = filters.screenSize?.filter((s) => s !== value) || []
      setFilters({ screenSize: updated.length > 0 ? updated : undefined })
    } else if (key === 'minPrice') {
      setFilters({ minPrice: undefined })
    } else if (key === 'maxPrice') {
      setFilters({ maxPrice: undefined })
    }
  }

  if (activeFilters.length === 0) return null

  return (
    <div className="flex flex-wrap gap-2">
      {activeFilters.map((filter) => (
        <span
          key={filter.key}
          className="inline-flex items-center space-x-1 rtl:space-x-reverse px-3 py-1 bg-primary-lighter text-primary rounded-full text-sm"
        >
          <span>{filter.label}</span>
          <button
            onClick={() => handleRemove(filter.key, filter.value)}
            className="hover:text-primary-dark transition-colors focus:outline-none"
            aria-label={`${t('common.remove')} ${filter.label} ${t('products.filters.title').toLowerCase()}`}
          >
            <svg
              className="w-4 h-4"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      ))}
      <button
        onClick={() => {
          // Clear all filters INCLUDING search and go back to All TVs
          setFilters({})
          router.push('/products')
        }}
        className="px-3 py-1 text-sm text-gray-600 hover:text-primary transition-colors"
      >
        {t('products.filters.clearAll')}
      </button>
    </div>
  )
}

