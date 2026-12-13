'use client'

export const dynamic = 'force-dynamic'

import { useEffect, Suspense, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Image from 'next/image'
import { getProducts } from '@/utils/api'
import { Product } from '@/data/types'
import ProductGrid from '@/components/products/ProductGrid'
import { useLanguage } from '@/contexts/LanguageContext'
import { motion } from 'framer-motion'

function SearchResultsContent() {
    const { t } = useLanguage()
    const searchParams = useSearchParams()
    const query = searchParams.get('q') || ''
    const [products, setProducts] = useState<Product[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchResults = async () => {
            setLoading(true)
            try {
                const result = await getProducts({ search: query }, { field: 'releaseDate', order: 'desc' }, { page: 1, perPage: 100 })
                setProducts(result.products)
            } catch (error) {
                console.error('Error fetching search results:', error)
            } finally {
                setLoading(false)
            }
        }

        if (query) {
            fetchResults()
        } else {
            setProducts([])
            setLoading(false)
        }
    }, [query])

    return (
        <div className="w-full">
            {/* Banner Section */}
            <div className="w-full flex justify-center">
                <div className="w-full max-w-[95%] lg:max-w-[90%]">
                    <div className="relative w-full h-[150px] md:h-[180px] overflow-hidden">
                        {/* Background Image */}
                        <Image
                            src="/images/search.jpg"
                            alt="Search"
                            fill
                            className="object-cover"
                            unoptimized
                        />
                        {/* Text Overlay */}
                        <div className="absolute inset-0 flex flex-col items-start justify-center ps-8 md:ps-12 z-10 bg-black/10">
                            <h1 className="text-2xl md:text-3xl font-bold text-white uppercase tracking-tight mb-1">
                                {t('search.placeholder')}
                            </h1>
                            {query && (
                                <p className="text-white/90 text-sm md:text-base font-medium">
                                    {t('search.resultsFor')} <span className="text-white font-bold underline decoration-red-600 underline-offset-4">{query}</span>
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 lg:px-12 py-12 md:py-16">
                {loading ? (
                    <div className="text-center py-12">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                        <p className="mt-4 text-gray-600">{t('products.loading')}</p>
                    </div>
                ) : (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ duration: 0.5 }}
                    >
                        {products.length > 0 ? (
                            <ProductGrid products={products} />
                        ) : (
                            <div className="text-center py-20 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                                <h2 className="text-xl font-semibold text-gray-900 mb-2">{t('search.noResults')}</h2>
                                <p className="text-gray-500">{query ? `"${query}"` : ""}</p>
                            </div>
                        )}
                    </motion.div>
                )}
            </div>
        </div>
    )
}

export default function SearchPage() {
    return (
        <Suspense
            fallback={
                <div className="container mx-auto px-4 py-8">
                    <div className="text-center py-12">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                        <p className="mt-4 text-gray-600">Loading...</p>
                    </div>
                </div>
            }
        >
            <SearchResultsContent />
        </Suspense>
    )
}
