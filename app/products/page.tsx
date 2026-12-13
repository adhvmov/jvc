'use client'

export const dynamic = 'force-dynamic'

import { useEffect, Suspense, useState } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { useFilterStore } from '@/store/filterStore'
import { parseFiltersFromURL, parseSortFromURL, buildURLParams } from '@/utils/urlParams'
import { getProducts } from '@/utils/api'
import { Product } from '@/data/types'
import ProductGrid from '@/components/products/ProductGrid'
import ProductFilters from '@/components/products/ProductFilters'
import FilterChips from '@/components/products/FilterChips'
import SortDropdown from '@/components/sort/SortDropdown'
import Pagination from '@/components/pagination/Pagination'

import CategoryFilterBar from '@/components/products/CategoryFilterBar'
import CategoryBanners from '@/components/products/CategoryBanners'
import { useLanguage } from '@/contexts/LanguageContext'

function ProductsContent() {
  const { t } = useLanguage()
  const searchParams = useSearchParams()
  const router = useRouter()
  const { filters, sort, setFilters, setSort } = useFilterStore()
  const [products, setProducts] = useState<Product[]>([])
  const [total, setTotal] = useState(0)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [isFiltersOpen, setIsFiltersOpen] = useState(false)

  // Sync URL params with store on mount and when URL changes, and fetch products
  useEffect(() => {
    const fetchProductsAndSyncStore = async () => {
      setLoading(true)
      try {
        const urlFilters = parseFiltersFromURL(searchParams)
        const urlSort = parseSortFromURL(searchParams)
        const page = parseInt(searchParams.get('page') || '1', 10)
        const perPage = parseInt(searchParams.get('perPage') || '12', 10)

        const result = await getProducts(urlFilters, urlSort || undefined, {
          page,
          perPage,
        })

        setProducts(result.products)
        setTotal(result.total)
        setCurrentPage(result.page)
        setTotalPages(result.totalPages)

        // Sync store state with URL state
        setFilters(urlFilters)
        if (urlSort) {
          setSort(urlSort)
        } else {
          setSort({ field: 'releaseDate', order: 'desc' })
        }
      } catch (error) {
        console.error('Error fetching products:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchProductsAndSyncStore()
  }, [searchParams])

  // Update URL when filters or sort change
  useEffect(() => {
    const page = parseInt(searchParams.get('page') || '1', 10)
    const perPage = parseInt(searchParams.get('perPage') || '12', 10)
    const currentURLParams = buildURLParams(filters, sort || { field: 'releaseDate', order: 'desc' }, page, perPage)

    if (searchParams.toString() !== currentURLParams.toString()) {
      const scrollY = window.scrollY
      const timeoutId = setTimeout(() => {
        router.push(`/products?${currentURLParams.toString()}`, { scroll: false })
        requestAnimationFrame(() => {
          window.scrollTo(0, scrollY)
        })
      }, 100)
      return () => clearTimeout(timeoutId)
    }
  }, [filters, sort, searchParams, router])

  const selectedCategory = searchParams.get('category') || undefined

  return (
    <>
      <CategoryBanners selectedCategory={selectedCategory} />
      <CategoryFilterBar selectedCategory={selectedCategory} />

      <div className="w-full">
        <div className="w-full flex justify-center">
          <div className="w-full max-w-[95%] lg:max-w-[90%] py-4">
            <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-6">
              <div className="flex-1 w-full">
                <FilterChips />
              </div>
              <div className="flex items-center space-x-2 md:space-x-4 rtl:space-x-reverse flex-shrink-0 self-start md:self-center w-full md:w-auto justify-between md:justify-end">
                {/* Filter Icon for Mobile */}
                <button
                  onClick={() => setIsFiltersOpen(!isFiltersOpen)}
                  className="lg:hidden p-2 rounded-md bg-[#6c757d] text-white shadow-sm hover:bg-[#5a6268] transition-colors"
                  aria-label="Toggle filters"
                >
                  <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M3 3a1 1 0 011-1h12a1 1 0 011 1v3a1 1 0 01-.293.707L12 11.414V15a1 1 0 01-.293.707l-2 2A1 1 0 018 17v-5.586L3.293 6.707A1 1 0 013 6V3z" clipRule="evenodd" />
                  </svg>
                </button>

                <div className="flex items-center space-x-4 rtl:space-x-reverse">
                  <span className="hidden md:inline text-sm text-gray-600">
                    {total} {total === 1 ? t('products.product') : t('products.products')}
                  </span>
                  <SortDropdown />
                </div>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
              <aside className="lg:w-80 flex-shrink-0">
                <ProductFilters isOpen={isFiltersOpen} setIsOpen={setIsFiltersOpen} />
              </aside>

              <div className="flex-1">
                {loading ? (
                  <div className="text-center py-12">
                    <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
                    <p className="mt-4 text-gray-600">{t('products.loading')}</p>
                  </div>
                ) : (
                  <>
                    <ProductGrid products={products} />
                    <Pagination currentPage={currentPage} totalPages={totalPages} />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default function ProductsPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8">
          <div className="text-center py-12">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <p className="mt-4 text-gray-600">Loading...</p>
          </div>
        </div>
      }
    >
      <ProductsContent />
    </Suspense>
  )
}
