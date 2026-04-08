import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { addBadge } from '@/lib/server/parking'

export const runtime = 'nodejs'

const schema = z.object({
  matricula: z.string().min(1),
  cpf: z.string().min(1),
  ownerName: z.string().min(1),
  department: z.string().min(1),
  role: z.enum(['diretoria', 'coordenador', 'funcionario', 'medico', 'enfermeiro', 'tecnico']),
  isActive: z.boolean().default(true),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })

    const body = await request.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const result = await addBadge(parsed.data)
    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao cadastrar usuario.' }, { status: 500 })
  }
}
