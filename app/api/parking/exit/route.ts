import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { registerExit } from '@/lib/server/parking'
import { createAuditLog } from '@/lib/server/audit'

export const runtime = 'nodejs'

const schema = z.object({
  identifier: z.string().min(1),
  selectedPlate: z.string().optional(),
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

    const result = await registerExit({ ...parsed.data, performedBy: session.sub })

    if (result.success && result.vehicle) {
      await createAuditLog(
        session.sub,
        'VEHICLE_EXIT',
        'PARKING',
        result.vehicle.id,
        `Saída do veículo placa ${result.vehicle.plate} (Código ID: ${parsed.data.identifier})`
      )
    }

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao registrar saida.' }, { status: 500 })
  }
}
