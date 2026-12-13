# Project Structure

This document outlines the complete file structure of the JVC Product Catalog project.

```
jvc-product-catalog/
├── app/                          # Next.js 14 App Router
│   ├── layout.tsx               # Root layout with Header/Footer
│   ├── page.tsx                 # Home page
│   ├── globals.css              # Global styles and Tailwind imports
│   ├── not-found.tsx            # 404 page
│   ├── products/
│   │   ├── page.tsx            # Products listing page
│   │   └── [slug]/
│   │       └── page.tsx        # Product detail page
│   ├── categories/
│   │   └── page.tsx            # Categories listing page
│   ├── contact/
│   │   └── page.tsx            # Contact page
│   └── admin/
│       └── page.tsx            # Admin panel (CRUD operations)
│
├── components/                   # React components
│   ├── layout/
│   │   ├── Header.tsx          # Site header with nav, search, lang selector
│   │   ├── Footer.tsx          # Site footer
│   │   └── LanguageSelector.tsx # Language selector component
│   ├── products/
│   │   ├── ProductCard.tsx     # Product card component
│   │   ├── ProductGrid.tsx     # Product grid layout
│   │   ├── ProductFilters.tsx  # Filter sidebar component
│   │   ├── FilterChips.tsx     # Active filter chips
│   │   └── ImageModal.tsx      # Image lightbox/modal
│   ├── search/
│   │   └── SearchBar.tsx       # Search bar with suggestions
│   ├── pagination/
│   │   └── Pagination.tsx      # Pagination component
│   ├── sort/
│   │   └── SortDropdown.tsx    # Sort dropdown
│   └── navigation/
│       └── Breadcrumbs.tsx     # Breadcrumb navigation
│
├── data/                        # Dummy data
│   ├── types.ts                # TypeScript interfaces
│   ├── products.ts             # 32 product definitions
│   ├── categories.ts           # Category data
│   ├── brands.ts               # Brand data
│   └── index.ts                # Data exports
│
├── utils/                       # Utility functions
│   ├── api.ts                  # API simulation functions
│   ├── search.ts               # Search utilities (debounce, highlight)
│   └── urlParams.ts            # URL parameter parsing/building
│
├── store/                       # State management (Zustand)
│   └── filterStore.ts          # Filter and sort state
│
├── backend-stubs/               # Backend API stubs
│   ├── README.md               # API contract documentation
│   └── api/
│       ├── products.ts         # Product API stubs
│       └── categories.ts       # Category API stubs
│
├── db/                          # Database schema
│   ├── schema.sql              # PostgreSQL schema
│   └── sample-data.sql         # Sample data inserts
│
├── __tests__/                   # Test files
│   ├── components/
│   │   └── ProductCard.test.tsx
│   └── pages/
│       └── Products.test.tsx
│
├── package.json                 # Dependencies and scripts
├── tsconfig.json                # TypeScript configuration
├── tailwind.config.ts           # TailwindCSS configuration
├── next.config.js               # Next.js configuration
├── postcss.config.js            # PostCSS configuration
├── jest.config.js               # Jest configuration
├── jest.setup.js                # Jest setup
├── .eslintrc.json               # ESLint configuration
├── .prettierrc                  # Prettier configuration
├── .prettierignore              # Prettier ignore rules
├── .gitignore                   # Git ignore rules
├── README.md                    # Project documentation
└── PROJECT_STRUCTURE.md         # This file
```

## Key Files

### Entry Points
- `app/layout.tsx` - Root layout wrapping all pages
- `app/page.tsx` - Home page entry point

### Core Pages
- `app/products/page.tsx` - Product listing with filters
- `app/products/[slug]/page.tsx` - Product detail page
- `app/categories/page.tsx` - Category listing
- `app/contact/page.tsx` - Contact form
- `app/admin/page.tsx` - Admin panel (protected)

### Data Layer
- `data/products.ts` - 32 dummy products
- `utils/api.ts` - API simulation functions (replace with real API calls)

### State Management
- `store/filterStore.ts` - Zustand store for filters and sorting

### Styling
- `app/globals.css` - Global styles and Tailwind directives
- `tailwind.config.ts` - Tailwind theme configuration (blue theme)

### Configuration
- `package.json` - All dependencies listed
- `tsconfig.json` - TypeScript paths and compiler options
- `next.config.js` - Next.js image domain configuration

