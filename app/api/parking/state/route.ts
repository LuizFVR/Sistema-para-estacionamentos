import { NextRequest, NextResponse } from 'next/server'
import { getRequestSession } from '@/lib/server/auth'
import { getParkingState } from '@/lib/server/parking'

export const runtime = 'nodejs'

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })

    const state = await getParkingState()
    return NextResponse.json({ success: true, ...state })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao carregar estado do estacionamento.' }, { status: 500 })
  }
}
