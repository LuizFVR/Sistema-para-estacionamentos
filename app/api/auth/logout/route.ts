import { NextRequest, NextResponse } from 'next/server'
import { clearAuthCookie, getRequestSession } from '@/lib/server/auth'
import { createAuditLog } from '@/lib/server/audit'

export const runtime = 'nodejs'

export async function POST(request: NextRequest) {
  const session = await getRequestSession(request)
  
  if (session) {
    await createAuditLog(
      session.sub,
      'LOGOUT',
      'AUTH',
      session.sub,
      `Logout efetuado`
    )
  }

  const response = NextResponse.json({ success: true, message: 'Logout realizado.' })
  clearAuthCookie(response)
  return response
}
