'use client'

import { useState, useRef, type MouseEvent, type TouchEvent } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Product } from '@/data/types'
import { motion } from 'framer-motion'

interface ProductCardProps {
  product: Product
}

export default function ProductCard({ product }: ProductCardProps) {
  // Extract available sizes from product specs (Screen Size entries)
  const extractSizes = () => {
    if (!product?.specs || product.specs.length === 0) {
      // Fallback to extracting from product name or default sizes
      const nameMatch = product.name.match(/\d{2}"/)
      return nameMatch ? [nameMatch[0]] : ['55"']
    }

    const sizeSet = new Set<string>()
    product.specs
      .filter((spec) => spec.key.toLowerCase().includes('screen size'))
      .forEach((spec) => {
        // Extract size number from value (e.g., "55\"" or "55 inches" -> "55\"")
        const match = spec.value.match(/(\d+)/)
        if (match) {
          sizeSet.add(`${match[1]}"`)
        }
      })

    const sizes = Array.from(sizeSet).sort((a, b) => parseInt(a) - parseInt(b))

    // If no sizes found in specs, fallback to name or default
    if (sizes.length === 0) {
      const nameMatch = product.name.match(/\d{2}"/)
      return nameMatch ? [nameMatch[0]] : ['55"']
    }

    return sizes
  }

  const SIZE_OPTIONS = extractSizes()
  const sizeMatch = product.name.match(/\d{2}"/)
  const initialSize = (sizeMatch && SIZE_OPTIONS.includes(sizeMatch[0]) && sizeMatch[0]) || SIZE_OPTIONS[0]

  const [currentImageIndex, setCurrentImageIndex] = useState(0)
  const [selectedSize, setSelectedSize] = useState<string>(initialSize)
  const imageContainerRef = useRef<HTMLDivElement>(null)
  const touchStartX = useRef<number>(0)
  const touchEndX = useRef<number>(0)

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (product.images.length <= 1) return

    const container = imageContainerRef.current
    if (!container) return

    const rect = container.getBoundingClientRect()
    const x = e.clientX - rect.left
    const percentage = x / rect.width

    const newIndex = Math.floor(percentage * product.images.length)
    const clampedIndex = Math.min(
      Math.max(newIndex, 0),
      product.images.length - 1
    )

    if (clampedIndex !== currentImageIndex) {
      setCurrentImageIndex(clampedIndex)
    }
  }

  const handleMouseLeave = () => {
    setCurrentImageIndex(0)
  }

  // Touch handlers for mobile swipe
  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0].clientX
  }

  const handleTouchMove = (e: TouchEvent<HTMLDivElement>) => {
    touchEndX.current = e.touches[0].clientX
  }

  const handleTouchEnd = () => {
    if (product.images.length <= 1) return

    const swipeDistance = touchStartX.current - touchEndX.current
    const minSwipeDistance = 50 // Minimum swipe distance to trigger change

    if (Math.abs(swipeDistance) > minSwipeDistance) {
      if (swipeDistance > 0) {
        // Swipe left - next image
        setCurrentImageIndex((prev) =>
          prev < product.images.length - 1 ? prev + 1 : 0
        )
      } else {
        // Swipe right - previous image
        setCurrentImageIndex((prev) =>
          prev > 0 ? prev - 1 : product.images.length - 1
        )
      }
    }
  }

  const handleSizeClick = (size: string, e: MouseEvent<HTMLButtonElement>) => {
    // Allow changing the selected size without navigating away.
    e.preventDefault()
    e.stopPropagation()
    setSelectedSize(size)
  }

  return (
    <Link href={`/products/${encodeURIComponent(product.slug)}`} className="block h-full">
      <motion.article
        className="group flex h-full flex-col items-center rounded-xl border border-gray-200 p-5 transition-all duration-300"
      >
        {/* TV Image */}
        <div
          ref={imageContainerRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="relative mb-4 w-full overflow-hidden bg-white touch-pan-y"
        >
          <div className="relative aspect-[4/3] w-full">
            {product.images.map((image, index) => (
              <div
                key={index}
                className={`absolute inset-0 transition-opacity duration-700 ${index === currentImageIndex ? 'opacity-100' : 'opacity-0'
                  }`}
              >
                <Image
                  src={image}
                  alt={`${product.name} ${index + 1}`}
                  fill
                  className="object-contain transition-transform duration-700 group-hover:scale-105"
                  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                  unoptimized
                />
              </div>
            ))}

            {/* Image index dots */}
            {product.images.length > 1 && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                {product.images.map((_, index) => (
                  <span
                    key={index}
                    className={`h-1.5 rounded-full transition-all duration-200 ${index === currentImageIndex
                      ? 'w-6 bg-black shadow-sm'
                      : 'w-2 bg-gray-300'
                      }`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Size boxes */}
        <div className="mb-4 flex flex-wrap justify-center gap-3">
          {SIZE_OPTIONS.map((size) => {
            const isSelected = size === selectedSize
            return (
              <button
                key={size}
                type="button"
                onClick={(e) => handleSizeClick(size, e)}
                className={`min-w-[56px] rounded-xl border px-4 py-1.5 text-sm font-semibold tracking-wide transition-all duration-200 ${isSelected
                  ? 'border-red-500 bg-white text-red-500'
                  : 'border-gray-300 bg-white text-gray-400 hover:border-red-500 hover:text-red-500'
                  }`}
              >
                {size}
              </button>
            )
          })}
        </div>

        {/* Product name */}
        <h3 className="mt-1 text-center text-base font-semibold tracking-wide text-gray-900 md:text-lg">
          {product.name}
        </h3>
      </motion.article>
    </Link>
  )
}


