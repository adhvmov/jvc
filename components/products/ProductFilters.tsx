'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useFilterStore } from '@/store/filterStore'
import { useLanguage } from '@/contexts/LanguageContext'
import SearchBar from '@/components/search/SearchBar'
import { getBrands, getCategories } from '@/utils/api'
import { fetchFacets } from '@/utils/adminApi'

interface ProductFiltersProps {
  className?: string
  isOpen?: boolean
  setIsOpen?: (isOpen: boolean) => void
}

export default function ProductFilters({ className = '', isOpen: externalIsOpen, setIsOpen: setExternalIsOpen }: ProductFiltersProps) {
  const { t, language } = useLanguage()
  const isAr = language === 'ar'
  const router = useRouter()
  const searchParams = useSearchParams()
  const { filters, setFilters } = useFilterStore()
  const [internalIsOpen, setInternalIsOpen] = useState(false)

  const isOpen = externalIsOpen !== undefined ? externalIsOpen : internalIsOpen
  const setIsOpen = setExternalIsOpen !== undefined ? setExternalIsOpen : setInternalIsOpen
  const [categories, setCategories] = useState<any[]>([])
  const [brands, setBrands] = useState<any[]>([])
  const [allTags, setAllTags] = useState<string[]>([])
  const [screenSizes, setScreenSizes] = useState<number[]>([]) // Store as numbers for easier math
  // const [minPrice, setMinPrice] = useState(0) // Removed price logic
  // const [maxPrice, setMaxPrice] = useState(0)

  // Local state for the slider (visual position)
  const [localMinSize, setLocalMinSize] = useState<number>(0)
  const [localMaxSize, setLocalMaxSize] = useState<number>(100)
  const [availableMin, setAvailableMin] = useState<number>(0)
  const [availableMax, setAvailableMax] = useState<number>(100)

  const [isDraggingMin, setIsDraggingMin] = useState(false)
  const [isDraggingMax, setIsDraggingMax] = useState(false)
  const sliderRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    getCategories().then((cats) => setCategories(cats as any)).catch(() => setCategories([]))
    getBrands().then((brs) => setBrands(brs as any)).catch(() => setBrands([]))
    fetchFacets()
      .then((f) => {
        setAllTags((f.tags || []).slice().sort())
        // Parse sizes to numbers and sort
        const sizes = (f.screenSizes || [])
          .map((s: string) => parseInt(s, 10))
          .filter((n: number) => !isNaN(n))
          .sort((a: number, b: number) => a - b)

        setScreenSizes(sizes)

        if (sizes.length > 0) {
          const min = sizes[0]
          const max = sizes[sizes.length - 1]
          setAvailableMin(min)
          setAvailableMax(max)

          // Initialize slider from filters if present, else full range
          const currentSizes = (filters.screenSize || [])
            .map(s => parseInt(s, 10))
            .filter(n => !isNaN(n))

          if (currentSizes.length > 0) {
            setLocalMinSize(Math.min(...currentSizes))
            setLocalMaxSize(Math.max(...currentSizes))
          } else {
            setLocalMinSize(min)
            setLocalMaxSize(max)
          }
        }
        // setMinPrice(f.minPrice || 0)
        // setMaxPrice(f.maxPrice || 0)
      })
      .catch(() => {
        setAllTags([])
        setScreenSizes([])
      })
  }, []) // Run once on mount

  // Sync slider with filters when filters change externally (e.g. clear all)
  useEffect(() => {
    if (screenSizes.length === 0) return
    if (isDraggingMin || isDraggingMax) return // Don't interrupt dragging

    const currentSizes = (filters.screenSize || [])
      .map(s => parseInt(s, 10))
      .filter(n => !isNaN(n))

    if (currentSizes.length > 0) {
      setLocalMinSize(Math.min(...currentSizes))
      setLocalMaxSize(Math.max(...currentSizes))
    } else {
      // If no filter, reset to full range
      setLocalMinSize(availableMin)
      setLocalMaxSize(availableMax)
    }
  }, [filters.screenSize, screenSizes, availableMin, availableMax, isDraggingMin, isDraggingMax])


  const handleScreenSizeToggle = (size: string) => {
    const current = filters.screenSize || []
    const updated = current.includes(size)
      ? current.filter((s) => s !== size)
      : [...current, size]
    setFilters({ screenSize: updated.length > 0 ? updated : undefined })
  }

  const handleCategoryToggle = (categorySlug: string) => {
    const current = filters.category || []
    const updated = current.includes(categorySlug)
      ? current.filter((c) => c !== categorySlug)
      : [...current, categorySlug]
    setFilters({ category: updated.length > 0 ? updated : undefined })
  }

  const handleBrandToggle = (brandSlug: string) => {
    const current = filters.brand || []
    const updated = current.includes(brandSlug)
      ? current.filter((b) => b !== brandSlug)
      : [...current, brandSlug]
    setFilters({ brand: updated.length > 0 ? updated : undefined })
  }

  const handleTagToggle = (tag: string) => {
    const current = filters.tags || []
    const updated = current.includes(tag)
      ? current.filter((t) => t !== tag)
      : [...current, tag]
    setFilters({ tags: updated.length > 0 ? updated : undefined })
  }

  // --- Slider Logic ---

  const getPercentage = (value: number) => {
    if (availableMax === availableMin) return 0
    return ((value - availableMin) / (availableMax - availableMin)) * 100
  }

  const getValueFromPercentage = (percentage: number) => {
    return availableMin + (percentage / 100) * (availableMax - availableMin)
  }

  const handleMouseDown = (type: 'min' | 'max', e: React.MouseEvent) => {
    e.preventDefault()
    if (type === 'min') {
      setIsDraggingMin(true)
    } else {
      setIsDraggingMax(true)
    }
  }

  const handleTouchStart = (type: 'min' | 'max', e: React.TouchEvent) => {
    e.preventDefault()
    if (type === 'min') {
      setIsDraggingMin(true)
    } else {
      setIsDraggingMax(true)
    }
  }

  // Global mouse move/up handlers for dragging
  useEffect(() => {
    if (!isDraggingMin && !isDraggingMax) return

    const handleMouseMove = (e: MouseEvent) => {
      if (!sliderRef.current) return

      const rect = sliderRef.current.getBoundingClientRect()
      const x = e.clientX - rect.left
      const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
      let value = Math.round(getValueFromPercentage(percentage))

      // Snap to nearest available size? Or just let it be free and filter later?
      // Snapping provides better UX for discrete values.
      // Find closest screen size
      if (screenSizes.length > 0) {
        const closest = screenSizes.reduce((prev, curr) => {
          return (Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev)
        })
        value = closest
      }

      if (isDraggingMin) {
        // Min cannot be greater than Max
        const newMin = Math.min(value, localMaxSize)
        setLocalMinSize(newMin)
      } else if (isDraggingMax) {
        // Max cannot be less than Min
        const newMax = Math.max(value, localMinSize)
        setLocalMaxSize(newMax)
      }
    }

    const handleTouchMove = (e: TouchEvent) => {
      if (!sliderRef.current) return

      const touch = e.touches[0]
      const rect = sliderRef.current.getBoundingClientRect()
      const x = touch.clientX - rect.left
      const percentage = Math.max(0, Math.min(100, (x / rect.width) * 100))
      let value = Math.round(getValueFromPercentage(percentage))

      if (screenSizes.length > 0) {
        const closest = screenSizes.reduce((prev, curr) => {
          return (Math.abs(curr - value) < Math.abs(prev - value) ? curr : prev)
        })
        value = closest
      }

      if (isDraggingMin) {
        const newMin = Math.min(value, localMaxSize)
        setLocalMinSize(newMin)
      } else if (isDraggingMax) {
        const newMax = Math.max(value, localMinSize)
        setLocalMaxSize(newMax)
      }
    }

    const handleMouseUp = () => {
      setIsDraggingMin(false)
      setIsDraggingMax(false)

      // Apply filter
      // Select all sizes between localMinSize and localMaxSize
      const selectedSizes = screenSizes.filter(s => s >= localMinSize && s <= localMaxSize)
      // Convert to strings
      const sizeStrings = selectedSizes.map(s => s.toString())

      // If all sizes are selected (and range matches available), maybe clear filter?
      // Actually standard behavior is to just set them.
      // If no sizes found (shouldn't happen due to clamping), clear.
      if (sizeStrings.length === 0) {
        setFilters({ screenSize: undefined })
      } else if (localMinSize === availableMin && localMaxSize === availableMax) {
        // Full range selected - arguably we could clear filter, but keeping it explicit is fine.
        // Let's clear it to "show all" naturally
        setFilters({ screenSize: undefined })
      } else {
        setFilters({ screenSize: sizeStrings })
      }
    }

    const handleTouchEnd = () => {
      handleMouseUp() // Reuse same logic
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)
    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
    }
  }, [isDraggingMin, isDraggingMax, localMinSize, localMaxSize, availableMin, availableMax, screenSizes, setFilters])


  const handleReset = () => {
    setFilters({})
    router.push('/products')
  }

  const FilterSection = ({
    title,
    children,
    isLast = false,
  }: {
    title: string
    children: React.ReactNode
    isLast?: boolean
  }) => (
    <div className={isLast ? '' : 'mb-6 pb-6 border-b border-gray-200'}>
      <h3 className="font-semibold text-gray-900 mb-3">{title}</h3>
      {children}
    </div>
  )

  return (
    <div className={className}>
      {/* Mobile Sidebar Content */}
      <div
        className={`${isOpen ? 'block' : 'hidden'
          } lg:block rounded-card p-6`}
      >
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold">{t('products.filters.title')}</h2>
          <button
            onClick={handleReset}
            className="text-sm text-primary hover:text-primary-dark font-medium"
          >
            {t('products.filters.reset')}
          </button>
        </div>

        {/* Screen Size Filter - Range Slider matching image design */}
        <FilterSection title={t('products.filters.screenSizeRange')}>
          <div className="px-2 py-8 select-none"> {/* Added select-none to prevent text selection while dragging */}
            <div className="relative h-1 bg-black rounded-full" ref={sliderRef}>
              {/* Active Range Track */}
              <div
                className="absolute h-1 bg-black rounded-full"
                style={{
                  left: `${getPercentage(localMinSize)}%`,
                  width: `${getPercentage(localMaxSize) - getPercentage(localMinSize)}%`,
                }}
              />

              {/* Min Handle */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-white border-2 border-black rounded-full cursor-grab active:cursor-grabbing z-30 touch-none ${isDraggingMin ? 'scale-125' : ''
                  }`}
                style={{
                  left: `calc(${getPercentage(localMinSize)}% - 12px)`,
                }}
                onMouseDown={(e) => handleMouseDown('min', e)}
                onTouchStart={(e) => handleTouchStart('min', e)}
              >
                {/* Tooltip */}
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black text-white text-xs font-bold px-2 py-1 rounded min-w-[32px] text-center">
                  {localMinSize}
                  {/* Triangle pointer */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-black"></div>
                </div>
              </div>

              {/* Max Handle */}
              <div
                className={`absolute top-1/2 -translate-y-1/2 w-6 h-6 bg-white border-2 border-black rounded-full cursor-grab active:cursor-grabbing z-30 touch-none ${isDraggingMax ? 'scale-125' : ''
                  }`}
                style={{
                  left: `calc(${getPercentage(localMaxSize)}% - 12px)`,
                }}
                onMouseDown={(e) => handleMouseDown('max', e)}
                onTouchStart={(e) => handleTouchStart('max', e)}
              >
                {/* Tooltip */}
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-black text-white text-xs font-bold px-2 py-1 rounded min-w-[32px] text-center">
                  {localMaxSize}
                  {/* Triangle pointer */}
                  <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-black"></div>
                </div>
              </div>
            </div>

            {/* Optional: Min/Max labels below if needed, but image only showed tooltips */}
          </div>
        </FilterSection>

        {/* Screen Size List - Circular Checkbox Style */}
        <FilterSection title={t('products.filters.screenSizeList')}>
          <div className="grid grid-cols-2 gap-3">
            {screenSizes.map((size) => {
              const isChecked = filters.screenSize?.includes(size.toString()) || false
              return (
                <label
                  key={size}
                  className="flex items-center space-x-3 cursor-pointer group"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleScreenSizeToggle(size.toString())}
                    className="sr-only"
                  />
                  {/* Circle Indicator */}
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${isChecked
                    ? 'border-gray-300'
                    : 'border-gray-200 group-hover:border-gray-300'
                    }`}>
                    {isChecked && (
                      <div className="w-2.5 h-2.5 rounded-full bg-black"></div>
                    )}
                  </div>
                  <span className={`text-sm ${isChecked ? 'text-gray-900 font-medium' : 'text-gray-500'}`}>
                    {size}&quot;
                  </span>
                </label>
              )
            })}
          </div>
        </FilterSection>

        {/* Category Filter - Renamed to DISPLAY TYPE */}
        <FilterSection title={t('products.filters.displayType')}>
          <div className="space-y-2">
            {categories
              .filter((category) => category.slug !== 'all') // Exclude "All TVs"
              .map((category) => {
                const isChecked = filters.category?.includes(category.slug) || false
                return (
                  <label
                    key={category.id}
                    className="flex items-center space-x-2 cursor-pointer"
                  >
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => handleCategoryToggle(category.slug)}
                        className="sr-only"
                      />
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${isChecked
                        ? 'border-green-500 bg-white'
                        : 'border-gray-300 bg-white'
                        }`}>
                        {isChecked && (
                          <svg className="w-2.5 h-2.5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                          </svg>
                        )}
                      </div>
                    </div>
                    <span className={`text-sm transition-colors ${isChecked ? 'font-bold text-gray-900' : 'text-gray-400'
                      }`}>
                      {(isAr && category.name_ar) ? category.name_ar : category.name} ({category.count})
                    </span>
                  </label>
                )
              })}
          </div>
        </FilterSection>

        {/* Brand Filter - Renamed to TV TYPE */}
        <FilterSection title={t('products.filters.tvType')}>
          <div className="space-y-2">
            {brands.map((brand) => {
              const isChecked = filters.brand?.includes(brand.slug) || false
              return (
                <label
                  key={brand.id}
                  className="flex items-center space-x-2 cursor-pointer"
                >
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleBrandToggle(brand.slug)}
                      className="sr-only"
                    />
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${isChecked
                      ? 'border-green-500 bg-white'
                      : 'border-gray-300 bg-white'
                      }`}>
                      {isChecked && (
                        <svg className="w-2.5 h-2.5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className={`text-sm transition-colors ${isChecked ? 'font-bold text-gray-900' : 'text-gray-400'
                    }`}>
                    {(isAr && brand.name_ar) ? brand.name_ar : brand.name} ({brand.count})
                  </span>
                </label>
              )
            })}
          </div>
        </FilterSection>

        {/* Tags Filter */}
        <FilterSection title={t('products.filters.tags')} isLast={true}>
          <div className="space-y-2">
            {allTags.map((tag) => {
              const isChecked = filters.tags?.includes(tag) || false
              return (
                <label
                  key={tag}
                  className="flex items-center space-x-2 cursor-pointer"
                >
                  <div className="relative">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleTagToggle(tag)}
                      className="sr-only"
                    />
                    <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${isChecked
                      ? 'border-green-500 bg-white'
                      : 'border-gray-300 bg-white'
                      }`}>
                      {isChecked && (
                        <svg className="w-2.5 h-2.5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className={`text-sm transition-colors ${isChecked ? 'font-bold text-gray-900' : 'text-gray-400'
                    }`}>
                    {tag}
                  </span>
                </label>
              )
            })}
          </div>
        </FilterSection>
      </div>
    </div>
  )
}
