import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { deactivateSystemUser, updateSystemUser } from '@/lib/server/system-users'
import { createAuditLog } from '@/lib/server/audit'

export const runtime = 'nodejs'

const updateSchema = z.object({
  name: z.string().min(1).optional(),
  department: z.string().min(1).optional(),
  role: z.enum(['coordenador', 'porteiro', 'rh']).optional(),
  isActive: z.boolean().optional(),
  password: z.string().optional(),
})

function deny() {
  return NextResponse.json({ success: false, message: 'Acesso restrito a cargos de lideranca (Coordenador/RH).' }, { status: 403 })
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') return deny()

    const { id } = await context.params
    if (id === session.sub) {
      return NextResponse.json({ success: false, message: 'Nao e permitido editar o proprio usuario por esta tela.' }, { status: 400 })
    }

    const body = await request.json()
    const parsed = updateSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const result = await updateSystemUser(id, parsed.data)

    if (result.success) {
      await createAuditLog(
        session.sub,
        'UPDATE_USER',
        'USER',
        id,
        `Usuário atualizado: ${result.user?.name ?? id}`,
      )
    }

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao atualizar usuario.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') return deny()

    const { id } = await context.params
    if (id === session.sub) {
      return NextResponse.json({ success: false, message: 'Nao e permitido desativar o proprio usuario.' }, { status: 400 })
    }

    const result = await deactivateSystemUser(id)

    if (result.success) {
      await createAuditLog(session.sub, 'DEACTIVATE_USER', 'USER', id, `Usuário desativado`)
    }

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao desativar usuario.' }, { status: 500 })
  }
}