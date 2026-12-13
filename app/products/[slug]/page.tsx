'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Image from 'next/image'
import { getProductBySlug, getRelatedProducts } from '@/utils/api'
import { Product } from '@/data/types'
import Breadcrumbs from '@/components/navigation/Breadcrumbs'
import ImageModal from '@/components/products/ImageModal'
import ProductGrid from '@/components/products/ProductGrid'
import ProductFeatures from '@/components/products/ProductFeatures'
import Link from 'next/link'
import { useLanguage } from '@/contexts/LanguageContext'

export default function ProductDetailPage() {
  const { t, language } = useLanguage()
  const params = useParams()
  const router = useRouter()
  const slug = params.slug as string

  const [product, setProduct] = useState<Product | null>(null)
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [selectedSize, setSelectedSize] = useState<string>('')

  // Deduplicate images to prevent showing duplicate thumbnails
  const uniqueImages = product ? Array.from(new Set(product.images)) : []

  // Extract available sizes from product specs (Screen Size entries)
  const extractSizes = () => {
    if (!product?.specs) return ['43"', '50"', '55"', '65"', '75"']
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
    return sizes.length > 0 ? sizes : ['43"', '50"', '55"', '65"', '75"']
  }
  const SIZE_OPTIONS = extractSizes()

  const translateSpecKey = (key: string) => {
    const normalized = key
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')

    const translated = t(`specKeys.${normalized}`)
    return translated === `specKeys.${normalized}` ? key : translated
  }

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true)
      try {
        // Decode the slug from URL
        const decodedSlug = decodeURIComponent(slug)
        const productData = await getProductBySlug(decodedSlug)
        if (!productData) {
          router.push('/404')
          return
        }
        // Deduplicate images before setting product
        const uniqueImagesData = Array.from(new Set(productData.images))
        const productWithUniqueImages = { ...productData, images: uniqueImagesData }
        setProduct(productWithUniqueImages)
        // Reset selected image index when product changes
        setSelectedImageIndex(0)

        const related = await getRelatedProducts(productData.id, 3)
        setRelatedProducts(related)

        // Extract available sizes from specs (deduplicate)
        const sizeSet = new Set<string>()
        productData.specs
          ?.filter((spec) => spec.key.toLowerCase().includes('screen size'))
          .forEach((spec) => {
            const match = spec.value.match(/(\d+)/)
            if (match) {
              sizeSet.add(`${match[1]}"`)
            }
          })
        const sizes = Array.from(sizeSet).sort((a, b) => parseInt(a) - parseInt(b))

        // Extract default size from product name or use first available size
        const sizeMatch = productData.name.match(/(\d{2})"/)
        if (sizeMatch && sizes.includes(sizeMatch[0])) {
          setSelectedSize(sizeMatch[0])
        } else if (sizes.length > 0) {
          setSelectedSize(sizes[0])
        } else {
          setSelectedSize('55"') // fallback
        }
      } catch (error) {
        console.error('Error fetching product:', error)
        router.push('/404')
      } finally {
        setLoading(false)
      }
    }

    if (slug) {
      fetchProduct()
    }
  }, [slug, router])

  const handleImageClick = (index: number) => {
    setSelectedImageIndex(index)
    setIsModalOpen(true)
  }

  const handleNextImage = () => {
    if (uniqueImages.length > 0) {
      setSelectedImageIndex((prev) =>
        prev < uniqueImages.length - 1 ? prev + 1 : 0
      )
    }
  }

  const handlePreviousImage = () => {
    if (uniqueImages.length > 0) {
      setSelectedImageIndex((prev) =>
        prev > 0 ? prev - 1 : uniqueImages.length - 1
      )
    }
  }

  // Extract model number from product name or SKU
  const getModelNumber = () => {
    if (product?.sku) return product.sku
    // Try to extract model-like pattern from name (e.g., "LT-43VGQ8200" or "JVC 55" QLED Pro" -> extract model)
    const modelMatch = product?.name.match(/([A-Z]{2,}-?\d+[A-Z0-9]+)/i)
    if (modelMatch) return modelMatch[1]
    // Fallback: use first part of name
    return product?.name.split(' ').slice(0, 2).join(' ') || ''
  }

  // Extract product type from categories/tags
  const getProductType = () => {
    if (!product) return ''
    const types: string[] = []

    // Check categories
    if (product.categories && product.categories.length > 0) {
      product.categories.forEach(catObj => {
        const cat = catObj.slug
        const upperCat = cat.toUpperCase()
        if (upperCat.includes('UHD') || upperCat.includes('4K')) types.push('UHD')
        if (upperCat.includes('QLED')) types.push('QLED')
        if (upperCat.includes('OLED')) types.push('OLED')
        if (upperCat.includes('LED')) types.push('LED')
      })
    } else if (product.category) {
      const upperCat = product.category.toUpperCase()
      if (upperCat.includes('UHD') || upperCat.includes('4K')) types.push('UHD')
      if (upperCat.includes('QLED')) types.push('QLED')
      if (upperCat.includes('OLED')) types.push('OLED')
      if (upperCat.includes('LED')) types.push('LED')
    }

    // Check tags
    product.tags.forEach(tag => {
      const upperTag = tag.toUpperCase()
      if (upperTag.includes('QLED') && !types.includes('QLED')) types.push('QLED')
      if (upperTag.includes('OLED') && !types.includes('OLED')) types.push('OLED')
      if (upperTag.includes('GOOGLE') || upperTag.includes('ANDROID')) {
        if (!types.includes('Google TV')) types.push('Google TV')
      }
    })

    // Check specs for Smart Platform
    const smartPlatform = product.specs.find(spec =>
      spec.key.toLowerCase().includes('smart platform') ||
      spec.key.toLowerCase().includes('operating system')
    )
    if (smartPlatform) {
      const platform = smartPlatform.value
      if (platform.toLowerCase().includes('google')) {
        if (!types.includes('Google TV')) types.push('Google TV')
      }
    }

    return types.length > 0 ? types.join(', ') : 'TVs'
  }

  // Extract key specifications for bulleted list
  const getKeySpecs = () => {
    if (!product) return []
    const keySpecs: string[] = []

    // Resolution
    const resolution = product.specs.find(spec =>
      spec.key.toLowerCase().includes('resolution')
    )
    if (resolution) {
      const resValue = resolution.value.toUpperCase()
      if (resValue.includes('4K') || resValue.includes('3840')) {
        keySpecs.push('4K ULTRA HD (3840X2160)')
      } else {
        keySpecs.push(resolution.value.toUpperCase())
      }
    }

    // HDMI & USB Ports
    const hdmi = product.specs.find(spec =>
      spec.key.toLowerCase().includes('hdmi')
    )
    const usb = product.specs.find(spec =>
      spec.key.toLowerCase().includes('usb')
    )
    if (hdmi && usb) {
      keySpecs.push(`${hdmi.value} HDMI & ${usb.value} USB`)
    } else if (hdmi) {
      keySpecs.push(`${hdmi.value} HDMI`)
    } else if (usb) {
      keySpecs.push(`${usb.value} USB`)
    }

    // Display Type + Smart Platform
    const displayType = product.specs.find(spec =>
      spec.key.toLowerCase().includes('display type')
    )
    const smartPlatform = product.specs.find(spec =>
      spec.key.toLowerCase().includes('smart platform') ||
      spec.key.toLowerCase().includes('operating system')
    )
    if (displayType || smartPlatform) {
      let displayText = ''
      if (displayType) displayText = displayType.value.toUpperCase()
      if (smartPlatform) {
        const platform = smartPlatform.value
        if (platform.toLowerCase().includes('google')) {
          displayText = displayText ? `${displayText} Google TV` : 'Google TV'
        }
      }
      if (displayText) keySpecs.push(displayText)
    }

    // HDR
    const hdr = product.specs.find(spec =>
      spec.key.toLowerCase().includes('hdr')
    )
    if (hdr) {
      let hdrText = hdr.value.toUpperCase()
      if (hdrText.includes('DOLBY VISION') && hdrText.includes('HDR10')) {
        keySpecs.push('Dolby Vision HDR & HDR10+')
      } else if (hdrText.includes('DOLBY VISION')) {
        keySpecs.push('Dolby Vision HDR')
      } else if (hdrText.includes('HDR10')) {
        keySpecs.push('HDR10+')
      } else {
        keySpecs.push(hdrText)
      }
    }

    // MEMC (Motion Enhancement)
    const memc = product.specs.find(spec =>
      spec.key.toLowerCase().includes('memc') ||
      spec.key.toLowerCase().includes('motion') ||
      spec.key.toLowerCase().includes('refresh rate')
    )
    if (memc && (memc.key.toLowerCase().includes('memc') || memc.value.toLowerCase().includes('memc'))) {
      keySpecs.push('MEMC')
    }

    return keySpecs
  }

  const handleThumbnailScroll = (direction: 'up' | 'down') => {
    if (uniqueImages.length <= 1) return
    if (direction === 'down') {
      setSelectedImageIndex((prev) =>
        prev < uniqueImages.length - 1 ? prev + 1 : 0
      )
    } else {
      setSelectedImageIndex((prev) =>
        prev > 0 ? prev - 1 : uniqueImages.length - 1
      )
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          <p className="mt-4 text-gray-600">{t('product.loading')}</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return null
  }

  const modelNumber = getModelNumber()
  const productType = getProductType()
  const keySpecs = getKeySpecs()

  return (
    <div className="w-full bg-white">
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[95%] lg:max-w-[90%] py-8">
          {/* Breadcrumbs */}
          <div className="px-4 lg:px-12 mb-4">
            {(() => {
              const isAr = language === 'ar'
              const primaryCat = product.categories?.[0]
              const items: any[] = [
                { label: isAr ? 'الرئيسية' : 'Home', href: '/' },
                { label: isAr ? 'المنتجات' : 'Products', href: '/products' },
              ]
              if (primaryCat) {
                items.push({
                  label: (isAr && primaryCat.name_ar) ? primaryCat.name_ar : primaryCat.name,
                  href: `/products?category=${primaryCat.slug}`
                })
              }
              items.push({ label: modelNumber })
              return <Breadcrumbs items={items} />
            })()}
          </div>

          {/* Main Product Display Section */}
          <div className="flex flex-col lg:flex-row items-start gap-6 mb-12 mt-8 lg:ml-12">
            {/* Thumbnail Gallery - Left/Top on mobile */}
            {uniqueImages.length > 1 && (
              <div className="flex-shrink-0 lg:w-20 w-full mb-4 lg:mb-0">
                <div className="flex flex-row lg:flex-col items-center gap-2 overflow-x-auto overflow-y-hidden scrollbar-hide pb-2 lg:pb-0">
                  {/* Prev Arrow (Left/Up) */}
                  <button
                    onClick={() => handleThumbnailScroll('up')}
                    className="p-1 text-gray-600 hover:text-gray-900 transition-colors flex-shrink-0"
                    aria-label="Previous image"
                  >
                    <svg
                      className="w-5 h-5 lg:rotate-0 -rotate-90"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                    </svg>
                  </button>

                  {/* Thumbnails */}
                  <div className="flex flex-row lg:flex-col gap-2 max-h-none lg:max-h-[500px] overflow-visible">
                    {uniqueImages.map((image, index) => (
                      <button
                        key={`${image}-${index}`}
                        onClick={() => {
                          setSelectedImageIndex(index)
                        }}
                        className={`relative w-16 h-12 lg:h-16 flex-shrink-0 rounded-lg overflow-hidden border-2 transition-all cursor-zoom-in ${selectedImageIndex === index
                          ? 'border-red-600'
                          : 'border-gray-300 hover:border-gray-400'
                          }`}
                      >
                        <Image
                          src={image}
                          alt={`${product.name} ${index + 1}`}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      </button>
                    ))}
                  </div>

                  {/* Next Arrow (Right/Down) */}
                  <button
                    onClick={() => handleThumbnailScroll('down')}
                    className="p-1 text-gray-600 hover:text-gray-900 transition-colors flex-shrink-0"
                    aria-label="Next image"
                  >
                    <svg
                      className="w-5 h-5 lg:rotate-0 -rotate-90"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </div>
              </div>
            )}

            {/* Main Image - Center */}
            {/* Specific width to control layout tightness */}
            <div className="flex-shrink-0 w-full lg:w-[450px] xl:w-[550px] flex items-start justify-center">
              <div
                className="relative w-full aspect-video rounded-lg overflow-hidden cursor-zoom-in"
                onClick={() => setIsModalOpen(true)}
              >
                <Image
                  src={uniqueImages[selectedImageIndex] || uniqueImages[0]}
                  alt={product.name}
                  fill
                  className="object-contain"
                  priority
                  unoptimized
                />
              </div>
            </div>

            {/* Product Info - Right */}
            <div className="flex-shrink-0 lg:w-[400px]">
              {/* Product Name - Smaller */}
              <h1 className="text-2xl font-bold mb-2 text-gray-900">
                {modelNumber}
              </h1>

              {(() => {
                const categories = product.categories && product.categories.length > 0
                  ? product.categories
                  : []
                const isAr = t('dir') === 'rtl' || language === 'ar'
                const formattedCategories = categories.map(catObj => {
                  if (typeof catObj === 'string') return catObj // fallback
                  if (isAr && catObj.name_ar) return catObj.name_ar
                  const cat = catObj.slug
                  const catUpper = cat.toUpperCase()
                  if (catUpper.includes('UHD') || catUpper.includes('4K')) return 'UHD TVs'
                  if (catUpper.includes('QLED')) return 'QLED TVs'
                  if (catUpper.includes('OLED')) return 'OLED TVs'
                  if (catUpper.includes('LED')) return 'LED TVs'
                  return catObj.name || cat.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ')
                })
                return formattedCategories.length > 0 && (
                  <p className="text-sm text-gray-600 mb-2">
                    {formattedCategories.join(', ')}
                  </p>
                )
              })()}

              {/* Features - Bulleted List with "-" */}
              {product.features && product.features.length > 0 && (
                <ul className="space-y-1 mb-4 text-gray-700">
                  {product.features.map((feature: any, index: number) => {
                    const isAr = t('dir') === 'rtl' || language === 'ar'
                    const featureName = (isAr && feature.name_ar) ? feature.name_ar : (typeof feature === 'string' ? feature : feature.name)
                    return (
                      <li key={index} className="text-sm flex items-start">
                        <span className="mr-2 text-gray-400">•</span>
                        <span>{featureName}</span>
                      </li>
                    )
                  })}
                </ul>
              )}

              {/* Horizontal Line */}
              <hr className="border-gray-200 mb-4" />

              {/* Size Options */}
              <div className="flex flex-wrap gap-2 mb-4">
                {SIZE_OPTIONS.map((size) => {
                  const isSelected = size === selectedSize
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[50px] rounded border px-3 py-1.5 text-xs font-semibold transition-all ${isSelected
                        ? 'border-red-600 bg-white text-red-600'
                        : 'border-gray-300 bg-white text-gray-700 hover:border-gray-400'
                        }`}
                    >
                      {size}
                    </button>
                  )
                })}
              </div>

              {/* Horizontal Line before description */}
              <hr className="border-gray-200 mb-3" />

              {/* Description - Small text */}
              {product.description && (
                <p className="text-xs text-gray-600 leading-relaxed">
                  {product.description}
                </p>
              )}
            </div>
          </div>

          {/* Features and Specifications Tabs */}
          <div className="mb-12">
            <ProductFeatures product={product} />
          </div>

          {/* Image Grid - 4 columns, 2 rows */}
          <div className="w-full h-[300px] md:h-[350px] mb-0 grid grid-cols-4 grid-rows-2 border border-gray-300">
            <div className="relative w-full h-full overflow-hidden border-r border-b border-gray-300 bg-white">
              <Image
                src="/images/net.jpg"
                alt="Net"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden border-r border-b border-gray-300 bg-white">
              <Image
                src="/images/super.jpg"
                alt="Super"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden border-r border-b border-gray-300 bg-white">
              <Image
                src="/images/feature-3-424492.jpg"
                alt="Feature 3"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden border-b border-gray-300 bg-white">
              <Image
                src="/images/feature-33-268852.jpg"
                alt="Feature 33"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden border-r border-gray-300 bg-white">
              <Image
                src="/images/feature-10-346877.jpg"
                alt="Feature 10"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden border-r border-gray-300 bg-white">
              <Image
                src="/images/feature-11-192481.jpg"
                alt="Feature 11"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden border-r border-gray-300 bg-white">
              <Image
                src="/images/feature-32-963288.jpg"
                alt="Feature 32"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
            <div className="relative w-full h-full overflow-hidden bg-white">
              <Image
                src="/images/feature-36-979503.jpg"
                alt="Feature 36"
                fill
                className="object-contain scale-75"
                unoptimized
              />
            </div>
          </div>

          {/* Related Products */}
          {relatedProducts.length > 0 && (
            <div className="mb-12">
              <h2 className="text-2xl font-bold mb-6">{t('product.relatedProducts')}</h2>
              <ProductGrid products={relatedProducts.slice(0, 3)} />
            </div>
          )}

          {/* Where to Buy Section */}
          <div className="relative w-full h-[300px] md:h-[350px] overflow-hidden cursor-pointer group" onClick={() => router.push('/where-to-buy')}>
            {/* Background Image */}
            <Image
              src="/images/map.jpg"
              alt="Where to Buy"
              fill
              className="object-cover"
              unoptimized
            />
            {/* Red Overlay with low opacity */}
            <div className="absolute inset-0 bg-red-600 opacity-40"></div>
            {/* Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10">
              <h2 className="text-4xl md:text-5xl font-bold mb-2">{t('whereToBuy.title')}</h2>
              <div className="w-32 md:w-40 h-0.5 bg-white mb-4"></div>
              <p className="text-xl md:text-2xl mb-6">{t('whereToBuy.findStore')}</p>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  router.push('/where-to-buy')
                }}
                className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                {t('whereToBuy.seeLocations')}
              </button>
            </div>
          </div>

          {/* Image Modal */}
          <ImageModal
            images={uniqueImages}
            currentIndex={selectedImageIndex}
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onNext={handleNextImage}
            onPrevious={handlePreviousImage}
          />
        </div>
      </div>
    </div>
  )
}
