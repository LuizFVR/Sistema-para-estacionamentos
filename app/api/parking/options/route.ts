import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { getVehicleOptions } from '@/lib/server/parking'

export const runtime = 'nodejs'

const schema = z.object({
  mode: z.enum(['authorized', 'parked']),
  identifier: z.string().min(1),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })

    const parsed = schema.safeParse({
      mode: request.nextUrl.searchParams.get('mode'),
      identifier: request.nextUrl.searchParams.get('identifier'),
    })

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Parametros invalidos.' }, { status: 400 })
    }

    const options = await getVehicleOptions(parsed.data.mode, parsed.data.identifier)
    return NextResponse.json({ success: true, options })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao consultar opcoes de veiculo.' }, { status: 500 })
  }
}
