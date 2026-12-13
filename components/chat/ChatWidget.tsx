'use client'

import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import ChatMessage from './ChatMessage'
import ChatInput from './ChatInput'
import { useLanguage } from '@/contexts/LanguageContext'

interface Message {
    id: string
    content: string
    role: 'user' | 'assistant'
    language: 'ar' | 'en'
    timestamp: Date
    suggestions?: string[]
}

export default function ChatWidget() {
    const { t, language } = useLanguage()
    const [isOpen, setIsOpen] = useState(false)
    const [messages, setMessages] = useState<Message[]>([])
    const [isLoading, setIsLoading] = useState(false)
    const [isInitialized, setIsInitialized] = useState(false)
    const messagesEndRef = useRef<HTMLDivElement>(null)

    // Initial suggestions based on localization
    const initialSuggestions = [
        t('chat.suggestions.wifi'),
        t('chat.suggestions.channels'),
        t('chat.suggestions.mirroring'),
        t('chat.suggestions.sound')
    ]

    // Check chat service status on mount
    useEffect(() => {
        checkStatus()
    }, [])

    // Scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, isOpen])

    const checkStatus = async () => {
        try {
            const response = await fetch('/api/chat/status')
            const status = await response.json()
            setIsInitialized(status.initialized)
        } catch (error) {
            console.error('Failed to check chat status:', error)
        }
    }

    const sendMessage = async (content: string) => {
        if (!content.trim() || isLoading) return

        // Detect language for display (backend also detects, but this is for immediate UI)
        const isArabic = /[\u0600-\u06FF]/.test(content)
        const messageLang = isArabic ? 'ar' : 'en'

        // Add user message
        const userMessage: Message = {
            id: `user-${Date.now()}`,
            content: content.trim(),
            role: 'user',
            language: messageLang as 'ar' | 'en',
            timestamp: new Date()
        }
        setMessages(prev => [...prev, userMessage])
        setIsLoading(true)

        try {
            const response = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: content.trim() })
            })

            if (!response.body) throw new Error('No response body')

            // Create initial empty assistant message
            const assistantId = `assistant-${Date.now()}`
            const assistantMessage: Message = {
                id: assistantId,
                content: '',
                role: 'assistant',
                language: isArabic ? 'ar' : 'en', // Guess initially
                timestamp: new Date(),
                suggestions: []
            }
            setMessages(prev => [...prev, assistantMessage])

            const reader = response.body.getReader()
            const decoder = new TextDecoder()
            let fullContent = ''

            while (true) {
                const { done, value } = await reader.read()
                if (done) break

                const chunk = decoder.decode(value, { stream: true })
                const lines = chunk.split('\n\n')

                for (const line of lines) {
                    if (line.startsWith('data: ')) {
                        try {
                            const data = JSON.parse(line.slice(6))

                            if (data.type === 'token') {
                                fullContent += data.content
                                // Hide ---SUGGESTIONS--- part from visible content
                                const visibleContent = fullContent.split('---SUGGESTIONS---')[0]

                                setMessages(prev => prev.map(msg =>
                                    msg.id === assistantId
                                        ? { ...msg, content: visibleContent }
                                        : msg
                                ))
                            } else if (data.type === 'suggestions') {
                                setMessages(prev => prev.map(msg =>
                                    msg.id === assistantId
                                        ? { ...msg, suggestions: data.items }
                                        : msg
                                ))
                            } else if (data.type === 'done') {
                                // Update final language if needed
                                setMessages(prev => prev.map(msg =>
                                    msg.id === assistantId
                                        ? { ...msg, language: data.language === 'arabic' ? 'ar' : 'en' }
                                        : msg
                                ))
                            }
                        } catch (e) {
                            console.error('Error parsing SSE:', e)
                        }
                    }
                }
            }
        } catch (error) {
            console.error('Chat error:', error)
            // Add error message
            const errorMessage: Message = {
                id: `error-${Date.now()}`,
                content: t('chat.error'),
                role: 'assistant',
                language: language as 'ar' | 'en',
                timestamp: new Date()
            }
            setMessages(prev => [...prev, errorMessage])
        } finally {
            setIsLoading(false)
        }
    }

    const clearChat = () => {
        setMessages([])
    }

    const SuggestionButton = ({ text, onClick }: { text: string, onClick: () => void }) => (
        <button
            onClick={onClick}
            className="px-4 py-2 bg-gray-100 hover:bg-black hover:text-white text-gray-800 text-sm rounded-2xl transition-all duration-200 border border-gray-200 text-left whitespace-normal break-words h-auto max-w-full leading-relaxed"
        >
            {text}
        </button>
    )

    return (
        <>
            {/* Floating Chat Button */}
            <motion.button
                onClick={() => setIsOpen(true)}
                className={`fixed bottom-6 z-50 w-14 h-14 rounded-full bg-black text-white shadow-lg hover:shadow-black/25 flex items-center justify-center ${isOpen ? 'hidden' : ''} ${language === 'ar' ? 'left-6' : 'right-6'}`}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                aria-label="Open chat"
            >
                <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="w-6 h-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                >
                    <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"
                    />
                </svg>
            </motion.button>

            {/* Chat Modal */}
            <AnimatePresence>
                {isOpen && (
                    <>
                        {/* Backdrop for Desktop */}
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            onClick={() => setIsOpen(false)}
                            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 hidden md:block"
                        />

                        {/* Chat Window */}
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                            className={`fixed z-50 flex flex-col bg-white shadow-2xl overflow-hidden
                                md:bottom-24 md:w-[400px] md:h-[600px] md:rounded-2xl md:border md:border-gray-200
                                md:top-auto
                                ${language === 'ar' ? 'md:left-6 md:right-auto' : 'md:right-6 md:left-auto'}
                                inset-0 w-full h-full rounded-none`} // Full screen on mobile, fixed placement on desktop
                            dir={language === 'ar' ? 'rtl' : 'ltr'}
                        >
                            {/* Header */}
                            <div className="flex items-center justify-between px-4 py-4 bg-black text-white shrink-0">
                                <div className="flex items-center gap-3">
                                    {/* AI Icon */}
                                    <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                                            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold text-sm tracking-wide">{t('chat.header')}</h3>
                                        <div className="flex items-center gap-1.5 opacity-80">
                                            <span className={`w-1.5 h-1.5 rounded-full ${isInitialized ? 'bg-green-400' : 'bg-yellow-400'}`} />
                                            <p className="text-xs font-light">
                                                {isInitialized ? t('chat.statusOnline') : t('chat.statusConnecting')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex items-center gap-1">
                                    {messages.length > 0 && (
                                        <button onClick={clearChat} className="p-2 rounded-full hover:bg-white/20 transition-colors" title="Clear chat">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    )}
                                    <button onClick={() => setIsOpen(false)} className="p-2 rounded-full hover:bg-white/20 transition-colors">
                                        <svg xmlns="http://www.w3.org/2000/svg" className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>
                                </div>
                            </div>

                            {/* Messages Container */}
                            <div className="flex-1 overflow-y-auto scrollbar-hide p-4 space-y-6 bg-white text-left">
                                {/* Welcome State */}
                                {messages.length === 0 && (
                                    <div className="h-full flex flex-col items-center justify-center p-4">
                                        <div className="w-16 h-16 rounded-full bg-gray-50 flex items-center justify-center mb-6">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-black" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                            </svg>
                                        </div>
                                        <h2 className="text-xl font-bold text-black mb-2 text-center">{t('chat.welcomeTitle')}</h2>
                                        <p className="text-gray-500 text-center text-sm mb-8">
                                            {t('chat.welcomeDesc')}
                                        </p>

                                        <div className="flex flex-wrap gap-2 justify-center w-full max-w-sm">
                                            {initialSuggestions.map((suggestion, i) => (
                                                <SuggestionButton
                                                    key={i}
                                                    text={suggestion}
                                                    onClick={() => sendMessage(suggestion)}
                                                />
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Message List */}
                                <div className="space-y-6">
                                    {messages.map((message, index) => (
                                        <div key={message.id} className="space-y-3">
                                            <ChatMessage
                                                message={message}
                                                isLatest={index === messages.length - 1}
                                            />
                                            {/* Smart Suggestions */}
                                            {message.role === 'assistant' && message.suggestions && index === messages.length - 1 && (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    className={`flex flex-wrap gap-2 ${message.language === 'ar' ? 'pr-11' : 'pl-11'}`}
                                                >
                                                    {message.suggestions.map((s, i) => (
                                                        <SuggestionButton
                                                            key={i}
                                                            text={s}
                                                            onClick={() => sendMessage(s)}
                                                        />
                                                    ))}
                                                </motion.div>
                                            )}
                                        </div>
                                    ))}
                                </div>

                                {/* Loading State */}
                                {isLoading && (
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-black flex items-center justify-center shrink-0">
                                            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-white" viewBox="0 0 20 20" fill="currentColor">
                                                <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                                            </svg>
                                        </div>
                                        <div className="flex gap-1.5 bg-gray-100 rounded-full px-4 py-3">
                                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" />
                                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                            <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                        </div>
                                    </div>
                                )}

                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area */}
                            <ChatInput onSend={sendMessage} isLoading={isLoading} />
                        </motion.div>
                    </>
                )}
            </AnimatePresence>
        </>
    )
}
