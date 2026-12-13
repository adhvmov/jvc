'use client'

import { motion } from 'framer-motion'

interface Message {
    id: string
    content: string
    role: 'user' | 'assistant'
    language: 'ar' | 'en'
    timestamp: Date
}

interface ChatMessageProps {
    message: Message
    isLatest: boolean
}

export default function ChatMessage({ message, isLatest }: ChatMessageProps) {
    const isUser = message.role === 'user'
    const isRTL = message.language === 'ar'

    const formatTime = (date: Date) => {
        return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    // Custom formatter for message content
    const formatMessage = (content: string) => {
        const lines = content.split('\n')

        return lines.map((line, i) => {
            // Handle empty lines for spacing
            if (!line.trim()) {
                return <div key={i} className="h-2" />
            }

            // Parse bold syntax **text**
            const parts = line.split(/(\*\*.*?\*\*)/g)
            const parsedLine = parts.map((part, j) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                    return <strong key={j} className="font-bold">{part.slice(2, -2)}</strong>
                }
                return part
            })

            // Add spacing for list items (numbered or bullet points)
            const isListItem = /^\d+\.|^-/.test(line.trim())

            return (
                <div
                    key={i}
                    className={`${isListItem ? 'mt-3 mb-1' : 'mb-0.5'} break-words min-w-0 leading-relaxed`}
                >
                    {parsedLine}
                </div>
            )
        })
    }

    return (
        <motion.div
            initial={isLatest ? { opacity: 0, y: 10 } : false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2 }}
            className={`flex items-start gap-3 ${isUser ? 'flex-row-reverse' : ''}`}
        >
            {/* Avatar */}
            <div
                className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${isUser
                    ? 'bg-gray-100 text-gray-500'
                    : 'bg-black text-white'
                    }`}
            >
                {isUser ? (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                        <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
                    </svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
                    </svg>
                )}
            </div>

            {/* Message Bubble */}
            <div
                className={`max-w-[85%] ${isUser ? 'text-right' : 'text-left'}`}
                dir={isRTL ? 'rtl' : 'ltr'}
            >
                <div
                    className={`inline-block px-4 py-3 shadow-sm text-sm ${isUser
                        ? 'bg-black text-white rounded-2xl rounded-tr-none'
                        : 'bg-gray-100 text-gray-900 rounded-2xl rounded-tl-none border border-gray-200'
                        }`}
                >
                    {formatMessage(message.content)}
                </div>
                <p
                    className={`text-[10px] text-gray-400 mt-1 ${isUser ? 'text-right mr-1' : 'text-left ml-1'
                        }`}
                >
                    {formatTime(message.timestamp)}
                </p>
            </div>
        </motion.div>
    )
}
