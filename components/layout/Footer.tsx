'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useLanguage } from '@/contexts/LanguageContext'

export default function Footer() {
  const { t } = useLanguage()
  const [currentYear, setCurrentYear] = useState(2024)

  useEffect(() => {
    setCurrentYear(new Date().getFullYear())
  }, [])

  return (
    <footer className="mt-auto">
      {/* Dark Grey Navigation Bar */}
      <div className="bg-gray-700">
        <div className="w-full flex justify-center">
          <div className="w-full max-w-[95%] lg:max-w-[90%]">
            <div className="flex flex-wrap items-center justify-center md:justify-between py-2 text-sm">
              {/* Left side navigation links */}
              <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6 w-full md:w-auto">
                <Link href="/products" className="text-gray-400 hover:text-gray-300 transition-colors">
                  {t('nav.tvs')}
                </Link>
                <Link href="/where-to-buy" className="text-gray-400 hover:text-gray-300 transition-colors">
                  {t('nav.whereToBuy')}
                </Link>
                <Link href="/support" className="text-gray-400 hover:text-gray-300 transition-colors">
                  {t('nav.support')}
                </Link>
                <Link href="/contact" className="text-gray-400 hover:text-gray-300 transition-colors">
                  {t('nav.contact')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* White Section with Logo and Copyright */}
      <div className="bg-white">
        <div className="w-full flex justify-center">
          <div className="w-full max-w-[95%] lg:max-w-[90%]">
            <div className="flex flex-col md:flex-row items-center justify-center md:justify-between py-6 gap-4">
              {/* JVC Logo */}
              <Link href="/" className="flex items-center">
                <Image
                  src="/icons/logo.svg"
                  alt="JVC"
                  width={50}
                  height={25}
                  className="w-auto h-5 md:h-6 object-contain"
                  priority
                />
              </Link>

              {/* Copyright Text */}
              <p className="text-sm text-gray-900">
                {t('footer.copyright')} © JVC {currentYear}
              </p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}

