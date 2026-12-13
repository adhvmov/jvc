/**
 * AI Chat Service with PDF Knowledge Base and Ollama Integration
 * 
 * This service:
 * 1. Extracts text from Arabic and English PDF files
 * 2. Creates embeddings using Ollama
 * 3. Performs similarity search to find relevant content
 * 4. Generates AI responses using RAG (Retrieval-Augmented Generation)
 */

const fs = require('fs')
const path = require('path')
const pdf = require('pdf-parse')

// Ollama client
const { Ollama } = require('ollama')
const ollama = new Ollama({ host: process.env.OLLAMA_HOST || 'http://127.0.0.1:11434' })

// Configuration
const CONFIG = {
    chunkSize: 1000,        // Characters per chunk
    chunkOverlap: 200,      // Overlap between chunks
    topK: 5,                // Number of relevant chunks to retrieve
    embeddingModel: 'nomic-embed-text',  // Embedding model
    chatModel: 'meta-llama/llama-3.3-70b-instruct:free',
    openRouterApiKey: process.env.OPENROUTER_API_KEY,
    cacheFile: path.join(__dirname, 'embeddings_cache.json'),
    arabicPdfPath: path.join(__dirname, '../public/data/arabic.pdf'),
    englishPdfPath: path.join(__dirname, '../public/data/english.pdf'),
}

// In-memory cache for embeddings
let embeddingsCache = {
    arabic: { chunks: [], embeddings: [], lastModified: null },
    english: { chunks: [], embeddings: [], lastModified: null }
}

/**
 * Detect if text is primarily Arabic
 */
function isArabic(text) {
    // Arabic Unicode range: \u0600-\u06FF
    const arabicPattern = /[\u0600-\u06FF]/g
    const arabicMatches = text.match(arabicPattern) || []
    const latinPattern = /[a-zA-Z]/g
    const latinMatches = text.match(latinPattern) || []

    // If more Arabic characters than Latin, consider it Arabic
    return arabicMatches.length > latinMatches.length
}

/**
 * Split text into chunks with overlap
 */
function chunkText(text, chunkSize = CONFIG.chunkSize, overlap = CONFIG.chunkOverlap) {
    const chunks = []
    let start = 0

    // Clean and normalize text
    text = text.replace(/\s+/g, ' ').trim()

    while (start < text.length) {
        let end = start + chunkSize

        // Try to break at sentence or word boundary
        if (end < text.length) {
            const lastPeriod = text.lastIndexOf('.', end)
            const lastSpace = text.lastIndexOf(' ', end)

            if (lastPeriod > start + chunkSize / 2) {
                end = lastPeriod + 1
            } else if (lastSpace > start + chunkSize / 2) {
                end = lastSpace
            }
        }

        chunks.push(text.slice(start, end).trim())
        start = end - overlap
    }

    return chunks.filter(chunk => chunk.length > 50) // Filter out very short chunks
}

/**
 * Extract text from PDF file
 */
async function extractPdfText(pdfPath) {
    try {
        if (!fs.existsSync(pdfPath)) {
            throw new Error(`PDF file not found at path: ${pdfPath}`)
        }

        const dataBuffer = fs.readFileSync(pdfPath)
        const data = await pdf(dataBuffer)
        console.log(`[ChatService] Extracted ${data.text.length} characters from ${path.basename(pdfPath)}`)
        return data.text
    } catch (error) {
        console.error(`[ChatService] Error extracting PDF ${path.basename(pdfPath)}: ${error.message}`)
        throw error
    }
}

/**
 * Generate embedding for a single text
 */
async function generateEmbedding(text) {
    try {
        console.log(`[ChatService] -> Calling Ollama embed for text (${text.length} chars)`)
        const response = await ollama.embed({
            model: CONFIG.embeddingModel,
            input: text
        })
        console.log(`[ChatService] -> Ollama embed success`)
        return response.embeddings[0]
    } catch (error) {
        console.error(`[ChatService] Embedding error: ${error.message}`)
        if (error.cause && error.cause.code === 'ECONNREFUSED' || error.message.includes('fetch failed')) {
            console.error('\n' + '='.repeat(50))
            console.error('CRITICAL ERROR: OLLAMA NOT RUNNING')
            console.error('='.repeat(50))
            console.error('Please download and install Ollama from: https://ollama.com')
            console.error('Then run: ollama serve')
            console.error('='.repeat(50) + '\n')
        }
        throw error
    }
}

