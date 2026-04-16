import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { createSessionToken, setAuthCookie } from '@/lib/server/auth'
import { createAuditLog } from '@/lib/server/audit'

export const runtime = 'nodejs'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

function isMockAuthEnabled(): boolean {
  return process.env.MOCK_AUTH_ENABLED === 'true'
}

function getMockAuthConfig() {
  const username = process.env.MOCK_AUTH_USERNAME?.trim().toLowerCase()
  const password = process.env.MOCK_AUTH_PASSWORD
  const name = process.env.MOCK_AUTH_NAME?.trim()
  const department = process.env.MOCK_AUTH_DEPARTMENT?.trim()
  const role = process.env.MOCK_AUTH_ROLE as
    | 'coordenador'
    | 'porteiro'
    | 'rh'
    | undefined

  if (!username || !password || !name || !department || !role) {
    throw new Error('Mock auth is enabled but MOCK_AUTH_* variables are incomplete.')
  }

  return { username, password, name, department, role }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const parsed = loginSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const username = parsed.data.username.trim().toLowerCase()
    const password = parsed.data.password

    if (isMockAuthEnabled()) {
      const mock = getMockAuthConfig()

      if (username !== mock.username || password !== mock.password) {
        return NextResponse.json({ success: false, message: 'Usuario ou senha invalidos.' }, { status: 401 })
      }

      const token = await createSessionToken({
        userId: 'mock-admin',
        username: mock.username,
        role: mock.role,
      })

      const response = NextResponse.json({
        success: true,
        message: 'Login mocado realizado com sucesso.',
        user: {
          id: 'mock-admin',
          username: mock.username,
          name: mock.name,
          role: mock.role,
          department: mock.department,
          isActive: true,
        },
      })

      setAuthCookie(response, token)
      return response
    }

    const user = await prisma.user.findUnique({
      where: { username },
    })

    if (!user) {
      return NextResponse.json({ success: false, message: 'Usuario ou senha invalidos.' }, { status: 401 })
    }

    const matches = await bcrypt.compare(password, user.passwordHash)
    if (!matches) {
      return NextResponse.json({ success: false, message: 'Usuario ou senha invalidos.' }, { status: 401 })
    }

    if (!user.isActive) {
      return NextResponse.json({ success: false, message: 'Usuario desativado.' }, { status: 403 })
    }

    const token = await createSessionToken({
      userId: user.id,
      username: user.username,
      role: user.role,
    })

    await createAuditLog(
      user.id,
      'LOGIN',
      'AUTH',
      user.id,
      `Login efetuado pelo IP: ${request.headers.get('x-forwarded-for') || request.headers.get('host') || 'Desconhecido'}`
    )

    const response = NextResponse.json({
      success: true,
      message: 'Login realizado com sucesso.',
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
      },
    })

    setAuthCookie(response, token)

    return response
  } catch {
    return NextResponse.json({ success: false, message: 'Falha interna no login.' }, { status: 500 })
  }
}
