'use client'

import { useState } from 'react'
import { useFilterStore } from '@/store/filterStore'
import { ProductSort } from '@/utils/api'
import { useLanguage } from '@/contexts/LanguageContext'

export default function SortDropdown() {
  const { t } = useLanguage()
  const { sort, setSort } = useFilterStore()
  const [isOpen, setIsOpen] = useState(false)

  const sortOptions: { value: ProductSort; labelKey: string }[] = [
    { value: { field: 'releaseDate', order: 'desc' }, labelKey: 'products.sort.newest' },
    { value: { field: 'releaseDate', order: 'asc' }, labelKey: 'products.sort.oldest' },
    { value: { field: 'name', order: 'asc' }, labelKey: 'products.sort.nameAsc' },
    { value: { field: 'name', order: 'desc' }, labelKey: 'products.sort.nameDesc' },
    { value: { field: 'price', order: 'asc' }, labelKey: 'products.sort.priceLow' },
    { value: { field: 'price', order: 'desc' }, labelKey: 'products.sort.priceHigh' },
  ]

  const currentSort = sort || sortOptions[0].value
  const currentLabelKey =
    sortOptions.find(
      (opt) =>
        opt.value.field === currentSort.field &&
        opt.value.order === currentSort.order
    )?.labelKey || 'products.sort.newest'

  const handleSortChange = (newSort: ProductSort) => {
    setSort(newSort)
    setIsOpen(false)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-1 md:space-x-2 rtl:space-x-reverse px-2 md:px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 max-w-[140px] md:max-w-none"
        aria-label={t('products.sort.title')}
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        <span className="text-sm font-medium text-gray-700 truncate">
          <span className="hidden md:inline">{t('products.sort.title')}: </span>
          {t(currentLabelKey)}
        </span>
        <svg
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 rtl:left-0 rtl:right-auto mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-20">
            {sortOptions.map((option) => (
              <button
                key={`${option.value.field}-${option.value.order}`}
                onClick={() => handleSortChange(option.value)}
                className={`w-full text-left rtl:text-right px-4 py-2 hover:bg-primary-lighter transition-colors first:rounded-t-lg last:rounded-b-lg focus:outline-none focus:bg-primary-lighter ${currentSort.field === option.value.field &&
                    currentSort.order === option.value.order
                    ? 'bg-primary-lighter text-primary font-medium'
                    : 'text-gray-700'
                  }`}
              >
                {t(option.labelKey)}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

