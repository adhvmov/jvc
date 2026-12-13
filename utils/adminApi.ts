export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:4000'

// Ensure API_BASE_URL is never undefined (safety check)
const getBaseUrl = () => {
  return API_BASE_URL || 'http://localhost:4000'
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const baseUrl = getBaseUrl()
  const res = await fetch(`${baseUrl}${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API ${res.status} ${res.statusText}: ${text}`)
  }
  return (await res.json()) as T
}

export async function adminLogin(username: string, password: string) {
  return await apiFetch<{ token: string }>(`/api/auth/login`, {
    method: 'POST',
    body: JSON.stringify({ username, password }),
  })
}

export async function adminUpsertProduct(token: string, payload: any) {
  return await apiFetch<any>(`/api/admin/products`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  })
}

export async function adminDeleteProduct(token: string, id: string) {
  return await apiFetch<{ success: boolean }>(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  })
}

export async function fetchCategories() {
  return await apiFetch<any[]>(`/api/categories`)
}

export async function fetchBrands() {
  return await apiFetch<any[]>(`/api/brands`)
}

export async function fetchFeatures() {
  return await apiFetch<any[]>(`/api/features`)
}

export async function fetchFacets() {
  return await apiFetch<{
    minPrice: number
    maxPrice: number
    tags: string[]
    screenSizes: string[]
  }>(`/api/facets`)
}

export async function adminUpsertCategory(token: string, payload: any) {
  return await apiFetch<any>(`/api/admin/categories`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  })
}

export async function adminUpsertBrand(token: string, payload: any) {
  return await apiFetch<any>(`/api/admin/brands`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  })
}

export async function adminDeleteCategory(token: string, id: string) {
  return await apiFetch<{ success: boolean }>(`/api/admin/categories`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ id, delete: true }),
  })
}

export async function adminReorderCategories(token: string, orders: { id: string; display_order: number }[]) {
  return await apiFetch<{ success: boolean }>(`/api/admin/categories/reorder`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ orders }),
  })
}

export async function adminDeleteBrand(token: string, id: string) {
  return await apiFetch<{ success: boolean }>(
    `/api/admin/brands/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  )
}

export async function adminUpsertFeature(token: string, payload: any) {
  return await apiFetch<any>(`/api/admin/features`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  })
}

export async function adminDeleteFeature(token: string, id: string | number) {
  return await apiFetch<{ success: boolean }>(
    `/api/admin/features/${encodeURIComponent(String(id))}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  )
}

export interface ContactMessage {
  id: string
  name: string
  email: string
  phone?: string | null
  message: string
  created_at: string
  is_read?: boolean
  read_at?: string | null
}

export async function fetchMessages(token: string) {
  return await apiFetch<ContactMessage[]>(`/api/admin/messages`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` },
  })
}

export async function adminDeleteMessage(token: string, id: string) {
  return await apiFetch<{ success: boolean }>(
    `/api/admin/messages/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    }
  )
}

export async function adminMarkMessageRead(token: string, id: string) {
  return await apiFetch<{ success: boolean }>(
    `/api/admin/messages/${encodeURIComponent(id)}/read`,
    {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    }
  )
}

export async function uploadImage(file: File, token: string) {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_BASE_URL}/api/admin/upload`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Upload failed: ${res.statusText} ${text}`)
  }

  const data = await res.json()
  return data.url as string
}

export interface MediaFile {
  name: string
  url: string
  size: number
  modifyTime: number
}

export async function fetchMedia(token: string) {
  return await apiFetch<MediaFile[]>(`/api/admin/media`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` }
  })
}

// Admin Management
export interface Admin {
  id: string
  username: string
  created_at: string
}

export async function fetchAdmins(token: string) {
  return await apiFetch<Admin[]>(`/api/admin/admins`, {
    method: 'GET',
    headers: { Authorization: `Bearer ${token}` }
  })
}

export async function addAdmin(token: string, username: string, password: string) {
  return await apiFetch<{ success: boolean; id: string; username: string }>(`/api/admin/admins`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ username, password })
  })
}

export async function deleteAdmin(token: string, id: string) {
  return await apiFetch<{ success: boolean }>(`/api/admin/admins/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` }
  })
}
