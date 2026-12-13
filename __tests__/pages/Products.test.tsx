import { render, screen, waitFor } from '@testing-library/react'
import ProductsPage from '@/app/products/page'

// Mock Next.js router and search params
jest.mock('next/navigation', () => ({
  useSearchParams: () => ({
    get: jest.fn(() => null),
    toString: jest.fn(() => ''),
  }),
  useRouter: () => ({
    push: jest.fn(),
  }),
}))

describe('ProductsPage', () => {
  it('renders products page with filters and grid', async () => {
    render(await ProductsPage())

    expect(screen.getByText('Products')).toBeInTheDocument()
  })
})

