'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import { Product } from '@/data/types'
import Breadcrumbs from '@/components/navigation/Breadcrumbs'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getProducts } from '@/utils/api'

import {
  adminLogin,
  adminUpsertProduct,
  adminDeleteProduct,
  fetchBrands,
  fetchCategories,
  adminUpsertBrand,
  adminDeleteBrand,
  adminUpsertCategory,
  adminDeleteCategory,
  fetchMessages,
  adminDeleteMessage,
  ContactMessage,
  uploadImage,
  fetchFacets,
  adminReorderCategories,
  fetchFeatures,
  adminUpsertFeature,
  adminDeleteFeature,
} from '@/utils/adminApi'
import { Feature } from '@/data/types'
import MediaLibraryModal from '@/components/admin/MediaLibraryModal'

// DND Kit Imports
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'

export default function AdminPage() {
  const router = useRouter()
  const [token, setToken] = useState<string | null>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [authError, setAuthError] = useState<string | null>(null)
  const isAuthenticated = Boolean(token)

  const [categories, setCategories] = useState<
    { id: string; slug: string; name: string; name_ar?: string; description?: string | null; description_ar?: string | null; backgroundImage?: string }[]
  >([])
  const [brands, setBrands] = useState<
    { id: string; slug: string; name: string; name_ar?: string; description?: string | null; description_ar?: string | null }[]
  >([])
  const [features, setFeatures] = useState<Feature[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [formData, setFormData] = useState<Partial<Product>>({
    name: '',
    slug: '',
    brand: '',
    categories: [],
    images: [],
    shortDescription: '',
    description: '',
    specs: [],
    tags: [],
    features: [],
    price: undefined,
    releaseDate: new Date().toISOString().split('T')[0],
    rating: undefined,
  })
  // State for "yes icon" strategy inputs
  const [imageInput, setImageInput] = useState({ url: '', file: null as File | null, inputType: 'url' as 'url' | 'file' })
  const [sizeInput, setSizeInput] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [availableTags, setAvailableTags] = useState<string[]>([])
  const [formError, setFormError] = useState<string | null>(null)

  // Media Library State
  const [isMediaLibraryOpen, setIsMediaLibraryOpen] = useState(false)
  const [mediaTarget, setMediaTarget] = useState<{
    type: 'product_images' | 'category_bg' | 'brand_logo', // brand_logo for future use or generic
    callback?: (url: string) => void
  } | null>(null)

  const [featureForm, setFeatureForm] = useState({
    name: '',
    name_ar: '',
    description: '',
    description_ar: '',
    image_url: '',
  })

  const [categoryForm, setCategoryForm] = useState({
    name: '',
    name_ar: '',
    slug: '',
    description: '',
    description_ar: '',
    backgroundImage: '',
  })
  const [brandForm, setBrandForm] = useState({
    name: '',
    name_ar: '',
    slug: '',
    description: '',
    description_ar: '',
  })
  const [metaMessage, setMetaMessage] = useState<string | null>(null)
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null)
  const [editingFeatureId, setEditingFeatureId] = useState<string | number | null>(null)

  // Sensors for DND
  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  // Don't auto-restore token - user must login manually every time
  // Token is only set after successful login via handleLogin
  // Clear any existing token on mount to ensure fresh login is required
  // Don't auto-restore token - user must login manually every time they visit /admin
  // Token is only set after successful login via handleLogin
  // Clear any existing token on mount to ensure fresh login is required
  useEffect(() => {
    localStorage.removeItem('admin_token')
    setToken(null)
  }, [])

  // Load all data sequentially when authenticated to avoid connection pool exhaustion
  useEffect(() => {
    if (!token) return

    const loadAllData = async () => {
      try {
        // Load categories first (needed for dropdowns)
        const cats = await fetchCategories()
        setCategories(
          cats.map((c) => ({
            id: c.id,
            slug: c.slug,
            name: c.name,
            name_ar: c.name_ar,
            description: c.description,
            description_ar: c.description_ar,
            backgroundImage: c.backgroundImage,
          }))
        )

        // Small delay to allow connection to close
        await new Promise(resolve => setTimeout(resolve, 100))

        // Load brands
        const brs = await fetchBrands()
        setBrands(
          brs.map((b) => ({
            id: b.id,
            slug: b.slug,
            name: b.name,
            name_ar: b.name_ar,
            description: b.description,
            description_ar: b.description_ar,
          }))
        )

        // Small delay
        await new Promise(resolve => setTimeout(resolve, 100))

        // Load products
        const res = await getProducts({}, { field: 'releaseDate', order: 'desc' }, { page: 1, perPage: 100 })
        setProducts(res.products)

        // Small delay
        await new Promise(resolve => setTimeout(resolve, 100))

        // Load messages
        const msgs = await fetchMessages(token)
        setMessages(msgs)

        // Load features
        const ftrs = await fetchFeatures()
        setFeatures(ftrs)

        // Load facets for tags
        const facets = await fetchFacets()
        setAvailableTags(facets.tags || [])

        // Set form defaults
        setFormData((prev) => ({
          ...prev,
          category: prev.category || cats?.[0]?.slug || '',
          brand: prev.brand || brs?.[0]?.slug || '',
        }))
      } catch (e) {
        console.error('Error loading admin data:', e)
      }
    }

    loadAllData()

    // Refresh messages count every 30 seconds (but not all data to avoid connection issues)
    const interval = setInterval(async () => {
      if (token) {
        try {
          const msgs = await fetchMessages(token)
          setMessages(msgs)
        } catch (e) {
          console.error('Error refreshing messages:', e)
        }
      }
    }, 30000)

    return () => clearInterval(interval)
  }, [token])

  // Load categories + brands on mount (before login, for form defaults)
  useEffect(() => {
    if (token) return // Skip if already logged in (will be loaded in the other effect)

    const load = async () => {
      try {
        // Load sequentially to avoid connection issues
        const cats = await fetchCategories()
        setCategories(
          cats.map((c) => ({
            id: c.id,
            slug: c.slug,
            name: c.name,
            name_ar: c.name_ar,
            description: c.description,
            description_ar: c.description_ar,
            backgroundImage: c.backgroundImage,
          }))
        )

        await new Promise(resolve => setTimeout(resolve, 100))

        const brs = await fetchBrands()
        setBrands(
          brs.map((b) => ({
            id: b.id,
            slug: b.slug,
            name: b.name,
            name_ar: b.name_ar,
            description: b.description,
            description_ar: b.description_ar,
          }))
        )

        const ftrs = await fetchFeatures()
        setFeatures(ftrs)
      } catch (e) {
        console.error(e)
      }
    }
    load()
  }, [])

  const handleLogin = async () => {
    if (!username || !password) {
      setAuthError('Please enter both username and password')
      return
    }
    setAuthError(null)
    try {
      const res = await adminLogin(username, password)
      setToken(res.token)
      localStorage.setItem('admin_token', res.token)
      // Clear password after successful login
      setPassword('')
    } catch (e) {
      setAuthError('Invalid username or password')
      // Clear password on error for security
      setPassword('')
    }
  }

  const handleLogout = () => {
    setToken(null)
    localStorage.removeItem('admin_token')
  }

  // Admin list will be loaded from DB later (after you add products)

  const handleCreate = () => {
    setEditingProduct(null)
    setFormError(null)
    setFormData({
      name: '',
      slug: '',
      brand: brands?.[0]?.slug || '',
      categories: categories?.[0] ? [categories[0] as any] : [],
      images: [],
      shortDescription: '',
      description: '',
      specs: [],
      tags: [],
      features: [],
      price: undefined,
      releaseDate: new Date().toISOString().split('T')[0],
      rating: undefined,
    })
    setImageInput({ url: '', file: null, inputType: 'url' })
    setSizeInput('')
    setTagInput('')
    setIsFormOpen(true)
  }

  const handleEdit = (product: Product) => {
    setFormError(null)
    setEditingProduct(product)
    // Handle backward compatibility: convert single category to categories array
    const categoriesArray = product.categories && product.categories.length > 0
      ? product.categories
      : (product.category ? [product.category] : [])
    setFormData({
      name: product.name || '',
      slug: product.slug || '',
      brand: product.brand || '',
      categories: categoriesArray,
      images: product.images || [],
      shortDescription: product.shortDescription || '',
      description: product.description || '',
      specs: product.specs || [],
      tags: product.tags || [],
      features: product.features || [],
      price: product.price,
      releaseDate: product.releaseDate || new Date().toISOString().split('T')[0],
      rating: product.rating,
    })
    setImageInput({ url: '', file: null, inputType: 'url' })
    setSizeInput('')
    setTagInput('')
    setIsFormOpen(true)
  }

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this product?')) {
      if (!token) return
      adminDeleteProduct(token, id)
        .then(() => setProducts((prev) => prev.filter((p) => p.id !== id)))
        .catch((e) => {
          console.error(e)
          alert('Failed to delete product')
        })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)

    const categoriesArray = formData.categories && formData.categories.length > 0
      ? formData.categories
      : []

    // Auto-generate slug if empty
    const finalSlug = formData.slug?.trim() || (formData.name ? slugify(formData.name) : '')

    if (!formData.name || !finalSlug || !formData.brand || categoriesArray.length === 0) {
      setFormError('Name, slug, brand, and at least one category are required.')
      return
    }

    if (!token) return
    try {
      // Build payload without category field, only send categories array
      const { category, ...formDataWithoutCategory } = formData
      const payload = {
        ...(editingProduct ? { id: editingProduct.id } : {}),
        ...formDataWithoutCategory,
        slug: finalSlug, // Use the final slug (auto-generated if needed)
        categories: categoriesArray.map((cat: any) => typeof cat === 'string' ? cat : cat.slug),
        features: (formData.features || []).map((f: any) => typeof f === 'string' ? f : f.id),
      }
      const saved = await adminUpsertProduct(token, payload)
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === saved.id)
        return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
      })
    } catch (e: any) {
      console.error(e)
      const msg = typeof e?.message === 'string' ? e.message : 'Failed to save product'
      // Try to surface nicer messages for common backend errors
      if (msg.includes('Invalid brand')) {
        setFormError('Brand slug not found in DB. Please create the brand first.')
      } else if (msg.includes('Invalid category')) {
        setFormError('Category slug not found in DB. Please create the category first.')
      } else {
        setFormError(msg)
      }
      return
    }

    setIsFormOpen(false)
    setEditingProduct(null)
  }

  const handleAddSpec = () => {
    setFormData({
      ...formData,
      specs: [...(formData.specs || []), { key: '', value: '' }],
    })
  }

  const handleUpdateSpec = (index: number, field: 'key' | 'value', value: string) => {
    const newSpecs = [...(formData.specs || [])]
    newSpecs[index] = { ...newSpecs[index], [field]: value }
    setFormData({ ...formData, specs: newSpecs })
  }

  const handleRemoveSpec = (index: number) => {
    const newSpecs = formData.specs?.filter((_, i) => i !== index) || []
    setFormData({ ...formData, specs: newSpecs })
  }



  // Helper functions for "yes icon" strategy
  const openMediaLibrary = (type: 'product_images' | 'category_bg', callback?: (url: string) => void) => {
    setMediaTarget({ type, callback })
    setIsMediaLibraryOpen(true)
  }

  const handleMediaSelect = (url: string) => {
    if (!mediaTarget) return

    // If a callback was provided (e.g. for features or specific fields), use it first
    if (mediaTarget.callback) {
      mediaTarget.callback(url)
    } else if (mediaTarget.type === 'product_images') {
      // Default behavior for product images (adds to images array)
      if (!formData.images?.includes(url)) {
        setFormData(prev => ({ ...prev, images: [...(prev.images || []), url] }))
      }
    }

    setIsMediaLibraryOpen(false)
    setMediaTarget(null)
  }

  const handleAddImage = async () => {
    if (imageInput.inputType === 'url' && imageInput.url.trim()) {
      const url = imageInput.url.trim()
      if (!formData.images?.includes(url)) {
        setFormData({ ...formData, images: [...(formData.images || []), url] })
        setImageInput({ url: '', file: null, inputType: 'url' })
      }
    } else if (imageInput.inputType === 'file' && imageInput.file) {
      if (!token) {
        alert('Please login first')
        return
      }
      try {
        const url = await uploadImage(imageInput.file, token)
        if (!formData.images?.includes(url)) {
          setFormData({ ...formData, images: [...(formData.images || []), url] })
          setImageInput({ url: '', file: null, inputType: 'url' })
        }
      } catch (e: any) {
        console.error(e)
        alert('Upload failed: ' + (e.message || 'Unknown error'))
      }
    }
  }

  const handleRemoveImage = (index: number) => {
    const newImages = formData.images?.filter((_, i) => i !== index) || []
    setFormData({ ...formData, images: newImages })
  }

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setImageInput({ url: '', file, inputType: 'file' })
    }
  }

  const handleAddSize = () => {
    if (sizeInput.trim()) {
      const sizeValue = sizeInput.trim()
      // Extract number and format as "XX"
      const match = sizeValue.match(/(\d+)/)
      if (match) {
        const formattedSize = `${match[1]}"`
        // Check if this size already exists in specs
        const existingSizeSpecs = formData.specs?.filter(s =>
          s.key.toLowerCase().includes('screen size') && s.value === formattedSize
        ) || []
        if (existingSizeSpecs.length === 0) {
          // Keep all existing screen size specs and all other specs
          const existingScreenSizes = formData.specs?.filter(s =>
            s.key.toLowerCase().includes('screen size')
          ) || []
          const otherSpecs = formData.specs?.filter(s =>
            !s.key.toLowerCase().includes('screen size')
          ) || []
          // Add the new size to existing screen sizes, then combine with other specs
          setFormData({
            ...formData,
            specs: [...otherSpecs, ...existingScreenSizes, { key: 'Screen Size', value: formattedSize }],
          })
          setSizeInput('')
        }
      }
    }
  }

  const handleRemoveSize = (sizeValue: string) => {
    const newSpecs = formData.specs?.filter(s =>
      !(s.key.toLowerCase().includes('screen size') && s.value === sizeValue)
    ) || []
    setFormData({ ...formData, specs: newSpecs })
  }

  const handleAddTag = () => {
    if (tagInput.trim()) {
      const tag = tagInput.trim().toLowerCase()
      if (!formData.tags?.includes(tag)) {
        setFormData({ ...formData, tags: [...(formData.tags || []), tag] })
        setTagInput('')
      }
    }
  }

  const handleRemoveTag = (tag: string) => {
    const newTags = formData.tags?.filter(t => t !== tag) || []
    setFormData({ ...formData, tags: newTags })
  }

  const slugify = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')

  const handleSaveCategory = async () => {
    if (!token) return
    if (!categoryForm.name || !categoryForm.slug) {
      setMetaMessage('Category name and slug are required.')
      return
    }
    try {
      console.log('Saving category with form data:', categoryForm)
      const payload = editingCategoryId ? { ...categoryForm, id: editingCategoryId } : categoryForm
      const saved = await adminUpsertCategory(token, payload)
      setCategories((prev) => {
        const exists = prev.some((c) => c.id === saved.id)
        return exists
          ? prev.map((c) => (c.id === saved.id ? saved : c))
          : [...prev, saved]
      })
      setCategoryForm({ name: '', name_ar: '', slug: '', description: '', description_ar: '', backgroundImage: '' })
      setEditingCategoryId(null)
      setMetaMessage(editingCategoryId ? 'Category updated.' : 'Category saved.')
    } catch (e) {
      console.error(e)
      setMetaMessage('Failed to save category.')
    }
  }

  const handleEditCategory = (c: { id: string; name: string; name_ar?: string; slug: string; description?: string | null; description_ar?: string | null; backgroundImage?: string }) => {
    setEditingCategoryId(c.id)
    setCategoryForm({
      name: c.name,
      name_ar: c.name_ar || '',
      slug: c.slug,
      description: c.description || '',
      description_ar: c.description_ar || '',
      backgroundImage: c.backgroundImage || '',
    })
    setMetaMessage(null)
  }

  const handleCancelCategoryEdit = () => {
    setEditingCategoryId(null)
    setCategoryForm({ name: '', name_ar: '', slug: '', description: '', description_ar: '', backgroundImage: '' })
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event

    if (over && active.id !== over.id) {
      const oldIndex = categories.findIndex((c) => c.id === active.id)
      const newIndex = categories.findIndex((c) => c.id === over.id)

      const newCategories = arrayMove(categories, oldIndex, newIndex)
      setCategories(newCategories)

      if (!token) return

      try {
        const orders = newCategories.map((c, index) => ({
          id: c.id,
          display_order: index,
        }))
        await adminReorderCategories(token, orders)
        setMetaMessage('Order updated successfully.')
      } catch (e) {
        console.error('Failed to update category order:', e)
        setMetaMessage('Failed to save category order.')
      }
    }
  }

  const handleSaveBrand = async () => {
    if (!token) return
    if (!brandForm.name || !brandForm.slug) {
      setMetaMessage('Brand name and slug are required.')
      return
    }
    try {
      const payload = editingBrandId ? { ...brandForm, id: editingBrandId } : brandForm
      const saved = await adminUpsertBrand(token, payload)
      setBrands((prev) => {
        const exists = prev.some((b) => b.id === saved.id)
        return exists ? prev.map((b) => (b.id === saved.id ? saved : b)) : [...prev, saved]
      })
      setBrandForm({ name: '', name_ar: '', slug: '', description: '', description_ar: '' })
      setEditingBrandId(null)
      setMetaMessage(editingBrandId ? 'Brand updated.' : 'Brand saved.')
    } catch (e) {
      console.error(e)
      setMetaMessage('Failed to save brand.')
    }
  }

  const handleEditBrand = (b: { id: string; name: string; name_ar?: string; slug: string; description?: string | null; description_ar?: string | null }) => {
    setEditingBrandId(b.id)
    setBrandForm({
      name: b.name,
      name_ar: b.name_ar || '',
      slug: b.slug,
      description: b.description || '',
      description_ar: b.description_ar || '',
    })
    setMetaMessage(null)
  }

  const handleCancelBrandEdit = () => {
    setEditingBrandId(null)
    setBrandForm({ name: '', name_ar: '', slug: '', description: '', description_ar: '' })
  }

  const handleSaveFeature = async () => {
    if (!token) return
    if (!featureForm.name) {
      setMetaMessage('Feature name is required.')
      return
    }
    try {
      const payload = editingFeatureId ? { ...featureForm, id: editingFeatureId } : featureForm
      const saved = await adminUpsertFeature(token, payload)
      setFeatures((prev) => {
        const exists = prev.some((f) => String(f.id) === String(saved.id))
        return exists ? prev.map((f) => (String(f.id) === String(saved.id) ? saved : f)) : [...prev, saved]
      })
      setFeatureForm({ name: '', name_ar: '', description: '', description_ar: '', image_url: '' })
      setEditingFeatureId(null)
      setMetaMessage(editingFeatureId ? 'Feature updated.' : 'Feature saved.')
    } catch (e) {
      console.error(e)
      setMetaMessage('Failed to save feature.')
    }
  }

  const handleEditFeature = (f: Feature) => {
    setEditingFeatureId(f.id)
    setFeatureForm({
      name: f.name,
      name_ar: f.name_ar || '',
      description: f.description || '',
      description_ar: f.description_ar || '',
      image_url: f.image_url || '',
    })
    setMetaMessage(null)
  }

  const handleCancelFeatureEdit = () => {
    setEditingFeatureId(null)
    setFeatureForm({ name: '', name_ar: '', description: '', description_ar: '', image_url: '' })
  }

  if (!isAuthenticated) {
    return (
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-md mx-auto glass-card rounded-card p-8">
          <h1 className="text-2xl font-bold mb-4">Admin Login</h1>
          <p className="text-gray-600 mb-6">
            Login to access the admin panel.
          </p>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            className="input-field mb-3"
            autoComplete="username"
          />
          <div className="relative mb-4">
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="input-field pr-10"
              onKeyDown={(e) => e.key === 'Enter' && username && password && handleLogin()}
              autoComplete="current-password"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 focus:outline-none"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                </svg>
              ) : (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
              )}
            </button>
          </div>
          <button
            onClick={handleLogin}
            className="btn-primary w-full disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={!username || !password}
          >
            Login
          </button>
          {authError && (
            <p className="mt-4 text-sm text-red-600 text-center">{authError}</p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Admin Panel</h1>
        <div className="flex items-center space-x-4">
          <Link
            href="/admin/messages"
            className="relative btn-secondary inline-flex items-center gap-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
              />
            </svg>
            Messages
            {messages.filter((m) => !m.is_read).length > 0 && (
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full h-5 w-5 flex items-center justify-center">
                {messages.filter((m) => !m.is_read).length}
              </span>
            )}
          </Link>
          <Link
            href="/admin/admins"
            className="btn-secondary inline-flex items-center gap-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            Admins
          </Link>
          <button onClick={handleLogout} className="btn-secondary">
            Logout
          </button>
          <button onClick={handleCreate} className="btn-primary">
            + Add Product
          </button>
        </div>
      </div>

      {metaMessage && (
        <div className="mb-4 rounded-md bg-blue-50 px-4 py-3 text-sm text-blue-800">
          {metaMessage}
        </div>
      )}

      {isMediaLibraryOpen && token && (
        <MediaLibraryModal
          token={token}
          onSelect={handleMediaSelect}
          onClose={() => {
            setIsMediaLibraryOpen(false)
            setMediaTarget(null)
          }}
        />
      )}

      {/* Categories, Brands & Features setup */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">
        <div className="glass-card rounded-card p-4">
          <h2 className="text-lg font-semibold mb-2">Categories</h2>
          <p className="text-xs text-gray-500 mb-3">
            Add all TV categories here (e.g. OLED, QLED, LED). Slug should match what you want in
            the URL (like <code className="text-[10px]">oled</code>).
          </p>
          <div className="space-y-2 mb-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Name (EN)"
                value={categoryForm.name}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    name: e.target.value,
                    slug: categoryForm.slug || slugify(e.target.value),
                  })
                }
                className="input-field"
              />
              <input
                type="text"
                placeholder="Name (Arabic)"
                value={categoryForm.name_ar}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    name_ar: e.target.value,
                  })
                }
                className="input-field text-right"
                dir="rtl"
              />
            </div>
            <input
              type="text"
              placeholder="Slug (e.g. oled)"
              value={categoryForm.slug}
              onChange={(e) =>
                setCategoryForm({
                  ...categoryForm,
                  slug: slugify(e.target.value),
                })
              }
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Desc (EN)"
                value={categoryForm.description}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    description: e.target.value,
                  })
                }
                className="input-field"
              />
              <input
                type="text"
                placeholder="وصف (عربي)"
                value={categoryForm.description_ar}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    description_ar: e.target.value,
                  })
                }
                className="input-field text-right"
                dir="rtl"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Background image URL (optional)"
                value={categoryForm.backgroundImage}
                onChange={(e) =>
                  setCategoryForm({
                    ...categoryForm,
                    backgroundImage: e.target.value,
                  })
                }
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={() => openMediaLibrary('category_bg', (url) => setCategoryForm(prev => ({ ...prev, backgroundImage: url })))}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 whitespace-nowrap"
                title="Select from Media Library"
              >
                🖼️ Library
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveCategory}
                className="btn-primary flex-1 text-sm"
              >
                {editingCategoryId ? 'Update Category' : 'Save Category'}
              </button>
              {editingCategoryId && (
                <button
                  type="button"
                  onClick={handleCancelCategoryEdit}
                  className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 whitespace-nowrap"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={categories.map(c => c.id)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="text-xs text-gray-600 space-y-1 max-h-64 overflow-y-auto pr-1">
                {categories.map((c) => (
                  <SortableCategoryItem
                    key={c.id}
                    category={c}
                    token={token}
                    setCategories={setCategories}
                    setMetaMessage={setMetaMessage}
                    handleEditCategory={handleEditCategory}
                    editingCategoryId={editingCategoryId}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </div>

        <div className="glass-card rounded-card p-4">
          <h2 className="text-lg font-semibold mb-2">Brands</h2>
          <p className="text-xs text-gray-500 mb-3">
            Add all brands (e.g. JVC). Slug is used for filtering.
          </p>
          <div className="space-y-2 mb-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Name (EN)"
                value={brandForm.name}
                onChange={(e) =>
                  setBrandForm({
                    ...brandForm,
                    name: e.target.value,
                    slug: brandForm.slug || slugify(e.target.value),
                  })
                }
                className="input-field"
              />
              <input
                type="text"
                placeholder="الاسم (عربي)"
                value={brandForm.name_ar}
                onChange={(e) =>
                  setBrandForm({
                    ...brandForm,
                    name_ar: e.target.value,
                  })
                }
                className="input-field text-right"
                dir="rtl"
              />
            </div>
            <input
              type="text"
              placeholder="Slug (e.g. jvc)"
              value={brandForm.slug}
              onChange={(e) =>
                setBrandForm({
                  ...brandForm,
                  slug: slugify(e.target.value),
                })
              }
              className="input-field"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Desc (EN)"
                value={brandForm.description}
                onChange={(e) =>
                  setBrandForm({
                    ...brandForm,
                    description: e.target.value,
                  })
                }
                className="input-field"
              />
              <input
                type="text"
                placeholder="وصف (عربي)"
                value={brandForm.description_ar}
                onChange={(e) =>
                  setBrandForm({
                    ...brandForm,
                    description_ar: e.target.value,
                  })
                }
                className="input-field text-right"
                dir="rtl"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveBrand}
                className="btn-primary flex-1 text-sm"
              >
                {editingBrandId ? 'Update Brand' : 'Save Brand'}
              </button>
              {editingBrandId && (
                <button
                  type="button"
                  onClick={handleCancelBrandEdit}
                  className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 whitespace-nowrap"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
          <ul className="text-xs text-gray-600 space-y-1 max-h-64 overflow-y-auto pr-1">
            {brands.map((b) => (
              <li
                key={b.id}
                className={`flex items-center justify-between p-2 rounded-md transition-colors ${editingBrandId === b.id ? 'bg-primary-lighter border border-primary/20' : 'bg-gray-50 hover:bg-gray-100'
                  }`}
              >
                <div className="truncate">
                  <span className="font-medium text-gray-900">{b.name}</span>{' '}
                  <span className="text-gray-400">({b.slug})</span>
                </div>
                <div className="flex items-center gap-1.5 ml-2">
                  <button
                    type="button"
                    onClick={() => handleEditBrand(b)}
                    className="p-1.5 rounded-full text-blue-500 hover:bg-blue-50 transition-colors"
                    title="Edit brand"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!token) {
                        setMetaMessage('Please log in again.')
                        return
                      }
                      if (!confirm(`Delete brand "${b.name}"?`)) return
                      try {
                        await adminDeleteBrand(token, b.id)
                        setBrands((prev) => prev.filter((brand) => brand.id !== b.id))
                        setMetaMessage(`Brand "${b.name}" deleted.`)
                      } catch (e: any) {
                        const errorMsg = e?.message || 'Failed to delete brand.'
                        console.error('Delete brand error:', e)
                        if (errorMsg.includes('401') || errorMsg.includes('Unauthorized')) {
                          setMetaMessage('Session expired. Please log out and log in again.')
                        } else {
                          setMetaMessage(`Failed to delete brand: ${errorMsg}`)
                        }
                      }
                    }}
                    className="p-1.5 rounded-full text-red-500 hover:bg-red-50 transition-colors"
                    aria-label={`Delete brand ${b.name}`}
                    title="Delete brand"
                  >
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="glass-card rounded-card p-4">
          <h2 className="text-lg font-semibold mb-2">Features Setup</h2>
          <p className="text-xs text-gray-500 mb-3">
            Manage product features for selection.
          </p>
          <div className="space-y-2 mb-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Name (EN)"
                value={featureForm.name}
                onChange={(e) => setFeatureForm({ ...featureForm, name: e.target.value })}
                className="input-field"
              />
              <input
                type="text"
                placeholder="الاسم (عربي)"
                value={featureForm.name_ar}
                onChange={(e) => setFeatureForm({ ...featureForm, name_ar: e.target.value })}
                className="input-field text-right"
                dir="rtl"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <textarea
                placeholder="Description (EN)"
                value={featureForm.description}
                onChange={(e) => setFeatureForm({ ...featureForm, description: e.target.value })}
                className="input-field h-16 text-xs"
              />
              <textarea
                placeholder="وصف (عربي)"
                value={featureForm.description_ar}
                onChange={(e) => setFeatureForm({ ...featureForm, description_ar: e.target.value })}
                className="input-field h-16 text-xs text-right"
                dir="rtl"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Image URL (optional)"
                value={featureForm.image_url}
                onChange={(e) => setFeatureForm({ ...featureForm, image_url: e.target.value })}
                className="input-field flex-1"
              />
              <button
                type="button"
                onClick={() => openMediaLibrary('product_images', (url) => setFeatureForm(prev => ({ ...prev, image_url: url })))}
                className="px-2 py-1 text-xs border border-gray-300 rounded-md hover:bg-gray-50"
              >
                🖼️
              </button>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={handleSaveFeature}
                className="btn-primary flex-1 text-sm"
              >
                {editingFeatureId ? 'Update' : 'Save'}
              </button>
              {editingFeatureId && (
                <button
                  type="button"
                  onClick={handleCancelFeatureEdit}
                  className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
          <ul className="text-xs text-gray-600 space-y-1 max-h-48 overflow-y-auto pr-1">
            {features.map((f) => (
              <li
                key={f.id}
                className={`flex items-center justify-between p-2 rounded-md transition-colors ${editingFeatureId === f.id ? 'bg-primary-lighter border border-primary/20' : 'bg-gray-50 hover:bg-gray-100'
                  }`}
              >
                <span className="truncate flex-1">{f.name}</span>
                <div className="flex gap-1 ml-2">
                  <button onClick={() => handleEditFeature(f)} className="p-1 text-blue-500 hover:bg-blue-50 rounded-full">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                  <button
                    onClick={async () => {
                      if (!token) return
                      if (!confirm(`Delete feature "${f.name}"?`)) return
                      try {
                        await adminDeleteFeature(token, f.id)
                        setFeatures((prev) => prev.filter((item) => item.id !== f.id))
                        setMetaMessage(`Feature "${f.name}" deleted.`)
                      } catch (e) {
                        setMetaMessage('Failed to delete feature.')
                      }
                    }}
                    className="p-1 text-red-500 hover:bg-red-50 rounded-full"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Products Table */}
      <div className="glass-card rounded-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Brand
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Category
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {products.map((product) => (
                <tr key={product.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {product.id}
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {product.name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {product.brand}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {product.categories && product.categories.length > 0
                      ? product.categories.join(', ')
                      : product.category || '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {product.price ? `$${product.price.toLocaleString()}` : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => handleEdit(product)}
                      className="text-primary hover:text-primary-dark"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(product.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-card max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">
                  {editingProduct ? 'Edit Product' : 'Create Product'}
                </h2>
                <button
                  onClick={() => setIsFormOpen(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              {formError && (
                <div className="mb-4 rounded-md bg-red-50 px-4 py-3 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Name *
                    </label>
                    <input
                      type="text"
                      value={formData.name || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      required
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Slug *
                    </label>
                    <input
                      type="text"
                      value={formData.slug || ''}
                      onChange={(e) => {
                        const newSlug = e.target.value
                        setFormData({ ...formData, slug: newSlug })
                      }}
                      onBlur={(e) => {
                        // Auto-generate slug from name if slug is empty
                        if (!e.target.value && formData.name) {
                          const autoSlug = slugify(formData.name)
                          setFormData({ ...formData, slug: autoSlug })
                        }
                      }}
                      required
                      className="input-field"
                      placeholder="Auto-generated from name"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Leave empty to auto-generate from product name, or enter custom slug
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Brand *
                    </label>
                    <select
                      value={formData.brand || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, brand: e.target.value })
                      }
                      className="input-field"
                    >
                      <option value="">Select brand</option>
                      {brands.map((b) => (
                        <option key={b.id} value={b.slug}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Categories * (select multiple)
                    </label>
                    <div className="border border-gray-300 rounded-md p-3 max-h-40 overflow-y-auto">
                      {categories.map((c) => {
                        const isSelected = formData.categories?.some(cat => (typeof cat === 'string' ? cat : cat.id) === c.id) || false
                        return (
                          <label key={c.id} className="flex items-center space-x-2 py-1 cursor-pointer hover:bg-gray-50 rounded px-1">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) => {
                                const isChecked = e.target.checked
                                const currentCategories = formData.categories || []
                                if (isChecked) {
                                  setFormData({
                                    ...formData,
                                    categories: [...currentCategories, c as any],
                                  })
                                } else {
                                  setFormData({
                                    ...formData,
                                    categories: currentCategories.filter((cat) => (typeof cat === 'string' ? cat : cat.id) !== c.id),
                                  })
                                }
                              }}
                              className="rounded border-gray-300 text-primary focus:ring-primary"
                            />
                            <span className="text-sm text-gray-700">{c.name}</span>
                          </label>
                        )
                      })}
                    </div>
                    {formData.categories && formData.categories.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.categories.map((cat: any) => {
                          const catId = typeof cat === 'string' ? cat : cat.id
                          const catName = typeof cat === 'string' ? cat : cat.name
                          return (
                            <span
                              key={catId}
                              className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20"
                            >
                              {catName}
                              <button
                                type="button"
                                onClick={() => {
                                  setFormData({
                                    ...formData,
                                    categories: formData.categories?.filter((c: any) => (typeof c === 'string' ? c : c.id) !== catId) || [],
                                  })
                                }}
                                className="ml-1.5 text-primary hover:text-primary-dark"
                              >
                                ✕
                              </button>
                            </span>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Short Description
                  </label>
                  <textarea
                    value={formData.shortDescription || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, shortDescription: e.target.value })
                    }
                    rows={2}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    value={formData.description || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={4}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Images
                  </label>
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <div className="flex-1">

                        <input
                          type="url"
                          value={imageInput.url}
                          onChange={(e) => setImageInput({ ...imageInput, url: e.target.value })}
                          placeholder="https://.../image.jpg"
                          className="input-field"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              handleAddImage()
                            }
                          }}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => openMediaLibrary('product_images')}
                        className="px-3 py-2 text-sm border border-gray-300 rounded-md hover:bg-gray-50 whitespace-nowrap"
                        title="Select from Media Library"
                      >
                        🖼️ Library
                      </button>

                      <button
                        type="button"
                        onClick={handleAddImage}
                        disabled={imageInput.inputType === 'url' ? !imageInput.url.trim() : !imageInput.file}
                        className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed font-semibold whitespace-nowrap"
                      >
                        ✓
                      </button>
                    </div>
                    {formData.images && formData.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 mt-2">
                        {formData.images.map((img, index) => (
                          <div key={index} className="relative group">
                            <img
                              src={img}
                              alt={`Preview ${index + 1}`}
                              className="w-20 h-20 object-cover rounded border border-gray-300"
                              onError={(e) => {
                                ; (e.target as HTMLImageElement).src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><rect fill="%23ccc" width="100" height="100"/><text x="50%" y="50%" text-anchor="middle" dy=".3em" fill="%23999">Image</text></svg>'
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => handleRemoveImage(index)}
                              className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs hover:bg-red-600 opacity-0 group-hover:opacity-100 transition-opacity"
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price
                    </label>
                    <input
                      type="number"
                      value={formData.price || ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          price: e.target.value ? parseFloat(e.target.value) : undefined,
                        })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Release Date
                    </label>
                    <input
                      type="date"
                      value={formData.releaseDate || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, releaseDate: e.target.value })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Rating
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      value={formData.rating ?? ''}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          rating: e.target.value ? parseFloat(e.target.value) : undefined,
                        })
                      }
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Available Sizes
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={sizeInput}
                      onChange={(e) => setSizeInput(e.target.value)}
                      placeholder='e.g. 55"'
                      className="input-field flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddSize()
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddSize}
                      disabled={!sizeInput.trim()}
                      className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed font-semibold"
                    >
                      ✓
                    </button>
                  </div>
                  {formData.specs && formData.specs.filter((s) => s.key?.toLowerCase().includes('screen size')).length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {(formData.specs || [])
                        .filter((s) => s.key?.toLowerCase().includes('screen size'))
                        .map((spec, index) => (
                          <span
                            key={index}
                            className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200"
                          >
                            {spec.value}
                            <button
                              type="button"
                              onClick={() => handleRemoveSize(spec.value)}
                              className="ml-2 text-blue-600 hover:text-blue-800"
                            >
                              ✕
                            </button>
                          </span>
                        ))}
                    </div>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Add sizes one by one. These will be saved as &quot;Screen Size&quot; specs.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tags
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      placeholder="e.g. oled"
                      className="input-field flex-1"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddTag()
                        }
                      }}
                    />
                    <button
                      type="button"
                      onClick={handleAddTag}
                      disabled={!tagInput.trim()}
                      className="px-4 py-2 bg-green-500 text-white rounded-md hover:bg-green-600 disabled:bg-gray-300 disabled:cursor-not-allowed font-semibold"
                    >
                      ✓
                    </button>
                  </div>

                  {/* Common Tags Suggestions */}
                  {availableTags.length > 0 && (
                    <div className="mt-2">
                      <p className="text-[10px] text-gray-400 uppercase font-bold mb-1">Common Tags</p>
                      <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto p-1 border border-gray-100 rounded bg-gray-50/50">
                        {availableTags
                          .filter(t => !formData.tags?.includes(t))
                          .sort()
                          .map(tag => (
                            <button
                              key={tag}
                              type="button"
                              onClick={() => {
                                setFormData({ ...formData, tags: [...(formData.tags || []), tag] })
                              }}
                              className="px-2 py-0.5 text-[10px] rounded bg-white border border-gray-200 text-gray-600 hover:border-primary hover:text-primary transition-colors translate-y-0 active:translate-y-0.5"
                            >
                              + {tag}
                            </button>
                          ))
                        }
                      </div>
                    </div>
                  )}

                  {formData.tags && formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.tags.map((tag, index) => (
                        <span
                          key={index}
                          className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-100 text-purple-800 border border-purple-200"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            className="ml-2 text-purple-600 hover:text-purple-800"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Features * (select multiple)
                  </label>
                  <div className="border border-gray-300 rounded-md p-3 max-h-60 overflow-y-auto">
                    {features.map((feature) => {
                      const isSelected = formData.features?.some(f => String(f.id) === String(feature.id)) || false
                      return (
                        <label key={feature.id} className="flex items-center space-x-2 py-1 cursor-pointer hover:bg-gray-50 rounded px-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={(e) => {
                              const currentFeatures = (formData.features || []) as Feature[]
                              if (e.target.checked) {
                                setFormData({
                                  ...formData,
                                  features: [...currentFeatures, feature],
                                })
                              } else {
                                setFormData({
                                  ...formData,
                                  features: currentFeatures.filter((f) => String(f.id) !== String(feature.id)),
                                })
                              }
                            }}
                            className="rounded border-gray-300 text-primary focus:ring-primary"
                          />
                          <span className="text-sm text-gray-700">{feature.name}</span>
                        </label>
                      )
                    })}
                  </div>
                  {formData.features && formData.features.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {formData.features.map((feature) => (
                        <span
                          key={feature.id}
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 border border-green-200"
                        >
                          {feature.name}
                          <button
                            type="button"
                            onClick={() => {
                              setFormData({
                                ...formData,
                                features: formData.features?.filter((f) => String(f.id) !== String(feature.id)) || [],
                              })
                            }}
                            className="ml-1.5 text-green-600 hover:text-green-800"
                          >
                            ✕
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-gray-700">
                      Specifications
                    </label>
                    <button
                      type="button"
                      onClick={handleAddSpec}
                      className="text-sm text-primary hover:text-primary-dark"
                    >
                      + Add Spec
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">
                    Select a common spec key or type a custom one. Common keys: Screen Size, Resolution, Display Type, Refresh Rate, VRR, Input Lag, HDR, Smart Platform, Wi-Fi, HDMI Ports, USB Ports.
                  </p>
                  <div className="space-y-2">
                    {(formData.specs || []).filter((s) => !s.key.toLowerCase().includes('screen size')).map((spec, index) => {
                      // Find the actual index in the full specs array (excluding screen sizes)
                      const allSpecs = formData.specs || []
                      const actualIndex = allSpecs.findIndex((s) =>
                        !s.key.toLowerCase().includes('screen size') &&
                        s === spec
                      )
                      return (
                        <div key={index} className="flex gap-2">
                          <div className="flex-1 relative">
                            <input
                              type="text"
                              list={`spec-keys-${index}`}
                              placeholder="Key (select or type custom)"
                              value={spec.key}
                              onChange={(e) =>
                                handleUpdateSpec(actualIndex, 'key', e.target.value)
                              }
                              className="input-field w-full"
                            />
                            <datalist id={`spec-keys-${index}`}>
                              <option value="Screen Size" />
                              <option value="Resolution" />
                              <option value="Display Type" />
                              <option value="Refresh Rate" />
                              <option value="VRR" />
                              <option value="Input Lag" />
                              <option value="HDR" />
                              <option value="Smart Platform" />
                              <option value="Wi-Fi" />
                              <option value="HDMI Ports" />
                              <option value="USB Ports" />
                            </datalist>
                          </div>
                          <input
                            type="text"
                            placeholder="Value"
                            value={spec.value}
                            onChange={(e) =>
                              handleUpdateSpec(actualIndex, 'value', e.target.value)
                            }
                            className="input-field flex-1"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveSpec(actualIndex)}
                            className="px-4 text-red-600 hover:text-red-800"
                          >
                            ✕
                          </button>
                        </div>
                      )
                    })}
                  </div>
                </div>

                <div className="flex justify-end space-x-4 pt-4">
                  <button
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="btn-secondary"
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn-primary">
                    {editingProduct ? 'Update' : 'Create'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function SortableCategoryItem({ category, token, setCategories, setMetaMessage, handleEditCategory, editingCategoryId }: {
  category: any;
  token: string | null;
  setCategories: React.Dispatch<React.SetStateAction<any[]>>;
  setMetaMessage: React.Dispatch<React.SetStateAction<string | null>>;
  handleEditCategory: (c: any) => void;
  editingCategoryId: string | null;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: category.id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    zIndex: isDragging ? 50 : 'auto',
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <li
      ref={setNodeRef}
      style={style}
      className={`flex items-center justify-between p-2 rounded-md transition-colors ${editingCategoryId === category.id ? 'bg-primary-lighter border border-primary/20' : 'bg-gray-50 hover:bg-gray-100'
        }`}
    >
      <div className="flex items-center gap-3 overflow-hidden">
        <button
          type="button"
          {...attributes}
          {...listeners}
          className="cursor-grab active:cursor-grabbing text-gray-400 hover:text-gray-600 transition-colors"
          title="Drag to reorder"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
          </svg>
        </button>
        <div className="truncate">
          <span className="font-medium text-gray-900">{category.name}</span>{' '}
          <span className="text-gray-400">({category.slug})</span>
        </div>
      </div>
      <div className="flex items-center gap-1.5 ml-2">
        <button
          type="button"
          onClick={() => handleEditCategory(category)}
          className="p-1.5 rounded-full text-blue-500 hover:bg-blue-50 transition-colors"
          title="Edit category"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
          </svg>
        </button>
        <button
          type="button"
          onClick={async () => {
            if (!token) {
              setMetaMessage('Please log in again.')
              return
            }
            if (!confirm(`Delete category "${category.name}"?`)) return
            try {
              await adminDeleteCategory(token, category.id)
              setCategories((prev) => prev.filter((cat) => cat.id !== category.id))
              setMetaMessage(`Category "${category.name}" deleted.`)
            } catch (e: any) {
              const errorMsg = e?.message || 'Failed to delete category.'
              console.error('Delete category error:', e)
              if (errorMsg.includes('401') || errorMsg.includes('Unauthorized')) {
                setMetaMessage('Session expired. Please log out and log in again.')
              } else {
                setMetaMessage(`Failed to delete category: ${errorMsg}`)
              }
            }
          }}
          className="p-1.5 rounded-full text-red-500 hover:bg-red-50 transition-colors"
          aria-label={`Delete category ${category.name}`}
          title="Delete category"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </li>
  )
}

