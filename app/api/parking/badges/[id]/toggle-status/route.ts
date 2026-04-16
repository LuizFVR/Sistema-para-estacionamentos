import { NextRequest, NextResponse } from 'next/server'
import { getRequestSession } from '@/lib/server/auth'
import { toggleBadgeStatus } from '@/lib/server/parking'

export const runtime = 'nodejs'

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const { id } = await context.params
    const result = await toggleBadgeStatus(id)
    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao alterar status do cadastro.' }, { status: 500 })
  }
}
