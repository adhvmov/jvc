'use client'

import { useState, useRef, useEffect } from 'react'
import { useLanguage } from '@/contexts/LanguageContext'
import { motion, AnimatePresence } from 'framer-motion'

interface ChatInputProps {
    onSend: (message: string) => void
    isLoading: boolean
}

export default function ChatInput({ onSend, isLoading }: ChatInputProps) {
    const { t } = useLanguage()
    const [message, setMessage] = useState('')
    const [isFocused, setIsFocused] = useState(false)
    const inputRef = useRef<HTMLTextAreaElement>(null)

    // Auto-focus input when component mounts
    useEffect(() => {
        inputRef.current?.focus()
    }, [])

    // Auto-resize textarea
    useEffect(() => {
        if (inputRef.current) {
            inputRef.current.style.height = 'auto'
            inputRef.current.style.height = Math.min(inputRef.current.scrollHeight, 100) + 'px'
        }
    }, [message])

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        if (message.trim() && !isLoading) {
            onSend(message)
            setMessage('')
            // Reset textarea height
            if (inputRef.current) {
                inputRef.current.style.height = 'auto'
            }
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            handleSubmit(e)
        }
    }

    // Detect current text direction
    const isRTL = /[\u0600-\u06FF]/.test(message)

    return (
        <form onSubmit={handleSubmit} className="p-3 bg-white">
            <motion.div
                animate={{
                    boxShadow: isFocused ? '0 4px 20px rgba(0,0,0,0.08)' : '0 1px 2px rgba(0,0,0,0.05)',
                    borderColor: isFocused ? '#000' : '#e5e7eb'
                }}
                className={`flex items-center gap-2 p-1.5 pl-4 rounded-[2rem] border transition-all duration-300 relative bg-gray-50/50 backdrop-blur-sm ${isFocused ? 'bg-white ring-1 ring-black/5' : ''
                    }`}
            >
                <div className="flex-1 relative py-1">
                    <textarea
                        ref={inputRef}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onFocus={() => setIsFocused(true)}
                        onBlur={() => setIsFocused(false)}
                        placeholder={t('chat.inputPlaceholder')}
                        disabled={isLoading}
                        dir={isRTL ? 'rtl' : 'ltr'}
                        className={`w-full bg-transparent text-[14px] leading-relaxed text-gray-900 placeholder-gray-400 outline-none resize-none overflow-y-auto scrollbar-hide font-medium ${isLoading ? 'opacity-50' : ''
                            }`}
                        rows={1}
                        style={{
                            maxHeight: '100px',
                            minHeight: '24px'
                        }}
                    />
                </div>

                <button
                    type="submit"
                    disabled={isLoading || !message.trim()}
                    className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 transition-all duration-200 ${isLoading || !message.trim()
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-black text-white hover:bg-gray-800 hover:shadow-md hover:scale-105 active:scale-95'
                        }`}
                    aria-label="Send message"
                >
                    {isLoading ? (
                        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    ) : (
                        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 20 20" fill="currentColor">
                            <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                        </svg>
                    )}
                </button>
            </motion.div>

            <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: isFocused ? 1 : 0 }}
                className="text-[10px] uppercase tracking-wider font-medium text-gray-400 mt-2 text-center transition-opacity"
            >
                {t('chat.pressEnter')}
            </motion.p>
        </form>
    )
}
