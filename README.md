# JVC Product Catalog

A modern, full-featured product catalog frontend built with Next.js 14, TypeScript, and TailwindCSS. This project replicates the structure and UX of a product catalog site similar to jvctv.eu, featuring a beautiful blue-themed design, comprehensive filtering, search, and admin functionality.

## Features

- 🎨 **Modern Blue Theme**: Beautiful, responsive design with glassmorphism effects
- 🔍 **Advanced Search & Filtering**: Client-side search with debouncing, filters by category, brand, tags, price, and screen size
- 📱 **Fully Responsive**: Mobile-first design that works on all devices
- 🛍️ **Product Management**: Admin panel with CRUD operations (localStorage-based for demo)
- 🎯 **TypeScript**: Fully typed for better development experience
- ⚡ **Fast Performance**: Optimized with Next.js 14 App Router
- ♿ **Accessible**: Semantic HTML and ARIA attributes throughout

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: TailwindCSS
- **State Management**: Zustand
- **Animations**: Framer Motion
- **Testing**: Jest + React Testing Library

## Getting Started

### Prerequisites

- Node.js 18+ and npm/yarn/pnpm

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd jvc-product-catalog
```

2. Install dependencies:
```bash
npm install
```

3. Run the development server:
```bash
npm run dev
```

4. Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
├── app/                    # Next.js App Router pages
│   ├── page.tsx           # Home page
│   ├── products/          # Products listing and detail pages
│   ├── categories/        # Categories page
│   ├── contact/           # Contact page
│   ├── admin/             # Admin panel
│   └── layout.tsx         # Root layout
├── components/            # Reusable React components
│   ├── layout/           # Header, Footer
│   ├── products/         # ProductCard, ProductGrid, Filters, etc.
│   ├── search/           # SearchBar component
│   ├── pagination/       # Pagination component
│   └── navigation/       # Breadcrumbs
├── data/                  # Dummy data files
│   ├── products.ts       # 30+ product definitions
│   ├── categories.ts     # Category definitions
│   └── brands.ts         # Brand definitions
├── utils/                 # Utility functions
│   ├── api.ts            # API simulation functions
│   ├── search.ts         # Search utilities
│   └── urlParams.ts      # URL parameter utilities
├── store/                 # Zustand stores
│   └── filterStore.ts    # Filter state management
├── backend-stubs/         # Backend API stubs and contracts
├── db/                    # Database schema and sample data
└── __tests__/            # Test files
```

## Pages

### Home Page (`/`)
- Hero section with gradient background
- Featured categories grid
- Featured products showcase

### Products Page (`/products`)
- Product grid with filtering sidebar
- Search functionality
- Sort and pagination
- URL-based filter persistence

### Product Detail Page (`/products/[slug]`)
- Large image gallery with lightbox
- Detailed specifications table
- Full product description
- Related products section

### Categories Page (`/categories`)
- List of all product categories
- Category descriptions and product counts

### Contact Page (`/contact`)
- Contact form
- Contact information

### Admin Panel (`/admin`)
- Product CRUD operations
- Protected by admin key (dummy authentication)
- LocalStorage persistence

**Admin Key**: `jvc-admin-key-2024` (shown on login page for demo purposes)

## Dummy Data

The project includes 32 dummy products across 3 categories (OLED, QLED, LED) with:
- Product names, descriptions, and specifications
- Placeholder images
- Prices, ratings, and release dates
- Tags and metadata

All data is stored in `data/products.ts`, `data/categories.ts`, and `data/brands.ts`.

## Switching to Real Backend

To integrate with a real backend API:

1. **Update API Functions**: Modify `utils/api.ts` to make actual HTTP requests instead of reading from local data:
   ```typescript
   // Replace this:
   import { products } from '@/data'
   
   // With this:
   const response = await fetch('/api/products')
   const data = await response.json()
   ```

2. **Backend API Contract**: Follow the API contract defined in `backend-stubs/README.md`:
   - `GET /api/products` - List products with filters
   - `GET /api/products/:slug` - Get single product
   - `GET /api/categories` - List categories
   - `GET /api/brands` - List brands
   - `POST /api/admin/products` - Create/update product
   - `DELETE /api/admin/products/:id` - Delete product

