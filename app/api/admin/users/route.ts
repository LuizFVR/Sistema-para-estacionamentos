import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { createSystemUser, listSystemUsers } from '@/lib/server/system-users'
import { createAuditLog } from '@/lib/server/audit'

export const runtime = 'nodejs'

const createSchema = z.object({
  username: z.string().min(1),
  name: z.string().min(1),
  department: z.string().min(1),
  role: z.enum(['coordenador', 'porteiro', 'rh']),
  password: z.string().min(8),
  isActive: z.boolean().default(true),
})

function deny() {
  return NextResponse.json({ success: false, message: 'Acesso restrito a cargos de lideranca (Coordenador/RH).' }, { status: 403 })
}

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') return deny()

    const users = await listSystemUsers()
    return NextResponse.json({ success: true, users })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao listar usuarios.' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') return deny()

    const body = await request.json()
    const parsed = createSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const result = await createSystemUser(parsed.data)

    if (result.success && result.user) {
      await createAuditLog(
        session.sub,
        'CREATE_USER',
        'USER',
        result.user.id,
        `Usuário criado: ${result.user.name} (Login: ${result.user.username})`,
      )
    }

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao criar usuario.' }, { status: 500 })
  }
}