import { NextRequest, NextResponse } from 'next/server'

const API_URL = process.env.API_URL || 'http://localhost:4000'

export async function POST(request: NextRequest) {
    try {
        const body = await request.json()

        const response = await fetch(`${API_URL}/api/chat`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(body),
        })

        const data = await response.json()
        return NextResponse.json(data, { status: response.status })
    } catch (error) {
        console.error('[API Proxy] Chat error:', error)
        return NextResponse.json(
            {
                response: 'Service temporarily unavailable. Please try again later.',
                language: 'english',
                error: true
            },
            { status: 500 }
        )
    }
}
