'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { debounce } from '@/utils/search'
import { useFilterStore } from '@/store/filterStore'
import { useLanguage } from '@/contexts/LanguageContext'
import { getProducts } from '@/utils/api'

export default function SearchBar() {
  const { t } = useLanguage()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { setFilters } = useFilterStore()

  const [query, setQuery] = useState(searchParams.get('search') || '')
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Debounced search function
  const debouncedSearch = debounce((searchQuery: string) => {
    if (searchQuery.length < 2) {
      setSuggestions([])
      return
    }
    getProducts({ search: searchQuery }, { field: 'releaseDate', order: 'desc' }, { page: 1, perPage: 5 })
      .then((res) => setSuggestions(res.products.map((p) => p.name)))
      .catch(() => setSuggestions([]))
  }, 300)

  useEffect(() => {
    debouncedSearch(query)
  }, [query])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setShowSuggestions(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearch = (searchQuery: string) => {
    const params = new URLSearchParams(searchParams.toString())
    if (searchQuery) {
      params.set('search', searchQuery)
    } else {
      params.delete('search')
    }
    params.delete('page') // Reset to first page
    router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
    setShowSuggestions(false)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleSearch(query)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setShowSuggestions(false)
    }
  }

  const handleClearSearch = () => {
    setQuery('')
    setSuggestions([])
    setShowSuggestions(false)
    // Clear all filters including search and go back to All TVs
    setFilters({})
    router.push('/products')
  }

  const hasQuery = query.trim().length > 0

  return (
    <div ref={containerRef} className="relative w-full max-w-xs">
      <form onSubmit={handleSubmit} className="relative">
        <div className="flex items-center gap-2 rounded-full border border-gray-300 bg-white px-4 py-1.5 focus-within:ring-1 focus-within:ring-red-600 focus-within:border-red-600 transition-all shadow-sm">
          {/* Input */}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setShowSuggestions(true)
            }}
            onFocus={() => query.length >= 2 && setShowSuggestions(true)}
            onKeyDown={handleKeyDown}
            placeholder={t('search.placeholder')}
            className="h-6 w-full border-none bg-transparent text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
          />

          {/* Clear button */}
          {hasQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="flex h-4 w-4 items-center justify-center rounded-full bg-gray-200 text-gray-600 transition-colors hover:bg-gray-300 hover:text-gray-900 flex-shrink-0"
              aria-label={t('search.clear')}
            >
              <svg
                className="h-3 w-3"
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
          )}

          {/* Search icon on right */}
          <button type="submit" className="text-gray-400 hover:text-red-600 transition-colors flex-shrink-0">
            <svg
              className="h-5 w-5"
              fill="none"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </button>
        </div>
      </form>

      {/* Suggestions Dropdown */}
      {showSuggestions && suggestions.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-50 mt-2 max-h-64 overflow-y-auto rounded-2xl border border-gray-200 bg-white shadow-xl">
          {suggestions.map((suggestion, index) => (
            <button
              key={index}
              onClick={() => {
                setQuery(suggestion)
                handleSearch(suggestion)
              }}
              className="w-full px-4 py-2 text-start text-sm text-gray-800 transition-colors hover:bg-primary-lighter first:rounded-t-2xl last:rounded-b-2xl focus:outline-none focus:bg-primary-lighter"
            >
              {suggestion}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
