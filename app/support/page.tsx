'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion } from 'framer-motion'
import { useLanguage } from '@/contexts/LanguageContext'
import { getProducts } from '@/utils/api'
import { Product } from '@/data/types'

export default function SupportPage() {
    const { t } = useLanguage()
    const [searchQuery, setSearchQuery] = useState('')
    const [searchResults, setSearchResults] = useState<Product[]>([])
    const [isSearching, setIsSearching] = useState(false)

    const handleSearch = async (e?: React.FormEvent) => {
        if (e) e.preventDefault()
        if (!searchQuery.trim()) {
            setSearchResults([])
            return
        }

        setIsSearching(true)
        try {
            // In a real scenario, we'd have a specific support search or broader search
            // For now, we reuse the product search
            const result = await getProducts(
                { search: searchQuery },
                { field: 'name', order: 'asc' },
                { page: 1, perPage: 5 }
            )
            setSearchResults(result.products)
        } catch (error) {
            console.error('Error searching products:', error)
        } finally {
            setIsSearching(false)
        }
    }

    // Optional: Auto-search as user types with debounce
    useEffect(() => {
        const timer = setTimeout(() => {
            if (searchQuery.length >= 2) {
                handleSearch()
            } else {
                setSearchResults([])
            }
        }, 500)
        return () => clearTimeout(timer)
    }, [searchQuery])

    return (
        <div className="w-full bg-white">
            {/* Banner Section - Matching Reference Design */}
            <div className="w-full flex justify-center">
                <div className="w-full max-w-[95%] lg:max-w-[90%]">
                    <div className="relative w-full h-[150px] md:h-[180px] overflow-hidden">
                        {/* Background Image */}
                        <Image
                            src="/images/support.jpg"
                            alt="Support"
                            fill
                            className="object-cover"
                            unoptimized
                        />
                        {/* Banner Overlay/Content */}
                        <div className="absolute inset-0 flex items-center justify-start ps-8 md:ps-12 z-10">
                            <h1 className="text-2xl md:text-3xl font-bold text-white uppercase tracking-tight">
                                {t('support.banner.title')}
                            </h1>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 lg:px-12 py-12">
                {/* Find Your Product Section */}
                <section className="mb-16">
                    <h2 className="text-2xl md:text-3xl font-bold text-red-600 text-center mb-6 font-display">
                        {t('support.search.title')}
                    </h2>

                    <form onSubmit={handleSearch} className="relative flex items-center border border-gray-200 rounded-lg overflow-hidden h-11 md:h-12 shadow-sm bg-white focus-within:ring-1 focus-within:ring-red-600 focus-within:border-red-600 transition-all">
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder={t('support.search.placeholder')}
                            className="w-full h-full px-5 text-base focus:outline-none"
                        />
                        <button
                            type="submit"
                            className="bg-[#eb3333] hover:bg-red-700 text-white h-full px-6 md:px-8 flex items-center justify-center transition-colors flex-shrink-0"
                        >
                            {isSearching ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                            ) : (
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                </svg>
                            )}
                        </button>
                    </form>

                    {/* Search Results */}
                    {searchResults.length > 0 && (
                        <div className="mt-4 border border-gray-200 rounded-md overflow-hidden bg-white shadow-xl">
                            {searchResults.map((product) => (
                                <Link
                                    key={product.id}
                                    href={`/products/${product.slug}`}
                                    className="flex items-center justify-between p-4 hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors group"
                                >
                                    <div className="flex items-center gap-4">
                                        <div className="relative w-16 h-12 flex-shrink-0">
                                            <Image
                                                src={product.images[0]}
                                                alt={product.name}
                                                fill
                                                className="object-contain"
                                                unoptimized
                                            />
                                        </div>
                                        <div>
                                            <h4 className="font-medium text-gray-900 group-hover:text-red-600 transition-colors">
                                                {product.name}
                                            </h4>
                                            <p className="text-xs text-gray-500">{product.sku}</p>
                                        </div>
                                    </div>
                                    <span className="text-sm font-bold text-red-600 hover:underline">Details</span>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Videos and Catalogues Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-16">
                    {/* Videos Section */}
                    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                        <div className="bg-gray-50 py-4 px-6 border-b border-gray-200 text-center">
                            <h3 className="text-xl font-bold text-red-600 font-display">
                                {t('support.videos.title')}
                            </h3>
                        </div>
                        <div className="p-6">
                            <Link
                                href="https://youtu.be/5yV87uDFWJM"
                                target="_blank"
                                className="flex items-center gap-4 group hover:bg-gray-50 p-2 rounded-lg transition-colors"
                            >
                                <div className="relative w-24 h-16 flex-shrink-0 bg-black rounded overflow-hidden">
                                    <Image
                                        src="https://img.youtube.com/vi/5yV87uDFWJM/mqdefault.jpg"
                                        alt="Video Thumbnail"
                                        fill
                                        className="object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                                        unoptimized
                                    />
                                    <div className="absolute inset-0 flex items-center justify-center">
                                        <div className="w-8 h-8 bg-red-600 rounded-full flex items-center justify-center text-white">
                                            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                                                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.333-5.89a1.5 1.5 0 000-2.538L6.3 2.841z" />
                                            </svg>
                                        </div>
                                    </div>
                                </div>
                                <p className="text-sm font-medium text-gray-800 group-hover:text-red-600 transition-colors">
                                    {t('support.videos.alexaTitle')}
                                </p>
                            </Link>
                        </div>
                    </div>

                    {/* Catalogues Section */}
                    <div className="border border-gray-200 rounded-lg overflow-hidden shadow-sm">
                        <div className="bg-gray-50 py-4 px-6 border-b border-gray-200 text-center">
                            <h3 className="text-xl font-bold text-red-600 font-display">
                                {t('support.catalogues.title')}
                            </h3>
                        </div>
                        <div className="p-6 flex items-center justify-center h-full min-h-[100px]">
                            <p className="text-gray-400 italic">No catalogues available.</p>
                        </div>
                    </div>
                </div>

                {/* Developer Credit Link */}
                <div className="text-center mt-8">
                    <Link
                        href="https://wa.me/201553919256"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-red-600 underline font-medium transition-colors text-sm"
                    >
                        {t('support.developer')}
                    </Link>
                </div>
            </div>
        </div>
    )
}
