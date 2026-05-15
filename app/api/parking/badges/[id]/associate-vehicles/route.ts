import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { associateVehicles } from '@/lib/server/parking'

export const runtime = 'nodejs'

const plateSchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => /^(?:[A-Z]{3}[0-9][A-Z][0-9]{2}|[A-Z]{3}-?[0-9]{4})$/.test(value), {
    message: 'Placa invalida.',
  })

const schema = z.object({
  vehicles: z.array(
    z.object({
      vehicleType: z.enum(['carro', 'moto', 'van']),
      model: z.string().trim().min(1).max(60),
      color: z.string().trim().min(1).max(40),
      plate: plateSchema,
    }),
  ).min(1).max(5),
})

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const { id } = await context.params
    const body = await request.json()
    const parsed = schema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const result = await associateVehicles(id, parsed.data.vehicles)
    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao associar veiculos.' }, { status: 500 })
  }
}
