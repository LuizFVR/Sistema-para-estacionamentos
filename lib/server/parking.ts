import type { BadgeRole, Prisma, VehicleType } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import type { Badge, DailyOccupancyStat, ParkingSpot, Vehicle } from '@/lib/types'
import { createAuditLog } from './audit'

const TOTAL_SPOTS = 80

let spotsInitialized = false

export interface ParkingActionResult {
  success: boolean
  message: string
  vehicle?: Vehicle
  duration?: string
  requiresVehicleSelection?: boolean
  vehicleOptions?: string[]
}

function normalizeText(value: string): string {
  return value.trim().toUpperCase()
}

function normalizeCpf(value: string): string {
  return value.replace(/\D/g, '')
}

function normalizePlate(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function isMercosulPlate(normalizedPlate: string): boolean {
  return /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(normalizedPlate)
}

function isLegacyPlate(normalizedPlate: string): boolean {
  return /^[A-Z]{3}[0-9]{4}$/.test(normalizedPlate)
}

function isValidPlate(normalizedPlate: string): boolean {
  return isMercosulPlate(normalizedPlate) || isLegacyPlate(normalizedPlate)
}

function formatPlate(value: string): string {
  const cleaned = normalizePlate(value)
  if (isMercosulPlate(cleaned)) return cleaned
  if (isLegacyPlate(cleaned)) return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`
  return cleaned
}

function isPlateIdentifier(value: string): boolean {
  return isValidPlate(normalizePlate(value))
}

function getPlateCandidates(value: string): string[] {
  const normalized = normalizePlate(value)
  if (!isValidPlate(normalized)) return []

  const text = normalizeText(value)
  const formatted = formatPlate(value)

  const candidates = [normalized, formatted, text].filter((item) => item.length > 0)
  return [...new Set(candidates)]
}

function resolveDirectPlateFromIdentifier(
  identifier: string,
  vehicles: { plate: string }[],
): string {
  const normalized = normalizePlate(identifier)
  if (!isValidPlate(normalized)) return ''

  const found = vehicles.find((item) => normalizePlate(item.plate) === normalized)
  return found ? normalized : ''
}

function getDateKeyFromIso(isoDate: string): string {
  const date = new Date(isoDate)
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
  })
}

async function ensureParkingSpots(tx: Prisma.TransactionClient): Promise<void> {
  if (spotsInitialized) return

  const count = await tx.parkingSpot.count()
  if (count >= TOTAL_SPOTS) {
    spotsInitialized = true
    return
  }

  const existing = await tx.parkingSpot.findMany({ select: { id: true } })
  const existingIds = new Set(existing.map((item) => item.id))

  const toCreate = Array.from({ length: TOTAL_SPOTS }, (_, index) => index + 1)
    .filter((id) => !existingIds.has(id))
    .map((id) => ({ id, isOccupied: false, vehiclePlate: null }))

  if (toCreate.length > 0) {
    await tx.parkingSpot.createMany({ data: toCreate })
  }

  spotsInitialized = true
}

async function resolveBadgeByIdentifier(
  tx: Prisma.TransactionClient,
  identifier: string,
): Promise<(Badge & { vehicles: { id: string; vehicleType: VehicleType; model: string; color: string; plate: string }[] }) | null> {
  const candidates = getPlateCandidates(identifier)

  if (candidates.length > 0) {
    const vehicle = await tx.authorizedVehicle.findFirst({
      where: {
        OR: candidates.map((plate) => ({ plate })),
      },
      include: { badge: { include: { vehicles: true } } },
    })

    if (!vehicle || !vehicle.badge.isActive) return null

    return {
      id: vehicle.badge.id,
      matricula: vehicle.badge.matricula,
      cpf: vehicle.badge.cpf,
      accessCode: vehicle.badge.accessCode,
      ownerName: vehicle.badge.ownerName,
      department: vehicle.badge.department,
      role: vehicle.badge.role,
      isActive: vehicle.badge.isActive,
      vehicles: vehicle.badge.vehicles,
    }
  }

  const badge = await tx.badge.findFirst({
    where: {
      accessCode: normalizeText(identifier),
      isActive: true,
    },
    include: { vehicles: true },
  })

  if (!badge) return null

  return {
    id: badge.id,
    matricula: badge.matricula,
    cpf: badge.cpf,
    accessCode: badge.accessCode,
    ownerName: badge.ownerName,
    department: badge.department,
    role: badge.role,
    isActive: badge.isActive,
    vehicles: badge.vehicles,
  }
}

function mapBadge(raw: {
  id: string
  matricula: string
  cpf: string
  accessCode: string
  ownerName: string
  department: string
  role: BadgeRole
  isActive: boolean
  vehicles: { id: string; vehicleType: VehicleType; model: string; color: string; plate: string }[]
}): Badge {
  return {
    id: raw.id,
    matricula: raw.matricula,
    cpf: raw.cpf,
    accessCode: raw.accessCode,
    ownerName: raw.ownerName,
    department: raw.department,
    role: raw.role,
    isActive: raw.isActive,
    vehicles: raw.vehicles.map((item) => ({
      id: item.id,
      vehicleType: item.vehicleType,
      model: item.model,
      color: item.color,
      plate: formatPlate(item.plate),
    })),
  }
}

async function buildVehiclesFromMovements(tx: Prisma.TransactionClient): Promise<Vehicle[]> {
  const movements = await tx.parkingMovement.findMany({
    orderBy: { happenedAt: 'asc' },
    include: { badge: true },
  })

  return buildVehiclesFromMovementRows(movements)
}

function buildVehiclesFromMovementRows(
  movements: Array<{
    id: string
    movementType: 'entrada' | 'saida'
    vehiclePlate: string
    vehicleType: VehicleType
    vehicleModel: string | null
    vehicleColor: string | null
    happenedAt: Date
    spotId: number | null
    badge: {
      accessCode: string
      ownerName: string
      department: string
    }
  }>,
): Vehicle[] {
  const allVehicles: Vehicle[] = []
  const openByPlate = new Map<string, Vehicle>()

  for (const movement of movements) {
    if (movement.movementType === 'entrada') {
      const vehicle: Vehicle = {
        id: movement.id,
        plate: formatPlate(movement.vehiclePlate),
        accessCode: movement.badge.accessCode,
        ownerName: movement.badge.ownerName,
        department: movement.badge.department,
        vehicleType: movement.vehicleType,
        vehicleModel: movement.vehicleModel ?? undefined,
        vehicleColor: movement.vehicleColor ?? undefined,
        entryTime: movement.happenedAt.toISOString(),
        exitTime: null,
        spotNumber: movement.spotId ?? 0,
        status: 'estacionado',
      }

      allVehicles.push(vehicle)
      openByPlate.set(normalizePlate(movement.vehiclePlate), vehicle)
      continue
    }

    const key = normalizePlate(movement.vehiclePlate)
    const opened = openByPlate.get(key)
    if (!opened) continue

    opened.exitTime = movement.happenedAt.toISOString()
    opened.status = 'saiu'
    openByPlate.delete(key)
  }

  return allVehicles.sort((a, b) => {
    const dateA = a.exitTime ? new Date(a.exitTime) : new Date(a.entryTime)
    const dateB = b.exitTime ? new Date(b.exitTime) : new Date(b.entryTime)
    return dateB.getTime() - dateA.getTime()
  })
}

export async function getParkingState() {
  return prisma.$transaction(async (tx) => {
    await ensureParkingSpots(tx)

    const [badgesRaw, spotsRaw, vehicles] = await Promise.all([
      tx.badge.findMany({ include: { vehicles: true }, orderBy: { createdAt: 'desc' } }),
      tx.parkingSpot.findMany({ orderBy: { id: 'asc' } }),
      buildVehiclesFromMovements(tx),
    ])

    const badges = badgesRaw.map((badge) => mapBadge({ ...badge, role: badge.role }))

    const spots: ParkingSpot[] = spotsRaw.map((spot) => ({
      id: spot.id,
      isOccupied: spot.isOccupied,
      vehicleId: spot.vehiclePlate,
    }))

    return { badges, spots, vehicles }
  })
}

export async function getVehicleOptions(mode: 'authorized' | 'parked', identifier: string): Promise<string[]> {
  return prisma.$transaction(async (tx) => {
    const badge = await resolveBadgeByIdentifier(tx, identifier)
    if (!badge) return []

    const directPlate = resolveDirectPlateFromIdentifier(identifier, badge.vehicles)

    if (mode === 'authorized') {
      if (directPlate) {
        return badge.vehicles
          .map((item) => formatPlate(item.plate))
          .filter((plate) => normalizePlate(plate) === directPlate)
      }

      return badge.vehicles.map((item) => formatPlate(item.plate))
    }

    const parkedSpots = await tx.parkingSpot.findMany({ where: { isOccupied: true } })
    const parkedPlates = parkedSpots.map((spot) => normalizePlate(spot.vehiclePlate ?? ''))

    if (directPlate) {
      return parkedSpots
        .filter((spot) => normalizePlate(spot.vehiclePlate ?? '') === directPlate)
        .map((spot) => formatPlate(spot.vehiclePlate ?? ''))
    }

    return badge.vehicles
      .map((item) => formatPlate(item.plate))
      .filter((plate) => parkedPlates.includes(normalizePlate(plate)))
  })
}

export async function registerEntry(params: {
  identifier: string
  selectedPlate?: string
  performedBy?: string
}): Promise<ParkingActionResult> {
  return prisma.$transaction(async (tx) => {
    await ensureParkingSpots(tx)

    const badge = await resolveBadgeByIdentifier(tx, params.identifier)
    if (!badge) {
      return { success: false, message: 'Codigo de acesso ou placa nao encontrado(a), ou cadastro inativo.' }
    }

    if (badge.vehicles.length === 0) {
      return { success: false, message: 'Este usuario nao possui veiculo cadastrado.' }
    }

    const directPlate = resolveDirectPlateFromIdentifier(params.identifier, badge.vehicles)
    const selected = params.selectedPlate ? normalizePlate(params.selectedPlate) : directPlate

    let vehicle = badge.vehicles[0]

    if (selected) {
      const found = badge.vehicles.find((item) => normalizePlate(item.plate) === selected)
      if (!found) return { success: false, message: 'Placa nao pertence a este usuario.' }
      vehicle = found
    } else if (badge.vehicles.length > 1) {
      return {
        success: false,
        message: 'Usuario possui mais de um veiculo. Selecione ou digite a placa.',
        requiresVehicleSelection: true,
        vehicleOptions: badge.vehicles.map((item) => formatPlate(item.plate)),
      }
    }

    const plate = normalizePlate(vehicle.plate)

    const parkedSpot = await tx.parkingSpot.findFirst({ where: { isOccupied: true, vehiclePlate: plate } })
    if (parkedSpot) {
      return { success: false, message: 'Veiculo ja esta estacionado.' }
    }

    const available = await tx.parkingSpot.findFirst({ where: { isOccupied: false }, orderBy: { id: 'asc' } })
    if (!available) return { success: false, message: 'Nao ha vagas disponiveis.' }

    const claim = await tx.parkingSpot.updateMany({
      where: { id: available.id, isOccupied: false },
      data: { isOccupied: true, vehiclePlate: plate },
    })

    if (claim.count === 0) {
      return { success: false, message: 'Conflito de concorrencia. Tente novamente.' }
    }

    const movement = await tx.parkingMovement.create({
      data: {
        movementType: 'entrada',
        badgeId: badge.id,
        vehiclePlate: plate,
        vehicleType: vehicle.vehicleType,
        vehicleModel: vehicle.model,
        vehicleColor: vehicle.color,
        spotId: available.id,
        performedBy: params.performedBy,
      },
    })
    
    return {
      success: true,
      message: `Entrada registrada. Vaga ${available.id}.`,
      vehicle: {
        id: movement.id,
        plate: formatPlate(plate),
        accessCode: badge.accessCode,
        ownerName: badge.ownerName,
        department: badge.department,
        vehicleType: vehicle.vehicleType,
        vehicleModel: vehicle.model,
        vehicleColor: vehicle.color,
        entryTime: movement.happenedAt.toISOString(),
        exitTime: null,
        spotNumber: available.id,
        status: 'estacionado',
      },
    }
  })
}

export async function registerExit(params: {
  identifier: string
  selectedPlate?: string
  performedBy?: string
}): Promise<ParkingActionResult> {
  return prisma.$transaction(async (tx) => {
    const badge = await resolveBadgeByIdentifier(tx, params.identifier)
    if (!badge) {
      return { success: false, message: 'Codigo de acesso ou placa nao encontrado(a), ou cadastro inativo.' }
    }

    const parkedSpots = await tx.parkingSpot.findMany({ where: { isOccupied: true } })
    const badgePlates = badge.vehicles.map((item) => normalizePlate(item.plate))

    const parkedForBadge = parkedSpots.filter((spot) => badgePlates.includes(normalizePlate(spot.vehiclePlate ?? '')))

    if (parkedForBadge.length === 0) {
      return { success: false, message: 'Nenhum veiculo deste usuario esta estacionado.' }
    }

    const directPlate = resolveDirectPlateFromIdentifier(params.identifier, badge.vehicles)
    const selected = params.selectedPlate ? normalizePlate(params.selectedPlate) : directPlate

    let targetPlate = ''

    if (selected) {
      const found = parkedForBadge.find((spot) => normalizePlate(spot.vehiclePlate ?? '') === selected)
      if (!found) return { success: false, message: 'Placa informada nao esta estacionada para este usuario.' }
      targetPlate = normalizePlate(found.vehiclePlate ?? '')
    } else if (parkedForBadge.length > 1) {
      return {
        success: false,
        message: 'Mais de um veiculo estacionado para este usuario. Selecione ou digite a placa.',
        requiresVehicleSelection: true,
        vehicleOptions: parkedForBadge.map((spot) => formatPlate(spot.vehiclePlate ?? '')),
      }
    } else {
      targetPlate = normalizePlate(parkedForBadge[0].vehiclePlate ?? '')
    }

    const spot = parkedForBadge.find((item) => normalizePlate(item.vehiclePlate ?? '') === targetPlate)
    if (!spot) return { success: false, message: 'Veiculo nao encontrado na vaga.' }

    const release = await tx.parkingSpot.updateMany({
      where: { id: spot.id, isOccupied: true, vehiclePlate: targetPlate },
      data: { isOccupied: false, vehiclePlate: null },
    })

    if (release.count === 0) {
      return { success: false, message: 'Conflito de concorrencia. Tente novamente.' }
    }

    const authVehicle = badge.vehicles.find((item) => normalizePlate(item.plate) === targetPlate)

    const exitMovement = await tx.parkingMovement.create({
      data: {
        movementType: 'saida',
        badgeId: badge.id,
        vehiclePlate: targetPlate,
        vehicleType: authVehicle?.vehicleType ?? 'carro',
        vehicleModel: authVehicle?.model,
        vehicleColor: authVehicle?.color,
        spotId: spot.id,
        performedBy: params.performedBy,
      },
    })

    const lastEntry = await tx.parkingMovement.findFirst({
      where: {
        movementType: 'entrada',
        vehiclePlate: targetPlate,
      },
      orderBy: { happenedAt: 'desc' },
    })

    let duration = '0h 0min'
    const entryTime = lastEntry?.happenedAt ?? exitMovement.happenedAt

    if (lastEntry) {
      const durationMs = exitMovement.happenedAt.getTime() - lastEntry.happenedAt.getTime()
      const hours = Math.floor(durationMs / (1000 * 60 * 60))
      const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60))
      duration = `${hours}h ${minutes}min`
    }

    return {
      success: true,
      message: 'Saida registrada com sucesso.',
      duration,
      vehicle: {
        id: exitMovement.id,
        plate: formatPlate(targetPlate),
        accessCode: badge.accessCode,
        ownerName: badge.ownerName,
        department: badge.department,
        vehicleType: authVehicle?.vehicleType ?? 'carro',
        vehicleModel: authVehicle?.model,
        vehicleColor: authVehicle?.color,
        entryTime: entryTime.toISOString(),
        exitTime: exitMovement.happenedAt.toISOString(),
        spotNumber: spot.id,
        status: 'saiu',
      },
    }
  })
}

function generateAccessCodePart(): string {
  const stamp = Date.now().toString(36).toUpperCase()
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, '0')
  return `EST-${stamp}-${random}`
}

async function generateUniqueAccessCode(tx: Prisma.TransactionClient): Promise<string> {
  let code = ''
  do {
    code = generateAccessCodePart()
    const exists = await tx.badge.findUnique({ where: { accessCode: code } })
    if (!exists) return code
  } while (true)
}

export async function addBadge(input: Omit<Badge, 'id' | 'accessCode' | 'vehicles'>) {
  return prisma.$transaction(async (tx) => {
    const matricula = normalizeText(input.matricula)
    const cpf = normalizeCpf(input.cpf)

    const existingMatricula = await tx.badge.findUnique({ where: { matricula } })
    if (existingMatricula) return { success: false, message: 'Matricula ja cadastrada.' }

    const existingCpf = await tx.badge.findUnique({ where: { cpf } })
    if (existingCpf) return { success: false, message: 'CPF ja cadastrado.' }

    const accessCode = await generateUniqueAccessCode(tx)

    const badge = await tx.badge.create({
      data: {
        matricula,
        cpf,
        accessCode,
        ownerName: input.ownerName,
        department: input.department,
        role: input.role,
        isActive: input.isActive,
      },
      include: { vehicles: true },
    })

    return {
      success: true,
      message: `Usuario cadastrado. Codigo de acesso: ${accessCode}.`,
      badge: mapBadge({ ...badge, role: badge.role }),
    }
  })
}

export async function updateBadge(id: string, input: Partial<Badge>) {
  return prisma.$transaction(async (tx) => {
    const current = await tx.badge.findUnique({ where: { id }, include: { vehicles: true } })
    if (!current) return { success: false, message: 'Cadastro nao encontrado.' }

    if (input.matricula) {
      const exists = await tx.badge.findFirst({
        where: { id: { not: id }, matricula: normalizeText(input.matricula) },
      })
      if (exists) return { success: false, message: 'Matricula ja cadastrada.' }
    }

    if (input.cpf) {
      const exists = await tx.badge.findFirst({
        where: { id: { not: id }, cpf: normalizeCpf(input.cpf) },
      })
      if (exists) return { success: false, message: 'CPF ja cadastrado.' }
    }

    const updated = await tx.badge.update({
      where: { id },
      data: {
        matricula: input.matricula ? normalizeText(input.matricula) : undefined,
        cpf: input.cpf ? normalizeCpf(input.cpf) : undefined,
        ownerName: input.ownerName,
        department: input.department,
        role: input.role,
        isActive: input.isActive,
      },
      include: { vehicles: true },
    })

    return {
      success: true,
      message: 'Cadastro atualizado com sucesso.',
      badge: mapBadge({ ...updated, role: updated.role }),
    }
  })
}

export async function associateVehicles(
  badgeId: string,
  input: { vehicleType: VehicleType; model: string; color: string; plate: string }[],
) {
  return prisma.$transaction(async (tx) => {
    const badge = await tx.badge.findUnique({ where: { id: badgeId }, include: { vehicles: true } })
    if (!badge) return { success: false, message: 'Cadastro nao encontrado.' }

    const cleaned = input
      .map((item) => ({
        vehicleType: item.vehicleType,
        model: item.model.trim(),
        color: item.color.trim(),
        plate: normalizePlate(item.plate),
      }))
      .filter((item) => item.plate.length > 0)

    const invalidPlate = cleaned.find((item) => !isValidPlate(item.plate))
    if (invalidPlate) {
      return {
        success: false,
        message: `Placa invalida (${invalidPlate.plate}). Use apenas Mercosul (ABC1D23) ou antigo (ABC-1234).`,
      }
    }

    if (cleaned.length === 0) return { success: false, message: 'Informe ao menos um veiculo valido.' }

    for (const item of cleaned) {
      const conflict = await tx.authorizedVehicle.findFirst({
        where: {
          plate: item.plate,
          badgeId: { not: badgeId },
        },
      })
      if (conflict) {
        return { success: false, message: `Placa ${formatPlate(item.plate)} ja cadastrada para outro usuario.` }
      }
    }

    for (const item of cleaned) {
      const exists = await tx.authorizedVehicle.findFirst({
        where: { badgeId, plate: item.plate },
      })

      if (!exists) {
        await tx.authorizedVehicle.create({
          data: {
            badgeId,
            vehicleType: item.vehicleType,
            model: item.model || 'Nao informado',
            color: item.color || 'Nao informado',
            plate: item.plate,
          },
        })
      }
    }

    const updated = await tx.badge.findUnique({ where: { id: badgeId }, include: { vehicles: true } })
    if (!updated) return { success: false, message: 'Cadastro nao encontrado.' }

    return {
      success: true,
      message: 'Veiculos associados com sucesso.',
      badge: mapBadge({ ...updated, role: updated.role }),
    }
  })
}

export async function removeAssociatedVehicle(badgeId: string, vehicleId: string) {
  return prisma.$transaction(async (tx) => {
    const badge = await tx.badge.findUnique({ where: { id: badgeId } })
    if (!badge) return { success: false, message: 'Cadastro nao encontrado.' }

    const vehicle = await tx.authorizedVehicle.findUnique({ where: { id: vehicleId } })
    if (!vehicle || vehicle.badgeId !== badgeId) {
      return { success: false, message: 'Veiculo nao encontrado para este usuario.' }
    }

    const plate = normalizePlate(vehicle.plate)
    const parked = await tx.parkingSpot.findFirst({
      where: { isOccupied: true, vehiclePlate: plate },
    })

    if (parked) {
      return { success: false, message: 'Nao e possivel remover. Veiculo esta estacionado.' }
    }

    await tx.authorizedVehicle.delete({ where: { id: vehicleId } })

    const updated = await tx.badge.findUnique({ where: { id: badgeId }, include: { vehicles: true } })
    if (!updated) return { success: false, message: 'Cadastro nao encontrado.' }

    return {
      success: true,
      message: 'Veiculo removido com sucesso.',
      badge: mapBadge({ ...updated, role: updated.role }),
    }
  })
}

export async function deleteBadge(id: string) {
  return prisma.$transaction(async (tx) => {
    const badge = await tx.badge.findUnique({ where: { id }, include: { vehicles: true } })
    if (!badge) return { success: false, message: 'Cadastro nao encontrado.' }

    const plates = badge.vehicles.map((item) => normalizePlate(item.plate))
    if (plates.length > 0) {
      const parked = await tx.parkingSpot.findFirst({
        where: { isOccupied: true, vehiclePlate: { in: plates } },
      })
      if (parked) return { success: false, message: 'Nao e possivel excluir. Veiculo esta estacionado.' }
    }

    await tx.badge.delete({ where: { id } })
    return { success: true, message: 'Cadastro excluido com sucesso.' }
  })
}

export async function toggleBadgeStatus(id: string) {
  return prisma.$transaction(async (tx) => {
    const badge = await tx.badge.findUnique({ where: { id } })
    if (!badge) return { success: false, message: 'Cadastro nao encontrado.' }

    const updated = await tx.badge.update({
      where: { id },
      data: { isActive: !badge.isActive },
    })

    return {
      success: true,
      message: `Cadastro ${updated.isActive ? 'ativado' : 'desativado'} com sucesso.`,
    }
  })
}

export async function searchByPlate(plate: string): Promise<Vehicle[]> {
  const normalized = normalizePlate(plate)
  if (!normalized) return []

  const movements = await prisma.parkingMovement.findMany({
    where: {
      vehiclePlate: {
        startsWith: normalized,
      },
    },
    orderBy: { happenedAt: 'asc' },
    include: { badge: true },
    take: 500,
  })

  if (movements.length === 0) return []

  const vehicles = buildVehiclesFromMovementRows(movements)
  return vehicles.filter((item) => normalizePlate(item.plate).startsWith(normalized))
}

export async function getBusiestDays(limit: number = 10): Promise<DailyOccupancyStat[]> {
  const rows = await prisma.$queryRaw<{ day: string; count: number }[]>`
    SELECT
      TO_CHAR(DATE_TRUNC('day', "happenedAt"), 'YYYY-MM-DD') AS day,
      CAST(COUNT(*) AS int) AS count
    FROM "ParkingMovement"
    WHERE "movementType" = 'entrada'
    GROUP BY DATE_TRUNC('day', "happenedAt")
    ORDER BY count DESC, day ASC
    LIMIT ${limit}
  `

  return rows.map((row) => ({
    dateKey: row.day,
    label: formatDateLabel(row.day),
    count: Number(row.count),
  }))
}
