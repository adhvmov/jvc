import { NextRequest, NextResponse } from 'next/server'

const API_URL = process.env.API_URL || 'http://localhost:4000'

export async function GET(request: NextRequest) {
    try {
        const response = await fetch(`${API_URL}/api/chat/status`, {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
        })

        const data = await response.json()
        return NextResponse.json(data, { status: response.status })
    } catch (error) {
        console.error('[API Proxy] Chat status error:', error)
        return NextResponse.json(
            {
                initialized: false,
                error: 'Service temporarily unavailable'
            },
            { status: 500 }
        )
    }
}
