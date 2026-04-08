import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { getRequestSession } from '@/lib/server/auth'
import { searchByPlate } from '@/lib/server/parking'

export const runtime = 'nodejs'

const schema = z.object({
  plate: z.string().min(1),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })

    const parsed = schema.safeParse({ plate: request.nextUrl.searchParams.get('plate') })
    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Parametro invalido.' }, { status: 400 })
    }

    const vehicles = await searchByPlate(parsed.data.plate)
    return NextResponse.json({ success: true, vehicles })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao pesquisar placa.' }, { status: 500 })
  }
}
