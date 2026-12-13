'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { fetchAdmins, addAdmin, deleteAdmin, Admin } from '@/utils/adminApi'
import { useLanguage } from '@/contexts/LanguageContext'

export default function AdminsPage() {
    const { t } = useLanguage()
    const router = useRouter()
    const [token, setToken] = useState<string | null>(null)
    const [admins, setAdmins] = useState<Admin[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState('')
    const [success, setSuccess] = useState('')

    // Form state
    const [newUsername, setNewUsername] = useState('')
    const [newPassword, setNewPassword] = useState('')
    const [adding, setAdding] = useState(false)

    useEffect(() => {
        const storedToken = localStorage.getItem('admin_token')
        if (!storedToken) {
            router.push('/admin')
            return
        }
        setToken(storedToken)
        loadAdmins(storedToken)
    }, [router])

    const loadAdmins = async (authToken: string) => {
        setLoading(true)
        try {
            const data = await fetchAdmins(authToken)
            setAdmins(data)
        } catch (err: any) {
            setError('Failed to load admins')
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    const handleAddAdmin = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!token) return

        setError('')
        setSuccess('')
        setAdding(true)

        try {
            await addAdmin(token, newUsername, newPassword)
            setSuccess(`Admin "${newUsername}" added successfully!`)
            setNewUsername('')
            setNewPassword('')
            loadAdmins(token)
        } catch (err: any) {
            const msg = err.message || 'Failed to add admin'
            if (msg.includes('Username already exists')) {
                setError('Username already exists')
            } else if (msg.includes('at least')) {
                setError(msg)
            } else {
                setError('Failed to add admin')
            }
        } finally {
            setAdding(false)
        }
    }

    const handleDeleteAdmin = async (id: string, username: string) => {
        if (!token) return

        if (id === 'admin_main_akram') {
            setError('Cannot delete the main admin')
            return
        }

        if (!confirm(`Are you sure you want to delete admin "${username}"?`)) {
            return
        }

        setError('')
        setSuccess('')

        try {
            await deleteAdmin(token, id)
            setSuccess(`Admin "${username}" deleted successfully!`)
            loadAdmins(token)
        } catch (err: any) {
            setError('Failed to delete admin')
        }
    }

    if (!token) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
            </div>
        )
    }

    return (
        <div className="min-h-screen bg-gray-50 py-8">
            <div className="container mx-auto px-4 max-w-4xl">
                {/* Header */}
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold text-gray-900">Admin Management</h1>
                    <Link
                        href="/admin"
                        className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                    >
                        ← Back to Admin Panel
                    </Link>
                </div>

                {/* Messages */}
                {error && (
                    <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded-lg">
                        {error}
                    </div>
                )}
                {success && (
                    <div className="mb-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded-lg">
                        {success}
                    </div>
                )}

                {/* Add New Admin Form */}
                <div className="bg-white rounded-xl shadow-md p-6 mb-8">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800">Add New Admin</h2>
                    <form onSubmit={handleAddAdmin} className="flex flex-col md:flex-row gap-4">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                            <input
                                type="text"
                                value={newUsername}
                                onChange={(e) => setNewUsername(e.target.value)}
                                placeholder="Enter username (min 3 chars)"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                required
                                minLength={3}
                            />
                        </div>
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Enter password (min 6 chars)"
                                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent"
                                required
                                minLength={6}
                            />
                        </div>
                        <div className="flex items-end">
                            <button
                                type="submit"
                                disabled={adding}
                                className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                            >
                                {adding ? 'Adding...' : 'Add Admin'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Admins List */}
                <div className="bg-white rounded-xl shadow-md overflow-hidden">
                    <div className="px-6 py-4 border-b border-gray-200">
                        <h2 className="text-xl font-semibold text-gray-800">All Admins</h2>
                    </div>

                    {loading ? (
                        <div className="p-8 text-center">
                            <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
                        </div>
                    ) : admins.length === 0 ? (
                        <div className="p-8 text-center text-gray-500">
                            No admins found
                        </div>
                    ) : (
                        <table className="w-full">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Username
                                    </th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Created
                                    </th>
                                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                                        Actions
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-200">
                                {admins.map((admin) => (
                                    <tr key={admin.id} className="hover:bg-gray-50">
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="flex items-center">
                                                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center mr-3">
                                                    <span className="text-red-600 font-semibold text-sm">
                                                        {admin.username.charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                                <span className="font-medium text-gray-900">{admin.username}</span>
                                                {admin.id === 'admin_main_akram' && (
                                                    <span className="ml-2 px-2 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                                                        Main Admin
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {admin.created_at ? new Date(admin.created_at).toLocaleDateString() : 'N/A'}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right">
                                            {admin.id !== 'admin_main_akram' ? (
                                                <button
                                                    onClick={() => handleDeleteAdmin(admin.id, admin.username)}
                                                    className="text-red-600 hover:text-red-800 font-medium text-sm"
                                                >
                                                    Delete
                                                </button>
                                            ) : (
                                                <span className="text-gray-400 text-sm">Protected</span>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>
        </div>
    )
}
