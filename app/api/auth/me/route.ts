import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getRequestSession } from '@/lib/server/auth'

export const runtime = 'nodejs'

function isMockAuthEnabled(): boolean {
  return process.env.MOCK_AUTH_ENABLED === 'true'
}

function ensureMockAuthAllowed(): void {
  if (process.env.NODE_ENV === 'production' && isMockAuthEnabled()) {
    throw new Error('MOCK_AUTH_ENABLED cannot be true in production.')
  }
}

function getMockAuthProfile() {
  const username = process.env.MOCK_AUTH_USERNAME?.trim().toLowerCase()
  const name = process.env.MOCK_AUTH_NAME?.trim()
  const department = process.env.MOCK_AUTH_DEPARTMENT?.trim()
  const role = process.env.MOCK_AUTH_ROLE as
    | 'coordenador'
    | 'porteiro'
    | 'rh'
    | undefined

  if (!username || !name || !department || !role) {
    throw new Error('Mock auth is enabled but MOCK_AUTH_* variables are incomplete.')
  }

  return { username, name, department, role }
}

export async function GET(request: NextRequest) {
  try {
    ensureMockAuthAllowed()

    const session = await getRequestSession(request)
    if (!session?.sub) {
      return NextResponse.json({ success: false, message: 'Nao autenticado.' }, { status: 401 })
    }

    if (isMockAuthEnabled() && session.sub === 'mock-admin') {
      const mock = getMockAuthProfile()

      return NextResponse.json({
        success: true,
        user: {
          id: 'mock-admin',
          username: mock.username,
          name: mock.name,
          role: mock.role,
          department: mock.department,
          isActive: true,
        },
      })
    }

    const user = await prisma.user.findUnique({ where: { id: session.sub } })

    if (!user || !user.isActive) {
      return NextResponse.json({ success: false, message: 'Sessao invalida.' }, { status: 401 })
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
      },
    })
  } catch {
    return NextResponse.json({ success: false, message: 'Falha ao consultar sessao.' }, { status: 500 })
  }
}
