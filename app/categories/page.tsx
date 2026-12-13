'use client'

export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { getCategories } from '@/utils/api'
import Breadcrumbs from '@/components/navigation/Breadcrumbs'
import { useLanguage } from '@/contexts/LanguageContext'

export default function CategoriesPage() {
  const { t } = useLanguage()
  const [categories, setCategories] = useState<any[]>([])

  useEffect(() => {
    getCategories().then(setCategories).catch(() => setCategories([]))
  }, [])

  return (
    <div className="container mx-auto px-4 py-8">


      <h1 className="text-3xl font-bold mb-8">{t('categories.title')}</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories.map((category) => (
          <Link key={category.id} href={`/products?category=${category.slug}`}>
            <div className="glass-card rounded-card p-8 hover:shadow-card-hover transition-shadow h-full">
              <h2 className="text-2xl font-bold mb-3 text-primary">
                {category.name}
              </h2>
              {category.description && (
                <p className="text-gray-600 mb-4">{category.description}</p>
              )}
              <div className="text-sm text-gray-500">
                {category.count} {category.count === 1 ? t('categories.product') : t('categories.products')}
              </div>
              <div className="mt-4 text-primary font-medium">
                {t('categories.viewProducts')} →
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}

