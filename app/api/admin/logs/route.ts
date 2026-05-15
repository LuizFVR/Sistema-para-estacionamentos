import { NextRequest, NextResponse } from 'next/server'
import { getAuditLogs } from '@/lib/server/audit'
import { getRequestSession } from '@/lib/server/auth'
import { z } from 'zod'

export const runtime = 'nodejs'

const getQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const parsed = getQuerySchema.safeParse(Object.fromEntries(searchParams))

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Parametros invalidos.' }, { status: 400 })
    }

    const result = await getAuditLogs(session, parsed.data.page, parsed.data.limit)

    return NextResponse.json(result)
  } catch (error: unknown) {
    console.error('Falha ao buscar logs de auditoria:', error)
    return NextResponse.json({ success: false, message: 'Erro interno ao buscar logs.' }, { status: 500 })
  }
}
