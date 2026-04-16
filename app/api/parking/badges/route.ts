import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { addBadge } from '@/lib/server/parking'
import { createAuditLog } from '@/lib/server/audit'

export const runtime = 'nodejs'

const schema = z.object({
  matricula: z.string().min(1),
  cpf: z.string().min(1),
  ownerName: z.string().min(1),
  department: z.string().min(1),
  role: z.enum([
    'medico',
    'anestesista',
    'enfermagem',
    'fisioterapeuta',
    'recepcao',
    'equipe_limpeza',
    'equipe_manutencao',
    'ti',
  ]),
  isActive: z.boolean().default(true),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const body = await request.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const result = await addBadge(parsed.data)

    if (result.success && result.badge) {
       await createAuditLog(
        session.sub,
        'CREATE_BADGE',
        'BADGE',
        result.badge.id,
        `Criado usuário de estacionamento (Crachá): ${result.badge.ownerName} (Matrícula: ${result.badge.matricula})`
      )
    }

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao cadastrar usuario.' }, { status: 500 })
  }
}
