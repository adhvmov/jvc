'use client'

import { useState, useEffect } from 'react'
import Image from 'next/image'
import { motion, AnimatePresence } from 'framer-motion'
import { useLanguage } from '@/contexts/LanguageContext'

export default function HeroCarousel() {
  const { t } = useLanguage()
  const [currentSlide, setCurrentSlide] = useState(0)
  const [isAutoPlaying, setIsAutoPlaying] = useState(true)

  const carouselImages = [
    '/images/caursel1.jpg',
    '/images/caursel2.jpg',
    '/images/caursel3.jpg',
    '/images/caursel4.jpg',
  ]

  // Auto-play carousel
  useEffect(() => {
    if (!isAutoPlaying) return

    const interval = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % carouselImages.length)
    }, 10000) // Change slide every 10 seconds

    return () => clearInterval(interval)
  }, [isAutoPlaying, carouselImages.length])

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev + 1) % carouselImages.length)
    setIsAutoPlaying(false)
    setTimeout(() => setIsAutoPlaying(true), 10000)
  }

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev - 1 + carouselImages.length) % carouselImages.length)
    setIsAutoPlaying(false)
    setTimeout(() => setIsAutoPlaying(true), 10000)
  }

  return (
    <section className="relative w-full flex justify-center pb-4">
      {/* Mobile: fixed height like category cards (350px), Desktop: aspect ratio for full image */}
      <div className="relative w-full max-w-[95%] lg:max-w-[90%] h-[350px] md:h-[400px] lg:aspect-[2.5/1] lg:h-auto overflow-hidden">
        <AnimatePresence mode="wait">
          {carouselImages.map((image, index) => {
            if (index !== currentSlide) return null

            return (
              <motion.div
                key={index}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.8 }}
                className="absolute inset-0"
              >
                {/* Mobile: object-cover (crop allowed), Desktop: object-fill (full image) */}
                <Image
                  src={image}
                  alt={`Carousel slide ${index + 1}`}
                  fill
                  className="object-cover lg:object-fill"
                  priority={index === 0}
                  unoptimized
                />
              </motion.div>
            )
          })}
        </AnimatePresence>

        {/* Navigation Arrows */}
        <button
          onClick={prevSlide}
          className="absolute left-2 rtl:right-2 rtl:left-auto top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-gray-900/70 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gray-900/90 transition-colors text-white"
          aria-label={t('common.previous')}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          onClick={nextSlide}
          className="absolute right-2 rtl:left-2 rtl:right-auto top-1/2 -translate-y-1/2 z-20 w-8 h-8 bg-gray-900/70 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-gray-900/90 transition-colors text-white"
          aria-label={t('common.next')}
        >
          <svg
            className="w-4 h-4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  )
}

