import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { deleteBadge, updateBadge } from '@/lib/server/parking'
import { isValidCpf } from '@/lib/utils'

export const runtime = 'nodejs'

const cpfDigitsSchema = z
  .string()
  .trim()
  .transform((value) => value.replace(/\D/g, ''))
  .refine((value) => value.length === 11, { message: 'CPF invalido.' })
  .refine((value) => isValidCpf(value), { message: 'CPF invalido.' })

const updateSchema = z.object({
  matricula: z.string().trim().min(3).max(30).optional(),
  cpf: cpfDigitsSchema.optional(),
  ownerName: z.string().trim().min(3).max(120).optional(),
  department: z.string().trim().min(2).max(80).optional(),
  role: z
    .enum([
      'medico',
      'anestesista',
      'enfermagem',
      'fisioterapeuta',
      'recepcao',
      'equipe_limpeza',
      'equipe_manutencao',
      'ti',
    ])
    .optional(),
  isActive: z.boolean().optional(),
})

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const { id } = await context.params
    const body = await request.json()
    const parsed = updateSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const result = await updateBadge(id, parsed.data)
    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao atualizar cadastro.' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const { id } = await context.params
    const result = await deleteBadge(id)

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao excluir cadastro.' }, { status: 500 })
  }
}
