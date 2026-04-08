import { NextResponse } from 'next/server'
import { clearAuthCookie } from '@/lib/server/auth'

export const runtime = 'nodejs'

export async function POST() {
  const response = NextResponse.json({ success: true, message: 'Logout realizado.' })
  clearAuthCookie(response)
  return response
}
