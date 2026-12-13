import { render, screen } from '@testing-library/react'
import ProductCard from '@/components/products/ProductCard'
import { Product } from '@/data/types'

const mockProduct: Product = {
  id: 'p-001',
  sku: 'JVC-55QX',
  name: 'JVC 55" OLED X-Series',
  slug: 'jvc-55-oled-x-series',
  brand: 'JVC',
  category: 'OLED',
  images: ['https://via.placeholder.com/800x450?text=JVC+55+OLED+1'],
  shortDescription: '55-inch OLED with HDR and smart features.',
  description: 'Full product description here.',
  specs: [
    { key: 'Screen Size', value: '55"' },
    { key: 'Resolution', value: '4K UHD' },
  ],
  tags: ['oled', '4k', 'smart-tv'],
  price: 899,
  releaseDate: '2024-10-01',
  rating: 4.6,
}

describe('ProductCard', () => {
  it('renders product information correctly', () => {
    render(<ProductCard product={mockProduct} />)

    expect(screen.getByText(mockProduct.name)).toBeInTheDocument()
    expect(screen.getByText(mockProduct.brand)).toBeInTheDocument()
    expect(screen.getByText(mockProduct.shortDescription)).toBeInTheDocument()
    expect(screen.getByText('$899')).toBeInTheDocument()
  })

  it('displays rating when available', () => {
    render(<ProductCard product={mockProduct} />)

    expect(screen.getByText('4.6')).toBeInTheDocument()
  })

  it('displays key specifications', () => {
    render(<ProductCard product={mockProduct} />)

    expect(screen.getByText('55"')).toBeInTheDocument()
    expect(screen.getByText('4K UHD')).toBeInTheDocument()
  })

  it('displays product tags', () => {
    render(<ProductCard product={mockProduct} />)

    expect(screen.getByText('oled')).toBeInTheDocument()
    expect(screen.getByText('4k')).toBeInTheDocument()
  })
})

