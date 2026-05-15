import bcrypt from 'bcryptjs'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/lib/prisma'
import { createSessionToken, setAuthCookie } from '@/lib/server/auth'
import { createAuditLog } from '@/lib/server/audit'
import {
  checkLoginRateLimit,
  clearLoginFailures,
  registerLoginFailure,
} from '@/lib/server/login-rate-limit'

export const runtime = 'nodejs'

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

function isMockAuthEnabled(): boolean {
  return process.env.MOCK_AUTH_ENABLED === 'true'
}

function ensureMockAuthAllowed(): void {
  if (process.env.NODE_ENV === 'production' && isMockAuthEnabled()) {
    throw new Error('MOCK_AUTH_ENABLED cannot be true in production.')
  }
}

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0]?.trim() || 'unknown'
  }

  return request.headers.get('x-real-ip')?.trim() || 'unknown'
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
    ensureMockAuthAllowed()

    const body = await request.json()
    const parsed = loginSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ success: false, message: 'Payload invalido.' }, { status: 400 })
    }

    const username = parsed.data.username.trim().toLowerCase()
    const password = parsed.data.password
    const clientIp = getClientIp(request)
    const rateLimitKey = `${clientIp}:${username}`
    const rateLimit = checkLoginRateLimit(rateLimitKey)

    if (!rateLimit.allowed) {
      const retryAfter = String(rateLimit.retryAfterSeconds ?? 60)
      return NextResponse.json(
        { success: false, message: 'Muitas tentativas. Tente novamente em instantes.' },
        {
          status: 429,
          headers: { 'Retry-After': retryAfter },
        },
      )
    }

    if (isMockAuthEnabled()) {
      const mock = getMockAuthConfig()

      if (username !== mock.username || password !== mock.password) {
        registerLoginFailure(rateLimitKey)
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
      clearLoginFailures(rateLimitKey)
      return response
    }

    const user = await prisma.user.findUnique({
      where: { username },
    })

    if (!user) {
      registerLoginFailure(rateLimitKey)
      return NextResponse.json({ success: false, message: 'Usuario ou senha invalidos.' }, { status: 401 })
    }

    const matches = await bcrypt.compare(password, user.passwordHash)
    if (!matches) {
      registerLoginFailure(rateLimitKey)
      return NextResponse.json({ success: false, message: 'Usuario ou senha invalidos.' }, { status: 401 })
    }

    if (!user.isActive) {
      registerLoginFailure(rateLimitKey)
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
      `Login efetuado pelo IP: ${clientIp}`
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
    clearLoginFailures(rateLimitKey)

    return response
  } catch {
    return NextResponse.json({ success: false, message: 'Falha interna no login.' }, { status: 500 })
  }
}
