'use client'

import { useState, useEffect } from 'react'
import { getCategories } from '@/utils/api'
import { Category } from '@/data/types'
import { useLanguage } from '@/contexts/LanguageContext'

interface CategoryBannersProps {
  selectedCategory?: string
}

export default function CategoryBanners({ selectedCategory }: CategoryBannersProps) {
  const [categories, setCategories] = useState<Category[]>([])

  useEffect(() => {
    getCategories()
      .then((cats) => setCategories(cats.filter((cat) => cat.slug !== 'all')))
      .catch(() => setCategories([]))
  }, [])

  // Find the selected category or use "all tvs" image
  let bannerImage: string | undefined
  let categoryName: string = 'All TVs'
  let categoryDescription: string = ''
  const { language } = useLanguage()
  const isAr = language === 'ar'

  if (selectedCategory) {
    const selectedCat = categories.find((cat) => cat.slug === selectedCategory)
    if (selectedCat) {
      if (selectedCat.backgroundImage) {
        bannerImage = selectedCat.backgroundImage
      }
      categoryName = (isAr && selectedCat.name_ar) ? selectedCat.name_ar : selectedCat.name
      categoryDescription = (isAr && selectedCat.description_ar) ? selectedCat.description_ar : (selectedCat.description || '')
    }
  } else {
    // Show "all tvs" image when no category is selected
    bannerImage = 'images/all_tvs.png'
    categoryName = isAr ? 'جميع التلفزيونات' : 'All TVs'
    categoryDescription = isAr
      ? 'استمتع بأفضل تجربة مشاهدة مع تلفزيونات JVC'
      : 'Experience the best viewing with JVC TVs'
  }

  // Don't render anything if no banner image is available
  if (!bannerImage) {
    return null
  }

  return (
    <div className="w-full">
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[95%] lg:max-w-[90%]">
          <div className="relative w-full h-[150px] md:h-[180px] overflow-hidden">
            {/* Background Image */}
            <div
              className="absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: `url('${bannerImage}')`,
              }}
            >
              {/* Overlay */}
              <div className="absolute inset-0 bg-black/30"></div>
            </div>

            {/* Category Name */}
            <div className="absolute inset-0 flex flex-col justify-center ps-8 md:ps-12 z-10 max-w-[80%]">
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white uppercase tracking-tight">
                {categoryName}
              </h2>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

