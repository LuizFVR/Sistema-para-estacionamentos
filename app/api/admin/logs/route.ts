import { NextRequest, NextResponse } from 'next/server'
import { getAuditLogs } from '@/lib/server/audit'
import { z } from 'zod'

const getQuerySchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(50),
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const { page, limit } = getQuerySchema.parse(Object.fromEntries(searchParams))

    const result = await getAuditLogs(request, page, limit)
    
    return NextResponse.json(result)
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    console.error('Falha ao buscar logs de auditoria:', error)
    return NextResponse.json(
      { error: 'Erro interno ao buscar logs' },
      { status: 500 }
    )
  }
}
