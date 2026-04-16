import { prisma } from '@/lib/prisma'
import { NextRequest } from 'next/server'
import { getRequestSession } from './auth'

export async function getAuditLogs(request: NextRequest, page = 1, limit = 50) {
  const session = await getRequestSession(request)
  if (!session || (session.role !== 'coordenador' && session.role !== 'rh')) {
    throw new Error('Unauthorized')
  }

  const offset = (page - 1) * limit

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      take: limit,
      skip: offset,
      orderBy: { createdAt: 'desc' },
      include: {
        actorUser: {
          select: {
            name: true,
            role: true,
            username: true,
          },
        },
      },
    }),
    prisma.auditLog.count(),
  ])

  return { logs, total, page, limit }
}

export async function createAuditLog(
  actorUserId: string,
  action: string,
  entity: string,
  entityId?: string,
  details?: string
) {
  try {
    await prisma.auditLog.create({
      data: {
        actorUserId,
        action,
        entity,
        entityId,
        details,
      },
    })
  } catch (error) {
    console.error('Failed to create audit log:', error)
  }
}
