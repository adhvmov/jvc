'use client'

import { useState, useEffect, useRef, Suspense } from 'react'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import SearchBar from '@/components/search/SearchBar'
import LanguageSelector from '@/components/layout/LanguageSelector'
import { useLanguage } from '@/contexts/LanguageContext'
import { getCategories, getProducts } from '@/utils/api'
import { Product } from '@/data/types'

export default function Header() {
  const { t, language } = useLanguage()
  const [isScrolled, setIsScrolled] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isTvMenuOpen, setIsTvMenuOpen] = useState(false)
  const [categories, setCategories] = useState<{ id: string; name: string; name_ar?: string; slug: string }[]>([])
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)
  const [hoveredProduct, setHoveredProduct] = useState<Product | null>(null)
  const tvMenuTimeoutRef = useRef<number | null>(null)
  const pathname = usePathname()

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10)
    }
    window.addEventListener('scroll', handleScroll)
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  useEffect(() => {
    getCategories()
      .then((cats) => setCategories(cats as any))
      .catch(() => setCategories([]))
  }, [])

  const isTvActive = pathname === '/products'

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${isScrolled
        ? 'bg-white/95 backdrop-blur-md shadow-md'
        : 'bg-white'
        }`}
    >
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[95%] lg:max-w-[90%]">
          <div className="flex items-center gap-4 h-16 md:h-20">
            {/* Logo */}
            <Link href="/" className="flex items-center flex-shrink-0">
              <Image
                src="/icons/logo.svg"
                alt="JVC"
                width={50}
                height={25}
                className="w-auto h-5 md:h-6 object-contain"
                priority
              />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden items-center space-x-4 rtl:space-x-reverse lg:flex lg:mr-8 lg:ml-8">
              {/* TVs dropdown */}
              <div
                className="relative"
                onMouseEnter={() => {
                  if (tvMenuTimeoutRef.current) {
                    window.clearTimeout(tvMenuTimeoutRef.current)
                    tvMenuTimeoutRef.current = null
                  }
                  setIsTvMenuOpen(true)
                }}
                onMouseLeave={() => {
                  tvMenuTimeoutRef.current = window.setTimeout(() => {
                    setIsTvMenuOpen(false)
                    setHoveredCategory(null)
                    setHoveredProduct(null)
                  }, 150)
                }}
              >
                <Link
                  href="/products"
                  className={`flex items-center gap-1 font-medium text-gray-700 hover:text-gray-900 transition-colors ${isTvActive ? 'text-gray-900' : ''
                    }`}
                >
                  <span>{t('nav.tvs')}</span>
                  <svg
                    className="h-3 w-3"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </Link>

                {/* Large Dropdown menu */}
                {isTvMenuOpen && (
                  <div className="absolute left-0 rtl:right-0 rtl:left-auto top-full mt-0 w-[600px] bg-white shadow-2xl border-t border-gray-200">
                    <div className="flex">
                      {/* Left side - Categories list */}
                      <div className="w-1/2 border-r border-gray-200">
                        {/* Close button */}
                        <div className="flex justify-end p-4 border-b border-gray-200">
                          <button
                            onClick={() => {
                              setIsTvMenuOpen(false)
                              setHoveredCategory(null)
                              setHoveredProduct(null)
                            }}
                            className="text-gray-500 hover:text-gray-900 transition-colors"
                            aria-label="Close menu"
                          >
                            <svg
                              className="w-5 h-5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth="2"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6 18L18 6M6 6l12 12"
                              />
                            </svg>
                          </button>
                        </div>

                        {/* TVs heading */}
                        <div className="px-6 py-4 border-b border-gray-200">
                          <h3 className="text-2xl font-bold text-gray-900">{t('nav.tvs')}</h3>
                        </div>

                        {/* Categories list */}
                        <div className="py-2">
                          {categories
                            .filter((cat) => cat.slug !== 'all')
                            .map((category) => (
                              <Link
                                key={category.id}
                                href={`/products?category=${category.slug}`}
                                className="block px-6 py-3 text-base text-gray-900 hover:bg-gray-50 transition-colors relative"
                                onMouseEnter={async () => {
                                  setHoveredCategory(category.slug)
                                  try {
                                    const result = await getProducts(
                                      { category: [category.slug] },
                                      { field: 'releaseDate', order: 'desc' },
                                      { page: 1, perPage: 1 }
                                    )
                                    if (result.products.length > 0) {
                                      setHoveredProduct(result.products[0])
                                    } else {
                                      setHoveredProduct(null)
                                    }
                                  } catch (error) {
                                    console.error('Error fetching product:', error)
                                    setHoveredProduct(null)
                                  }
                                }}
                              >
                                {(language === 'ar' && category.name_ar) ? category.name_ar : category.name}
                                {hoveredCategory === category.slug && (
                                  <span className="absolute left-0 top-0 bottom-0 w-1 bg-red-600"></span>
                                )}
                              </Link>
                            ))}
                          <Link
                            href="/products"
                            className="block px-6 py-3 text-base text-gray-900 hover:bg-gray-50 transition-colors relative"
                            onMouseEnter={() => {
                              setHoveredCategory('all')
                              setHoveredProduct(null)
                            }}
                          >
                            {t('nav.allTvs')}
                            {hoveredCategory === 'all' && (
                              <span className="absolute left-0 top-0 bottom-0 w-1 bg-red-600"></span>
                            )}
                          </Link>
                        </div>
                      </div>

                      {/* Right side - Product image */}
                      <div className="w-1/2 bg-gray-50 flex items-center justify-center min-h-[400px]">
                        {hoveredProduct && hoveredProduct.images && hoveredProduct.images.length > 0 ? (
                          <div className="p-8 w-full h-full flex items-center justify-center">
                            <Image
                              src={hoveredProduct.images[0]}
                              alt={hoveredProduct.name}
                              width={500}
                              height={500}
                              className="w-full h-auto object-contain"
                              unoptimized
                            />
                          </div>
                        ) : (
                          <div className="text-gray-400 text-center">
                            <p className="text-sm">Hover over a category to see products</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Where to Buy */}
              <Link
                href="/where-to-buy"
                className={`font-medium text-gray-700 hover:text-gray-900 transition-colors ${pathname === '/where-to-buy' ? 'text-gray-900' : ''
                  }`}
              >
                {t('nav.whereToBuy')}
              </Link>

              {/* Support */}
              <Link
                href="/support"
                className={`font-medium text-gray-700 hover:text-gray-900 transition-colors ${pathname === '/support' ? 'text-gray-900' : ''
                  }`}
              >
                {t('nav.support')}
              </Link>

              {/* Contact */}
              <Link
                href="/contact"
                className={`font-medium text-gray-700 hover:text-gray-900 transition-colors ${pathname === '/contact' ? 'text-gray-900' : ''
                  }`}
              >
                {t('nav.contact')}
              </Link>

            </nav>

            {/* Right side: Language Selector + Search Bar */}
            <div className="flex items-center space-x-3 rtl:space-x-reverse flex-shrink-0 ms-auto">
              {/* Language Selector */}
              <div className="hidden lg:block">
                <LanguageSelector />
              </div>

              {/* Search Bar */}
              <div className="hidden lg:block">
                <Suspense fallback={<div className="w-[200px]" />}>
                  <SearchBar />
                </Suspense>
              </div>

              {/* Language Selector - Mobile */}
              <div className="lg:hidden">
                <LanguageSelector />
              </div>

              {/* Mobile Menu Button */}
              <button
                className="lg:hidden p-2 text-gray-700 hover:text-gray-900"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label="Toggle menu"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  {isMobileMenuOpen ? (
                    <path d="M6 18L18 6M6 6l12 12" />
                  ) : (
                    <path d="M4 6h16M4 12h16M4 18h16" />
                  )}
                </svg>
              </button>
            </div>
          </div>

          {/* Mobile Menu */}
          {isMobileMenuOpen && (
            <div className="lg:hidden py-4 border-t border-gray-200">
              <nav className="flex flex-col space-y-4">
                {/* TVs (All TVs) */}
                <Link
                  href="/products"
                  className={`rounded-lg px-4 py-2 font-medium transition-colors ${pathname === '/products'
                    ? 'text-gray-900 bg-gray-100'
                    : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t('nav.tvs')}
                </Link>

                {/* Where to Buy */}
                <Link
                  href="/where-to-buy"
                  className={`rounded-lg px-4 py-2 font-medium transition-colors ${pathname === '/where-to-buy'
                    ? 'text-gray-900 bg-gray-100'
                    : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t('nav.whereToBuy')}
                </Link>

                {/* Support */}
                <Link
                  href="/support"
                  className={`rounded-lg px-4 py-2 font-medium transition-colors ${pathname === '/support'
                    ? 'text-gray-900 bg-gray-100'
                    : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t('nav.support')}
                </Link>

                {/* Contact */}
                <Link
                  href="/contact"
                  className={`rounded-lg px-4 py-2 font-medium transition-colors ${pathname === '/contact'
                    ? 'text-gray-900 bg-gray-100'
                    : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  onClick={() => setIsMobileMenuOpen(false)}
                >
                  {t('nav.contact')}
                </Link>

                <div className="px-4 pt-2">
                  <Suspense fallback={null}>
                    <SearchBar />
                  </Suspense>
                </div>
              </nav>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}
