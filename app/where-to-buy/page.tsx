'use client'

export const dynamic = 'force-dynamic'

import { motion } from 'framer-motion'
import Image from 'next/image'
import Breadcrumbs from '@/components/navigation/Breadcrumbs'
import { useLanguage } from '@/contexts/LanguageContext'

interface BranchLocation {
  id: string
  name: string
  address: string
  city: string
  phone: string
  email: string
  mapUrl: string
  mapEmbed: string
}

const branches: BranchLocation[] = [
  {
    id: '1',
    name: 'Jidhafs',
    address: 'Jidhafs',
    city: 'Kingdom of Bahrain',
    phone: '+973 1730 0066',
    email: 'info@showsatellite.net',
    mapUrl: 'https://maps.app.goo.gl/yYfMJk2VVcvBjtUE6',
    mapEmbed: 'https://www.google.com/maps?q=Jidhafs,+Kingdom+of+Bahrain&output=embed',
  },
  {
    id: '2',
    name: 'Nuwaidrat',
    address: 'Nuwaidrat',
    city: 'Kingdom of Bahrain',
    phone: '+973 1730 0088',
    email: 'info@showsatellite.net',
    mapUrl: 'https://maps.app.goo.gl/uJUBoUfXMJihFNid9',
    mapEmbed: 'https://www.google.com/maps?q=Nuwaidrat,+Kingdom+of+Bahrain&output=embed',
  },
  {
    id: '3',
    name: 'Banijamra',
    address: 'Banijamra',
    city: 'Kingdom of Bahrain',
    phone: '+973 1730 0077',
    email: 'info@showsatellite.net',
    mapUrl: 'https://maps.app.goo.gl/fKgAeLNRxUEk5yJy8',
    mapEmbed: 'https://www.google.com/maps?q=Banijamra,+Kingdom+of+Bahrain&output=embed',
  },
  {
    id: '4',
    name: 'Muharraq',
    address: 'Muharraq',
    city: 'Kingdom of Bahrain',
    phone: '+973 1712 2000',
    email: 'info@showsatellite.net',
    mapUrl: 'https://maps.app.goo.gl/hxzFUkeT2sDdM7xN8',
    mapEmbed: 'https://www.google.com/maps?q=Muharraq,+Kingdom+of+Bahrain&output=embed',
  },
]

export default function WhereToBuyPage() {
  const { t } = useLanguage()

  return (
    <div className="w-full">
      {/* Banner Section */}
      <div className="w-full flex justify-center">
        <div className="w-full max-w-[95%] lg:max-w-[90%]">
          <div className="relative w-full h-[150px] md:h-[180px] overflow-hidden">
            {/* Background Image */}
            <Image
              src="/images/where-to-buy.jpg"
              alt="Where to Buy"
              fill
              className="object-cover"
              unoptimized
            />
            {/* Text */}
            <div className="absolute inset-0 flex items-center justify-start ps-8 md:ps-12 z-10">
              <h1 className="text-2xl md:text-3xl font-bold text-white uppercase tracking-tight">
                {t('whereToBuy.title')}
              </h1>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 lg:px-12 py-12 md:py-16">


        {/* Branch Locations */}
        <section className="mb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4 font-display">
              {t('contact.branches.title')}
            </h2>
            <p className="text-gray-600 text-lg max-w-2xl mx-auto">
              {t('contact.branches.subtitle')}
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {branches.map((branch, index) => (
              <motion.div
                key={branch.id}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className="glass-card rounded-card overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300"
              >
                <div className="h-56 bg-gray-200 relative overflow-hidden">
                  <iframe
                    src={branch.mapEmbed}
                    width="100%"
                    height="100%"
                    style={{ border: 0 }}
                    allowFullScreen
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    title={`Map for ${branch.name}`}
                    className="w-full h-full"
                  ></iframe>
                </div>
                <div className="p-6 bg-white">
                  <h3 className="text-xl font-bold text-primary mb-4 font-display">
                    {branch.name}
                  </h3>
                  <div className="space-y-3 text-sm text-gray-700 mb-5">
                    <div className="flex items-start gap-2">
                      <svg className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <div>
                        <p className="font-medium">{branch.address}</p>
                        <p>{branch.city}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      <a
                        href={`tel:${branch.phone.replace(/\s/g, '')}`}
                        className="text-primary hover:text-primary-dark transition-colors font-medium"
                      >
                        {branch.phone}
                      </a>
                    </div>
                    <div className="flex items-center gap-2">
                      <svg className="w-5 h-5 text-primary flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <a
                        href={`mailto:${branch.email}`}
                        className="text-primary hover:text-primary-dark transition-colors font-medium"
                      >
                        {branch.email}
                      </a>
                    </div>
                  </div>
                  <a
                    href={branch.mapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-sm text-primary hover:text-primary-dark font-semibold transition-colors group"
                  >
                    {t('contact.branches.viewMap')}
                    <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </a>
                </div>
              </motion.div>
            ))}
          </div>
        </section>
      </div>

      {/* Shop Online Section - Matches Top Banner Layout */}
      <div className="w-full flex justify-center pb-8">
        <div className="w-full max-w-[95%] lg:max-w-[90%]">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="relative w-full h-[300px] md:h-[350px] overflow-hidden cursor-pointer group shadow-card hover:shadow-card-hover"
            onClick={() => window.open('https://order.showsatellite.net/', '_blank')}
          >
            {/* Background Image */}
            <Image
              src="/images/mega.jpg"
              alt="Shop Online"
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              unoptimized
            />
            {/* Red Overlay */}
            <div className="absolute inset-0 bg-red-600 opacity-40 transition-opacity duration-300 group-hover:opacity-50"></div>

            {/* Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white z-10">
              <h2 className="text-3xl md:text-5xl font-bold mb-4 font-display text-center px-4 drop-shadow-md">
                {t('whereToBuy.shopOnline')}
              </h2>
              <div className="w-24 h-1 bg-white mb-8 shadow-sm"></div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  window.open('https://order.showsatellite.net/', '_blank')
                }}
                className="bg-white text-red-600 px-10 py-3 rounded-lg font-bold text-lg hover:bg-gray-100 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-1"
              >
                {t('whereToBuy.visit')}
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
