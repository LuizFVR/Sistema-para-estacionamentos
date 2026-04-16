import { NextRequest, NextResponse } from 'next/server'
import { getRequestSession } from '@/lib/server/auth'
import { removeAssociatedVehicle } from '@/lib/server/parking'

export const runtime = 'nodejs'

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; vehicleId: string }> },
) {
  try {
    const session = await getRequestSession(request)
    if (!session) return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    if (session.role !== 'coordenador' && session.role !== 'rh') {
      return NextResponse.json({ success: false, message: 'Acesso restrito a lideranca.' }, { status: 403 })
    }

    const { id, vehicleId } = await context.params
    const result = await removeAssociatedVehicle(id, vehicleId)

    return NextResponse.json(result, { status: result.success ? 200 : 400 })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao remover veiculo.' }, { status: 500 })
  }
}