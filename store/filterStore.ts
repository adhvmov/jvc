import { create } from 'zustand'
import { ProductFilters, ProductSort } from '@/utils/api'

interface FilterState {
  filters: ProductFilters
  sort: ProductSort | null
  setFilters: (filters: Partial<ProductFilters>) => void
  resetFilters: () => void
  setSort: (sort: ProductSort | null) => void
}

const defaultFilters: ProductFilters = {}
const defaultSort: ProductSort = { field: 'releaseDate', order: 'desc' }

export const useFilterStore = create<FilterState>((set) => ({
  filters: defaultFilters,
  sort: defaultSort,
  setFilters: (newFilters) =>
    set((state) => {
      // If newFilters is empty object or explicitly clearing, reset to defaults
      if (Object.keys(newFilters).length === 0 || newFilters === {}) {
        return { filters: defaultFilters }
      }
      // Merge new filters, but remove properties that are explicitly set to undefined
      const updatedFilters: ProductFilters = { ...state.filters }
      Object.keys(newFilters).forEach((key) => {
        const filterKey = key as keyof ProductFilters
        if (newFilters[filterKey] === undefined) {
          delete updatedFilters[filterKey]
        } else {
          updatedFilters[filterKey] = newFilters[filterKey]
        }
      })
      return { filters: updatedFilters }
    }),
  resetFilters: () => set({ filters: defaultFilters }),
  setSort: (sort) => set({ sort }),
}))

