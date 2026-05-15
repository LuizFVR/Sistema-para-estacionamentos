import bcrypt from 'bcryptjs'
import type { UserRole } from '@prisma/client'
import { prisma } from '@/lib/prisma'

function normalizeUsername(value: string): string {
  return value.trim().toLowerCase()
}

export async function listSystemUsers() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: {
      id: true,
      username: true,
      name: true,
      department: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  })

  return users
}

export async function createSystemUser(input: {
  username: string
  name: string
  department: string
  role: UserRole
  password: string
  isActive: boolean
}) {
  const username = normalizeUsername(input.username)
  const password = input.password.trim()

  if (password.length < 8) {
    return { success: false, message: 'A senha deve ter no minimo 8 caracteres.' }
  }

  const existing = await prisma.user.findUnique({ where: { username } })
  if (existing) {
    return { success: false, message: 'Ja existe usuario com esse login.' }
  }

  const passwordHash = await bcrypt.hash(password, 10)

  const user = await prisma.user.create({
    data: {
      username,
      name: input.name.trim(),
      department: input.department.trim(),
      role: input.role,
      isActive: input.isActive,
      passwordHash,
    },
    select: {
      id: true,
      username: true,
      name: true,
      department: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  })

  return { success: true, message: 'Usuario criado com sucesso.', user }
}

export async function updateSystemUser(
  userId: string,
  input: {
    name?: string
    department?: string
    role?: UserRole
    isActive?: boolean
    password?: string
  },
) {
  const existing = await prisma.user.findUnique({ where: { id: userId } })
  if (!existing) {
    return { success: false, message: 'Usuario nao encontrado.' }
  }

  const data: {
    name?: string
    department?: string
    role?: UserRole
    isActive?: boolean
    passwordHash?: string
  } = {}

  if (typeof input.name === 'string') data.name = input.name.trim()
  if (typeof input.department === 'string') data.department = input.department.trim()
  if (input.role) data.role = input.role
  if (typeof input.isActive === 'boolean') data.isActive = input.isActive

  if (typeof input.password === 'string' && input.password.trim().length > 0) {
    const password = input.password.trim()
    if (password.length < 8) {
      return { success: false, message: 'A senha deve ter no minimo 8 caracteres.' }
    }

    data.passwordHash = await bcrypt.hash(password, 10)
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: {
      id: true,
      username: true,
      name: true,
      department: true,
      role: true,
      isActive: true,
      createdAt: true,
    },
  })

  return { success: true, message: 'Usuario atualizado com sucesso.', user }
}

export async function deactivateSystemUser(userId: string) {
  const existing = await prisma.user.findUnique({ where: { id: userId } })
  if (!existing) {
    return { success: false, message: 'Usuario nao encontrado.' }
  }

  if (!existing.isActive) {
    return { success: true, message: 'Usuario ja estava desativado.' }
  }

  await prisma.user.update({
    where: { id: userId },
    data: { isActive: false },
  })

  return { success: true, message: 'Usuario desativado com sucesso.' }
}