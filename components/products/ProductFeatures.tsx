'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Product } from '@/data/types'
import { getFeatureByName, Feature } from '@/data/features'
import { useLanguage } from '@/contexts/LanguageContext'

interface ProductFeaturesProps {
  product: Product
}

export default function ProductFeatures({ product }: ProductFeaturesProps) {
  const { t, language } = useLanguage()
  const [activeTab, setActiveTab] = useState<'features' | 'specifications'>('features')

  // Extract features from product
  const getProductFeatures = (): any[] => {
    const features: any[] = []
    const addedFeatureNames = new Set<string>()

    // Helper to add feature if not already added
    const addFeature = (feature: any | null) => {
      if (feature && !addedFeatureNames.has(feature.name)) {
        features.push(feature)
        addedFeatureNames.add(feature.name)
      }
    }

    const isAr = language === 'ar'

    // Strictly check for dynamic features array
    if (product.features && product.features.length > 0) {
      product.features.forEach((f: any) => {
        if (typeof f === 'object' && f !== null && f.name) {
          // Dynamic feature object from DB
          const name = (isAr && f.name_ar) ? f.name_ar : f.name
          const description = (isAr && f.description_ar) ? f.description_ar : (f.description || '')

          addFeature({
            name,
            image: f.image_url || f.image || '/images/placeholder.jpg',
            description
          })
        } else if (typeof f === 'string') {
          // Legacy string feature (if any still exist)
          const feature = getFeatureByName(f)
          addFeature(feature)
        }
      })
    }

    return features
  }

  const features = getProductFeatures()
  const translateSpecKey = (key: string) => {
    const normalized = key
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')

    const translated = t(`specKeys.${normalized}`)
    return translated === `specKeys.${normalized}` ? key : translated
  }

  return (
    <div className="w-full">
      {/* Tab Navigation */}
      <div className="flex flex-col items-center mb-8">
        <div className="w-full border-t border-gray-300"></div>
        <div className="flex justify-center">
          <button
            onClick={() => setActiveTab('features')}
            className={`px-6 py-3 text-sm font-semibold uppercase tracking-wide transition-all ${activeTab === 'features'
              ? 'bg-gray-800 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
          >
            {t('product.features')}
          </button>
          <button
            onClick={() => setActiveTab('specifications')}
            className={`px-6 py-3 text-sm font-semibold uppercase tracking-wide transition-all ${activeTab === 'specifications'
              ? 'bg-gray-800 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
          >
            {t('product.specifications')}
          </button>
        </div>
        <div className="w-full border-b border-gray-300"></div>
      </div>

      {/* Features Tab Content */}
      {activeTab === 'features' && (
        <div className="space-y-0">
          {features.length > 0 ? (
            features.map((feature, index) => {
              const isEven = index % 2 === 0
              return (
                <div
                  key={feature.name}
                  className={`flex flex-col ${isEven ? 'lg:flex-row' : 'lg:flex-row-reverse'
                    } gap-8 lg:gap-12 mb-16 last:mb-0`}
                >
                  {/* Image Section */}
                  <div className="flex-1">
                    <div className="relative w-full h-[280px] md:h-[340px] lg:h-[380px] overflow-hidden bg-gray-100 mb-4">
                      <Image
                        src={feature.image}
                        alt={feature.name}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    </div>
                  </div>

                  {/* Text Section */}
                  <div className="flex-1 flex flex-col justify-start">
                    <div className="bg-gray-200 py-3 px-4 mb-4 md:mb-6">
                      <h3 className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-900">
                        {feature.name}
                      </h3>
                    </div>
                    <p className="text-gray-700 leading-relaxed text-sm md:text-base lg:text-lg px-0 lg:px-4">
                      {feature.description}
                    </p>
                  </div>
                </div>
              )
            })
          ) : (
            <div className="text-center py-12 text-gray-500">
              <p>No features available for this product.</p>
            </div>
          )}
        </div>
      )}

      {/* Specifications Tab Content */}
      {activeTab === 'specifications' && (() => {
        // Deduplicate specs - group screen sizes together, keep others unique by key+value
        const seenKeys = new Set<string>()
        const screenSizes: string[] = []
        const otherSpecs: Array<{ key: string; value: string }> = []

        product.specs.forEach((spec) => {
          const keyLower = spec.key.toLowerCase()
          if (keyLower.includes('screen size')) {
            // Collect unique screen sizes
            if (!screenSizes.includes(spec.value)) {
              screenSizes.push(spec.value)
            }
          } else {
            // For other specs, use key+value as unique identifier
            const uniqueKey = `${spec.key}:${spec.value}`
            if (!seenKeys.has(uniqueKey)) {
              seenKeys.add(uniqueKey)
              otherSpecs.push(spec)
            }
          }
        })

        // Combine screen sizes (if any) with other specs
        const allSpecs: Array<{ key: string; value: string }> = []
        if (screenSizes.length > 0) {
          // Sort screen sizes numerically and combine them
          const sortedSizes = screenSizes
            .map(size => {
              const match = size.match(/(\d+)/)
              return match ? { num: parseInt(match[1]), original: size } : null
            })
            .filter((s): s is { num: number; original: string } => s !== null)
            .sort((a, b) => a.num - b.num)
            .map(s => s.original)
          allSpecs.push({ key: 'Screen Size', value: sortedSizes.join(', ') })
        }
        allSpecs.push(...otherSpecs)

        return (
          <div className="bg-gray-50">
            <table className="w-full">
              <tbody>
                {allSpecs.map((spec, index) => (
                  <tr
                    key={`${spec.key}-${spec.value}-${index}`}
                    className="border-b border-gray-200"
                  >
                    <td className="px-6 py-4 font-semibold text-gray-700 border-r border-gray-300 w-1/2">
                      {translateSpecKey(spec.key)}
                    </td>
                    <td className="px-6 py-4 text-gray-600 w-1/2">
                      {spec.value}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })()}
    </div>
  )
}