3. **Database Setup**: Use the schema in `db/schema.sql`:
   ```bash
   psql -U your_user -d your_database -f db/schema.sql
   psql -U your_user -d your_database -f db/sample-data.sql
   ```

4. **Environment Variables**: Configure `.env.local` with API endpoint (port 4000):
   ```
   NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
   NODE_ENV=production
   ```

5. **Remove Dummy Data**: Once backend is connected, you can remove direct imports from `data/` folder in `utils/api.ts`.

## Production Deployment

### Building for Production

1. **Build the Next.js frontend**:
   ```bash
   npm run build:prod
   ```

2. **Configure environment files**:
   - Copy `.env.production` to `.env.local` and update values
   - Copy `server/.env.production` to `server/.env` and update database credentials

3. **Start production servers**:
   ```bash
   # Start API server on port 4000
   npm run start:api
   
   # In another terminal, start Next.js on port 3000
   npm run start
   
   # Or run both together
   npm run start:all
   ```

### Production Environment Variables

**Frontend (.env.local)**:
```
NEXT_PUBLIC_API_BASE_URL=http://your-domain:4000
NODE_ENV=production
```

**Backend (server/.env)**:
```
PORT=4000
DATABASE_URL=postgresql://user:password@hostname:5432/database
JWT_SECRET=your_secure_jwt_secret_here
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_secure_password_here
```

## Admin Panel Usage

1. Navigate to `/admin`
2. Enter the admin key: `jvc-admin-key-2024`
3. View, create, edit, or delete products
4. Changes are saved to localStorage (for demo purposes)

**Note**: In production, admin operations should be authenticated via JWT tokens or session-based authentication, and data should be persisted to a real database.

## Filtering & Search

### Available Filters:
- **Category**: OLED, QLED, LED
- **Brand**: JVC
- **Screen Size**: Filter by inches (32", 43", 50", etc.)
- **Price Range**: Min and max price
- **Tags**: Multi-select tags (oled, 4k, smart-tv, gaming, etc.)
- **Search**: Full-text search across name, brand, description, and tags

### URL Parameters:
Filters are synced with URL query parameters for shareable links:
- `?category=oled,qled`
- `?brand=jvc`
- `?tags=4k,smart-tv`
- `?minPrice=500&maxPrice=1500`
- `?screenSize=55,65`
- `?search=OLED`
- `?sortField=price&sortOrder=asc`
- `?page=2&perPage=24`

## Styling

### Color Palette:
- Primary Blue: `#0B69FF`
- Primary Dark: `#003A8C`
- Primary Light: `#60A5FA`
- Primary Lighter: `#DBEAFE`

### Custom Tailwind Classes:
- `.glass-card` - Glassmorphism effect
- `.btn-primary` - Primary button style
- `.btn-secondary` - Secondary button style
- `.input-field` - Form input style

See `tailwind.config.ts` for full theme configuration.

## Testing

Run tests:
```bash
npm test
```

Run tests in watch mode:
```bash
npm run test:watch
```

## Building for Production

```bash
npm run build
npm start
```

## Linting

```bash
npm run lint
```

## Browser Support

- Chrome (latest)
- Firefox (latest)
- Safari (latest)
- Edge (latest)

## Future Enhancements

- [ ] Real backend API integration
- [ ] User authentication and accounts
- [ ] Shopping cart functionality
- [ ] Wishlist feature
- [ ] Product reviews and ratings
- [ ] Image upload for admin panel
- [ ] Advanced analytics
- [ ] Multi-language support (i18n)

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is provided as-is for demonstration purposes.

## Notes

- All product images use placeholder URLs (via.placeholder.com). Replace with actual image URLs in production.
- Admin panel uses localStorage for persistence in this demo. Replace with real database operations in production.
- The backend stubs in `backend-stubs/` are provided as a reference for API contract. Implement actual backend using the provided schema in `db/schema.sql`.