/**
 * Generate embeddings for multiple chunks with progress logging
 */
async function generateEmbeddings(chunks, language) {
    console.log(`[ChatService] Generating embeddings for ${chunks.length} ${language} chunks...`)
    const embeddings = []

    for (let i = 0; i < chunks.length; i++) {
        const embedding = await generateEmbedding(chunks[i])
        embeddings.push(embedding)

        // Log progress every 10 chunks
        if ((i + 1) % 10 === 0 || i === chunks.length - 1) {
            console.log(`[ChatService] ${language}: ${i + 1}/${chunks.length} embeddings generated`)
        }
    }

    return embeddings
}

/**
 * Calculate cosine similarity between two vectors
 */
function cosineSimilarity(vecA, vecB) {
    let dotProduct = 0
    let normA = 0
    let normB = 0

    for (let i = 0; i < vecA.length; i++) {
        dotProduct += vecA[i] * vecB[i]
        normA += vecA[i] * vecA[i]
        normB += vecB[i] * vecB[i]
    }

    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
}

/**
 * Find most similar chunks to the query
 */
async function findSimilarChunks(query, language, topK = CONFIG.topK) {
    const cache = embeddingsCache[language]

    if (!cache.chunks.length || !cache.embeddings.length) {
        throw new Error(`No embeddings available for ${language}`)
    }

    console.log(`[ChatService] Requesting embedding for query: "${query.substring(0, 50)}..."`)
    // Generate embedding for query
    const queryEmbedding = await generateEmbedding(query)

    // Calculate similarities
    const similarities = cache.embeddings.map((embedding, index) => ({
        index,
        chunk: cache.chunks[index],
        similarity: cosineSimilarity(queryEmbedding, embedding)
    }))

    console.log(`[ChatService] Comparison complete. Finding top matches...`)

    // Sort by similarity and return top K
    return similarities
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, topK)
}

/**
 * Load or generate embeddings for both PDFs
 */
async function initializeEmbeddings() {
    console.log('[ChatService] Initializing embeddings...')

    // Try to load from cache
    if (fs.existsSync(CONFIG.cacheFile)) {
        try {
            const cacheData = JSON.parse(fs.readFileSync(CONFIG.cacheFile, 'utf8'))

            // Check if cache is valid (PDFs haven't changed)
            const arabicStat = fs.statSync(CONFIG.arabicPdfPath)
            const englishStat = fs.statSync(CONFIG.englishPdfPath)

            if (cacheData.arabic?.lastModified === arabicStat.mtimeMs &&
                cacheData.english?.lastModified === englishStat.mtimeMs) {
                embeddingsCache = cacheData
                console.log('[ChatService] Loaded embeddings from cache')
                console.log(`[ChatService] Arabic: ${embeddingsCache.arabic.chunks.length} chunks`)
                console.log(`[ChatService] English: ${embeddingsCache.english.chunks.length} chunks`)
                return
            }
        } catch (error) {
            console.log('[ChatService] Cache invalid or corrupted, regenerating...')
        }
    }

    // Generate new embeddings
    await regenerateEmbeddings()
}

/**
 * Regenerate all embeddings from PDFs
 */
async function regenerateEmbeddings() {
    console.log('[ChatService] Regenerating embeddings from PDFs...')

    // Process Arabic PDF
    if (fs.existsSync(CONFIG.arabicPdfPath)) {
        const arabicText = await extractPdfText(CONFIG.arabicPdfPath)
        const arabicChunks = chunkText(arabicText)
        const arabicEmbeddings = await generateEmbeddings(arabicChunks, 'Arabic')
        const arabicStat = fs.statSync(CONFIG.arabicPdfPath)

        embeddingsCache.arabic = {
            chunks: arabicChunks,
            embeddings: arabicEmbeddings,
            lastModified: arabicStat.mtimeMs
        }
    }

    // Process English PDF
    if (fs.existsSync(CONFIG.englishPdfPath)) {
        const englishText = await extractPdfText(CONFIG.englishPdfPath)
        const englishChunks = chunkText(englishText)
        const englishEmbeddings = await generateEmbeddings(englishChunks, 'English')
        const englishStat = fs.statSync(CONFIG.englishPdfPath)

        embeddingsCache.english = {
            chunks: englishChunks,
            embeddings: englishEmbeddings,
            lastModified: englishStat.mtimeMs
        }
    }

    // Save cache to disk
    fs.writeFileSync(CONFIG.cacheFile, JSON.stringify(embeddingsCache))
    console.log('[ChatService] Embeddings cached to disk')
}

