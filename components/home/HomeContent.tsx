'use client'

import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'
import { Category } from '@/data/types'
import HeroCarousel from '@/components/home/HeroCarousel'

interface HomeContentProps {
  categories: Category[]
}

export default function HomeContent({ categories }: HomeContentProps) {
  const { t, language } = useLanguage()

  // Debug logs
  console.log('HomeContent categories:', categories.map(c => ({ name: c.name, name_ar: c.name_ar, bg: c.backgroundImage })))

  // Categories are already sorted: first 6 with backgrounds (oldest first), then rest (A-Z)
  const visibleCategories = categories.filter((cat) => cat.slug !== 'all')
  const primaryCategories = visibleCategories.slice(0, 6)
  const moreCategories = visibleCategories.slice(6)

  return (
    <div className="w-full">
      {/* Hero Carousel Section */}
      <HeroCarousel />

      {/* Categories Section - first 6 as big hero banners, rest in "more categories" */}
      <section className="pt-4 pb-0">
        <div className="w-full flex justify-center">
          <div className="w-full max-w-[95%] lg:max-w-[90%] space-y-4">
            {/* First six categories - large background hero cards */}
            {primaryCategories.map((category, index) => {
              // Alternate text position: first on right, second on left, third on right
              // In RTL, we need to reverse this logic
              const textPosition = index % 2 === 0 ? 'right' : 'left'

              return (
                <Link
                  key={category.id}
                  href={`/products?category=${category.slug}`}
                  className="block group cursor-pointer"
                >
                  <div className="relative w-full h-[350px] md:h-[400px] overflow-hidden">
                    {/* Background - image if provided, otherwise a nice gradient */}
                    {category.backgroundImage ? (
                      <div
                        className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105"
                        style={{
                          backgroundImage: `url('${category.backgroundImage}')`,
                        }}
                      >
                        {/* Subtle overlay on image */}
                        <div className="absolute inset-0 bg-black/30"></div>
                      </div>
                    ) : (
                      <div className="absolute inset-0 bg-gradient-to-r from-gray-900 via-gray-800 to-gray-700 transition-transform duration-700 group-hover:scale-105" />
                    )}

                    {/* Text Panel - Dark background like carousel arrows */}
                    <div
                      className={`absolute top-0 bottom-0 ${textPosition === 'right'
                        ? 'right-0 rtl:left-0 rtl:right-auto w-full md:w-1/3'
                        : 'left-0 rtl:right-0 rtl:left-auto w-full md:w-1/3'
                        } flex items-center z-10`}
                    >
                      {/* Dark background similar to carousel arrows */}
                      <div className="w-7/12 h-full bg-gray-900/10 backdrop-blur-sm flex items-center">
                        <div className="px-6 md:px-8 py-8 max-w-[85%] flex flex-col justify-center">
                          {/* Category Name */}
                          <h2 className="text-xl md:text-2xl font-bold text-white mb-3 md:mb-4 uppercase tracking-tight">
                            {(language === 'ar' && category.name_ar) ? category.name_ar : category.name}
                          </h2>

                          {/* Description */}
                          <p className="text-xs md:text-sm text-gray-200 mb-6 md:mb-8 leading-relaxed line-clamp-6 md:line-clamp-none">
                            {(language === 'ar' && category.description_ar) ? category.description_ar : category.description}
                          </p>

                          {/* Explore Button - styled like image */}
                          <div className="flex justify-start">
                            <span className="inline-block bg-black text-white px-4 md:px-6 py-2 md:py-2.5 text-xs md:text-sm font-bold hover:bg-gray-900 transition-colors uppercase tracking-wide rounded-full">
                              {t('home.categories.explore')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              )
            })}
          </div>
        </div>

        <div className="w-full space-y-8 md:space-y-12">
          {/* Additional Categories Grid (all remaining categories) */}
          {moreCategories.length > 0 && (
            <div className="bg-white pt-16 pb-0">
              <div className="container mx-auto px-4 lg:px-12">
                <h2 className="text-3xl font-bold mb-12 text-center text-gray-900">{t('home.moreCategories.title')}</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 md:gap-8 lg:gap-10">
                  {moreCategories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/products?category=${category.slug}`}
                      className="group flex flex-col items-center"
                    >
                      {/* TV Icon with Category Name */}
                      <div className="mb-3 transition-all group-hover:scale-105">
                        {/* TV Frame */}
                        <div className="relative w-20 h-14 md:w-24 md:h-16 border-2 rounded-sm border-gray-800 bg-white group-hover:border-primary transition-colors">
                          {/* TV Screen with Category Name */}
                          <div className="absolute inset-1 rounded-sm flex items-center justify-center bg-gray-50 group-hover:bg-primary/10 transition-colors">
                            <span className="text-xs md:text-sm font-bold text-center px-1 text-gray-800 group-hover:text-primary transition-colors line-clamp-2">
                              {(language === 'ar' && category.name_ar) ? category.name_ar : category.name}
                            </span>
                          </div>
                        </div>
                        {/* TV Stand */}
                        <div className="flex justify-center">
                          <div className="w-6 h-1 md:w-8 md:h-1 bg-gray-800 group-hover:bg-primary transition-colors"></div>
                        </div>
                        <div className="flex justify-center">
                          <div className="w-10 h-1 md:w-12 md:h-1 bg-gray-800 group-hover:bg-primary transition-colors"></div>
                        </div>
                      </div>

                      {/* Category Name */}
                      <span className="text-sm md:text-base font-medium text-center text-gray-700 group-hover:text-primary transition-colors">
                        {(language === 'ar' && category.name_ar) ? category.name_ar : category.name}
                      </span>

                      {/* Product Count */}
                      <span className="text-xs text-gray-500 mt-1">
                        {category.count} {category.count === 1 ? t('products.product') : t('products.products')}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
