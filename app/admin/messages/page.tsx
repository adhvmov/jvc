'use client'

export const dynamic = 'force-dynamic'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import Breadcrumbs from '@/components/navigation/Breadcrumbs'
import {
  fetchMessages,
  adminDeleteMessage,
  adminMarkMessageRead,
  ContactMessage,
} from '@/utils/adminApi'

export default function MessagesPage() {
  const [token, setToken] = useState<string | null>(null)
  const [messages, setMessages] = useState<ContactMessage[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Check for token
    const storedToken = localStorage.getItem('admin_token')
    if (!storedToken) {
      window.location.href = '/admin'
      return
    }
    setToken(storedToken)
  }, [])

  useEffect(() => {
    if (!token) return
    const loadMessages = async () => {
      try {
        setIsLoading(true)
        const msgs = await fetchMessages(token)
        setMessages(msgs)
      } catch (e: any) {
        console.error('Error loading messages:', e)
        if (e?.message?.includes('401') || e?.message?.includes('Unauthorized')) {
          localStorage.removeItem('admin_token')
          window.location.href = '/admin'
        }
      } finally {
        setIsLoading(false)
      }
    }
    loadMessages()
    // Refresh messages every 30 seconds
    const interval = setInterval(loadMessages, 30000)
    return () => clearInterval(interval)
  }, [token])

  const handleDeleteMessage = async (id: string) => {
    if (!token) return
    if (!confirm('Are you sure you want to delete this message?')) return
    try {
      await adminDeleteMessage(token, id)
      setMessages((prev) => prev.filter((m) => m.id !== id))
    } catch (e: any) {
      console.error('Error deleting message:', e)
      alert('Failed to delete message.')
    }
  }

  const handleMarkAsRead = async (id: string) => {
    if (!token) return
    try {
      await adminMarkMessageRead(token, id)
      setMessages((prev) =>
        prev.map((m) => (m.id === id ? { ...m, is_read: true, read_at: new Date().toISOString() } : m))
      )
    } catch (e: any) {
      console.error('Error marking message as read:', e)
    }
  }

  const unreadCount = messages.filter((m) => !m.is_read).length

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-gray-500">Loading messages...</div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto px-4 py-8">


      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold">Contact Messages</h1>
          <p className="text-gray-600 mt-1">
            {messages.length} total message{messages.length !== 1 ? 's' : ''}
            {unreadCount > 0 && (
              <span className="ml-2 text-red-600 font-semibold">
                ({unreadCount} unread)
              </span>
            )}
          </p>
        </div>
        <Link
          href="/admin"
          className="btn-secondary"
        >
          ← Back to Admin
        </Link>
      </div>

      {messages.length === 0 ? (
        <div className="glass-card rounded-card p-8 text-center text-gray-500">
          No messages yet. Messages from the contact form will appear here.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`glass-card rounded-card p-6 hover:shadow-lg transition-shadow ${!message.is_read ? 'border-2 border-red-500 bg-red-50/30' : ''
                }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-semibold text-gray-900 text-lg">
                      {message.name}
                    </h3>
                    {!message.is_read && (
                      <span className="px-2 py-0.5 text-xs font-semibold bg-red-500 text-white rounded-full">
                        NEW
                      </span>
                    )}
                  </div>
                  <div className="text-sm text-gray-600 space-y-1">
                    <div className="flex items-center gap-2">
                      <svg
                        className="w-4 h-4 text-gray-400"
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
                      <a
                        href={`mailto:${message.email}`}
                        className="text-red-600 hover:text-red-700 transition-colors"
                      >
                        {message.email}
                      </a>
                    </div>
                    {message.phone && (
                      <div className="flex items-center gap-2">
                        <svg
                          className="w-4 h-4 text-gray-400"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"
                          />
                        </svg>
                        <a
                          href={`tel:${message.phone}`}
                          className="text-red-600 hover:text-red-700 transition-colors"
                        >
                          {message.phone}
                        </a>
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-gray-500">
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                      <span className="text-xs">
                        {new Date(message.created_at).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  {!message.is_read && (
                    <button
                      onClick={() => handleMarkAsRead(message.id)}
                      className="p-1.5 text-green-600 hover:text-green-800 hover:bg-green-50 rounded transition-colors"
                      aria-label="Mark as read"
                      title="Mark as read"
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
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteMessage(message.id)}
                    className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded transition-colors"
                    aria-label="Delete message"
                    title="Delete message"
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
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                      />
                    </svg>
                  </button>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-200">
                <p className="text-gray-700 whitespace-pre-wrap break-words">
                  {message.message}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