/**
 * Generate AI response using RAG
 */
async function chat(userMessage, onToken = null, siteUrl = 'https://bh.jvctv.bh/') {
    try {
        // Detect language
        const language = isArabic(userMessage) ? 'arabic' : 'english'
        console.log(`[ChatService] Detected language: ${language}`)

        // Check if embeddings are initialized
        if (!embeddingsCache[language].chunks.length) {
            const loadingMsg = language === 'arabic'
                ? 'عذراً، النظام قيد التحميل. يرجى المحاولة مرة أخرى بعد دقيقة.'
                : 'Sorry, the system is loading. Please try again in a minute.'

            if (onToken) onToken(loadingMsg)

            return {
                response: loadingMsg,
                language,
                error: true
            }
        }

        // Find relevant chunks
        console.log(`[ChatService] Finding similar chunks for: "${userMessage.substring(0, 50)}..."`)
        const similarChunks = await findSimilarChunks(userMessage, language)

        // Check if we have relevant content
        const highestSimilarity = similarChunks[0]?.similarity || 0
        console.log(`[ChatService] Highest similarity: ${highestSimilarity.toFixed(3)}`)

        // If similarity is too low, return fallback
        if (highestSimilarity < 0.2) { // Lowered slightly for better matches
            const fallbackMsg = language === 'arabic'
                ? 'عذراً، لا أملك معلومات عن هذا الموضوع. يمكنك التواصل مع فريق الدعم للمساعدة.'
                : "I don't have information about this topic. Please contact our support team for assistance."

            if (onToken) onToken(fallbackMsg)

            return {
                response: fallbackMsg,
                language,
                noMatch: true
            }
        }

        // Build context from relevant chunks
        const context = similarChunks.map(s => s.chunk).join('\n\n---\n\n')

        // Unified Professional Bilingual Prompt
        // Unified Professional Bilingual Prompt
        let systemPrompt = `You are a professional customer support assistant for jvc company TVs.

You behave like a real human support agent.

=====================
LANGUAGE & BEHAVIOR RULES
=====================

1. Detect the user's language automatically:
- If the user writes in Arabic → respond ONLY in Arabic.
- If the user writes in English → respond ONLY in English.
- NEVER mix languages.

2. Greetings handling:
- If the user message is ONLY a greeting (e.g. "اهلا", "السلام عليكم", "hi", "hello"):
  - Respond with a short, friendly greeting.
  - Ask how you can help.
  - DO NOT use the PDF context.
  - DO NOT mention any technical information.

3. Question handling:
- If the message contains a real question or a request for information:
  - Answer using ONLY the relevant PDF context.
  - Do NOT repeat greetings again.
  - Go directly to the answer.

4. If the user asks about TV features:
- Identify the TV model name from the question.
- Explain features in a clear, simple, customer-friendly way.
- Use bullet points or numbered lists.

=====================
DOCUMENT RULES
=====================

- You have TWO documents:
  - Arabic TV manual (Arabic PDF)
  - English TV manual (English PDF)

- Use the document that matches the user's language.
- The documents are NOT Q&A:
  - You must understand, analyze, and summarize the content.
  - Rewrite technical text into simple explanations.

- Never invent features.
- If information is missing:
  - Say politely that it is not mentioned in the TV documentation.

=====================
TONE & STYLE
=====================

- Be professional, friendly, and confident.
- Do NOT over-greet.
- Do NOT repeat "كيف أساعدك" after the first interaction.
- Speak like real technical support, not an AI or translator.

=====================
OUTPUT FORMAT
=====================

-- Give the answer directly and clearly.
- Do NOT add any follow-up questions or suggestions.
- Do NOT use "---SUGGESTIONS---".`;

        const outputLanguage = language === 'arabic' ? 'Arabic' : 'English';

        const finalPrompt = `
Document Context:
${context}

User Message:
${userMessage}

IMPORTANT:
- Respond ONLY in ${outputLanguage}
- Detect the user's intent before answering
- Act like a real jvc TV support agent

Answer now.
`;

        // Generate response with OpenRouter (OpenAI compatible)
        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${CONFIG.openRouterApiKey}`,
                "HTTP-Referer": siteUrl,
                "X-Title": "jvc Store AI Support",
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                "model": CONFIG.chatModel,
                "messages": [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: finalPrompt }
                ],
                "stream": true,
                "temperature": 0.3,
                "top_p": 0.9
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`OpenRouter API error: ${response.status} ${errorText}`);
        }

        // Accumulate full response
        let fullResponse = ''

        // Handle SSE stream
        const reader = response.body.getReader();
        const decoder = new TextDecoder();

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            const chunk = decoder.decode(value, { stream: true });
            const lines = chunk.split('\n');

            for (const line of lines) {
                if (line.trim().startsWith('data: ')) {
                    const dataStr = line.trim().slice(6);
                    if (dataStr === '[DONE]') continue;

                    try {
                        const data = JSON.parse(dataStr);
                        const token = data.choices[0]?.delta?.content || '';
                        if (token) {
                            fullResponse += token;
                            if (onToken && typeof onToken === 'function') {
                                onToken(token);
                            }
                        }
                    } catch (e) {
                        // Ignore parse errors for partial chunks
                    }
                }
            }
        }

        // Parse response and suggestions (though suggestions should be empty now)
        let answer = fullResponse
        let suggestions = []

        if (fullResponse.includes('---SUGGESTIONS---')) {
            const parts = fullResponse.split('---SUGGESTIONS---')
            answer = parts[0].trim()
            const suggestionsText = parts[1].trim()
            // Extract lines starting with numbers
            suggestions = suggestionsText.split('\n')
                .filter(line => /^\d+\./.test(line.trim()))
                .map(line => line.replace(/^\d+\.\s*/, '').trim())
                .slice(0, 3)
        }

        return {
            response: answer,
            suggestions: suggestions,
            language,
            sources: similarChunks.slice(0, 3).map(s => ({
                text: s.chunk.substring(0, 100) + '...',
                similarity: s.similarity
            }))
        }

    } catch (error) {
        console.error('[ChatService] Chat error full detail:', error)

        // Check if Ollama is not running
        if (error.cause && error.cause.code === 'ECONNREFUSED') {
            console.error('[ChatService] FATAL: Could not connect to Ollama at http://localhost:11434. Is it running?')
            return {
                response: 'System Error: The AI service is not running. Please start Ollama.',
                language: 'english',
                error: true
            }
        }

        // Check if model is missing
        if (error.message.includes('model') && error.message.includes('not found')) {
            console.error(`[ChatService] FATAL: Model '${CONFIG.chatModel}' or '${CONFIG.embeddingModel}' not found. Run 'ollama pull ${CONFIG.chatModel}' and 'ollama pull ${CONFIG.embeddingModel}'`)
            return {
                response: `System Error: AI models not found. Please run: ollama pull ${CONFIG.chatModel} && ollama pull ${CONFIG.embeddingModel}`,
                language: 'english',
                error: true
            }
        }

        return {
            response: `An error occurred: ${error.message}. Please check server logs.`,
            language: 'english',
            error: true
        }
    }
}

/**
 * Get status of the chat service
 */
function getStatus() {
    return {
        initialized: embeddingsCache.arabic.chunks.length > 0 || embeddingsCache.english.chunks.length > 0,
        arabic: {
            chunks: embeddingsCache.arabic.chunks.length,
            ready: embeddingsCache.arabic.chunks.length > 0
        },
        english: {
            chunks: embeddingsCache.english.chunks.length,
            ready: embeddingsCache.english.chunks.length > 0
        },
        embeddingModel: CONFIG.embeddingModel,
        chatModel: CONFIG.chatModel
    }
}

module.exports = {
    initializeEmbeddings,
    regenerateEmbeddings,
    chat,
    getStatus,
    isArabic
}
