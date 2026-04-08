import { SignJWT, jwtVerify, type JWTPayload } from 'jose'
import type { NextRequest, NextResponse } from 'next/server'

export const AUTH_COOKIE_NAME = 'est_session'
const SESSION_TTL_SECONDS = 60 * 60 * 8

interface SessionPayload extends JWTPayload {
  sub: string
  username: string
  role: string
}

function getJwtSecret(): Uint8Array {
  const raw = process.env.AUTH_JWT_SECRET
  if (!raw || raw.length < 32) {
    throw new Error('AUTH_JWT_SECRET is missing or too short (min 32 chars).')
  }

  return new TextEncoder().encode(raw)
}

export async function createSessionToken(payload: {
  userId: string
  username: string
  role: string
}): Promise<string> {
  const now = Math.floor(Date.now() / 1000)

  return new SignJWT({
    username: payload.username,
    role: payload.role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt(now)
    .setNotBefore(now)
    .setExpirationTime(now + SESSION_TTL_SECONDS)
    .setIssuer('sistema-est')
    .setSubject(payload.userId)
    .sign(getJwtSecret())
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret(), {
      issuer: 'sistema-est',
    })

    const sessionPayload = payload as SessionPayload
    if (!sessionPayload.sub || !sessionPayload.username || !sessionPayload.role) {
      return null
    }

    return sessionPayload
  } catch {
    return null
  }
}

export function setAuthCookie(response: NextResponse, token: string): void {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: SESSION_TTL_SECONDS,
    path: '/',
  })
}

export function clearAuthCookie(response: NextResponse): void {
  response.cookies.set({
    name: AUTH_COOKIE_NAME,
    value: '',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    expires: new Date(0),
    path: '/',
  })
}

export async function getRequestSession(request: NextRequest): Promise<SessionPayload | null> {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value
  if (!token) return null
  return verifySessionToken(token)
}
