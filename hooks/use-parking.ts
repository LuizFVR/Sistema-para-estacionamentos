"use client"

import { useState, useEffect, useCallback } from 'react'
import type { Vehicle, Badge, ParkingSpot, ParkingStats, DailyOccupancyStat } from '@/lib/types'

const TOTAL_SPOTS = 80

export interface ParkingActionResult {
  success: boolean
  message: string
  vehicle?: Vehicle
  duration?: string
  requiresVehicleSelection?: boolean
  vehicleOptions?: string[]
}

export interface VehicleAssociationInput {
  vehicleType: 'carro' | 'moto' | 'van'
  model: string
  color: string
  plate: string
}

interface ParkingStateResponse {
  success: boolean
  message?: string
  badges?: Badge[]
  spots?: ParkingSpot[]
  vehicles?: Vehicle[]
}

interface OperationResponse {
  success: boolean
  message: string
  badge?: Badge
}

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T
  } catch {
    return null
  }
}

function normalizeText(value: string): string {
  return value.trim().toUpperCase()
}

function normalizePlate(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '')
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

export function useParking() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [badges, setBadges] = useState<Badge[]>([])
  const [spots, setSpots] = useState<ParkingSpot[]>([])
  const [isLoaded, setIsLoaded] = useState(false)

  const refreshState = useCallback(async () => {
    const response = await fetch('/api/parking/state', {
      method: 'GET',
      credentials: 'include',
      cache: 'no-store',
    })

    const data = await readJsonSafe<ParkingStateResponse>(response)

    if (!response.ok || !data?.success) {
      throw new Error(data?.message ?? 'Falha ao carregar estado.')
    }

    setVehicles(data.vehicles ?? [])
    setBadges(data.badges ?? [])
    setSpots(data.spots ?? [])
  }, [])

  useEffect(() => {
    const load = async () => {
      try {
        await refreshState()
      } catch {
        setVehicles([])
        setBadges([])
        setSpots([])
      } finally {
        setIsLoaded(true)
      }
    }

    void load()
  }, [refreshState])

  const getStats = useCallback((): ParkingStats => {
    const occupiedSpots = spots.filter((s) => s.isOccupied).length
    const today = new Date().toDateString()

    const todayVehicles = vehicles.filter((v) => new Date(v.entryTime).toDateString() === today)
    const todayExits = vehicles.filter((v) => v.exitTime && new Date(v.exitTime).toDateString() === today)

    return {
      totalSpots: TOTAL_SPOTS,
      occupiedSpots,
      availableSpots: TOTAL_SPOTS - occupiedSpots,
      occupancyRate: Math.round((occupiedSpots / TOTAL_SPOTS) * 100),
      todayEntries: todayVehicles.length,
      todayExits: todayExits.length,
    }
  }, [spots, vehicles])

  const validateBadge = useCallback(
    (accessCode: string): Badge | null => {
      const normalizedCode = normalizeText(accessCode)
      const badge = badges.find((b) => normalizeText(b.accessCode) === normalizedCode)
      return badge && badge.isActive ? badge : null
    },
    [badges],
  )

  const getAuthorizedVehiclePlates = useCallback(async (identifier: string): Promise<string[]> => {
    const response = await fetch(
      `/api/parking/options?mode=authorized&identifier=${encodeURIComponent(identifier)}`,
      {
        method: 'GET',
        credentials: 'include',
      },
    )

    const data = await readJsonSafe<{ success: boolean; options?: string[] }>(response)
    if (!response.ok || !data?.success) return []
    return data.options ?? []
  }, [])

  const getParkedVehiclePlates = useCallback(async (identifier: string): Promise<string[]> => {
    const response = await fetch(
      `/api/parking/options?mode=parked&identifier=${encodeURIComponent(identifier)}`,
      {
        method: 'GET',
        credentials: 'include',
      },
    )

    const data = await readJsonSafe<{ success: boolean; options?: string[] }>(response)
    if (!response.ok || !data?.success) return []
    return data.options ?? []
  }, [])

  const registerEntry = useCallback(
    async (
      identifier: string,
      _vehicleType: 'carro' | 'moto' | 'van' = 'carro',
      selectedPlate?: string,
    ): Promise<ParkingActionResult> => {
      try {
        const response = await fetch('/api/parking/entry', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, selectedPlate }),
        })

        const data = await readJsonSafe<ParkingActionResult>(response)
        if (!data) return { success: false, message: 'Falha ao registrar entrada.' }

        if (data.success) {
          await refreshState()
        }

        return data
      } catch {
        return { success: false, message: 'Erro de rede ao registrar entrada.' }
      }
    },
    [refreshState],
  )

  const registerExit = useCallback(
    async (identifier: string, selectedPlate?: string): Promise<ParkingActionResult> => {
      try {
        const response = await fetch('/api/parking/exit', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier, selectedPlate }),
        })

        const data = await readJsonSafe<ParkingActionResult>(response)
        if (!data) return { success: false, message: 'Falha ao registrar saida.' }

        if (data.success) {
          await refreshState()
        }

        return data
      } catch {
        return { success: false, message: 'Erro de rede ao registrar saida.' }
      }
    },
    [refreshState],
  )

  const searchByPlate = useCallback(async (plate: string): Promise<Vehicle[]> => {
    try {
      const response = await fetch(`/api/parking/search?plate=${encodeURIComponent(plate)}`, {
        method: 'GET',
        credentials: 'include',
      })

      const data = await readJsonSafe<{ success: boolean; vehicles?: Vehicle[] }>(response)
      if (!response.ok || !data?.success) return []
      return data.vehicles ?? []
    } catch {
      return []
    }
  }, [])

  const getParkedVehicles = useCallback((): Vehicle[] => vehicles.filter((v) => v.status === 'estacionado'), [vehicles])

  const getRecentActivity = useCallback(
    (limit: number = 10): Vehicle[] =>
      [...vehicles]
        .sort((a, b) => {
          const dateA = a.exitTime ? new Date(a.exitTime) : new Date(a.entryTime)
          const dateB = b.exitTime ? new Date(b.exitTime) : new Date(b.entryTime)
          return dateB.getTime() - dateA.getTime()
        })
        .slice(0, limit),
    [vehicles],
  )

  const getBusiestDays = useCallback(
    (limit: number = 10): DailyOccupancyStat[] => {
      const byDay = new Map<string, number>()
      vehicles.forEach((vehicle) => {
        const dateKey = getDateKeyFromIso(vehicle.entryTime)
        byDay.set(dateKey, (byDay.get(dateKey) ?? 0) + 1)
      })

      return [...byDay.entries()]
        .map(([dateKey, count]) => ({ dateKey, label: formatDateLabel(dateKey), count }))
        .sort((a, b) => (b.count !== a.count ? b.count - a.count : a.dateKey.localeCompare(b.dateKey)))
        .slice(0, limit)
    },
    [vehicles],
  )

  const addBadge = useCallback(
    async (badgeData: Omit<Badge, 'id' | 'accessCode' | 'vehicles'>): Promise<OperationResponse> => {
      try {
        const response = await fetch('/api/parking/badges', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(badgeData),
        })

        const data = await readJsonSafe<OperationResponse>(response)
        if (!data) return { success: false, message: 'Falha ao cadastrar usuario.' }

        if (data.success) await refreshState()
        return data
      } catch {
        return { success: false, message: 'Erro de rede ao cadastrar usuario.' }
      }
    },
    [refreshState],
  )

  const updateBadge = useCallback(
    async (id: string, badgeData: Partial<Badge>): Promise<OperationResponse> => {
      try {
        const response = await fetch(`/api/parking/badges/${id}`, {
          method: 'PATCH',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(badgeData),
        })

        const data = await readJsonSafe<OperationResponse>(response)
        if (!data) return { success: false, message: 'Falha ao atualizar cadastro.' }

        if (data.success) await refreshState()
        return data
      } catch {
        return { success: false, message: 'Erro de rede ao atualizar cadastro.' }
      }
    },
    [refreshState],
  )

  const associateVehicles = useCallback(
    async (id: string, vehiclesData: VehicleAssociationInput[]): Promise<OperationResponse> => {
      try {
        const response = await fetch(`/api/parking/badges/${id}/associate-vehicles`, {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ vehicles: vehiclesData }),
        })

        const data = await readJsonSafe<OperationResponse>(response)
        if (!data) return { success: false, message: 'Falha ao associar veiculos.' }

        if (data.success) await refreshState()
        return data
      } catch {
        return { success: false, message: 'Erro de rede ao associar veiculos.' }
      }
    },
    [refreshState],
  )

  const removeAssociatedVehicle = useCallback(
    async (badgeId: string, vehicleId: string): Promise<OperationResponse> => {
      try {
        const response = await fetch(`/api/parking/badges/${badgeId}/vehicles/${vehicleId}`, {
          method: 'DELETE',
          credentials: 'include',
        })

        const data = await readJsonSafe<OperationResponse>(response)
        if (!data) return { success: false, message: 'Falha ao remover veiculo.' }

        if (data.success) await refreshState()
        return data
      } catch {
        return { success: false, message: 'Erro de rede ao remover veiculo.' }
      }
    },
    [refreshState],
  )

  const deleteBadge = useCallback(
    async (id: string): Promise<{ success: boolean; message: string }> => {
      try {
        const response = await fetch(`/api/parking/badges/${id}`, {
          method: 'DELETE',
          credentials: 'include',
        })

        const data = await readJsonSafe<{ success: boolean; message: string }>(response)
        if (!data) return { success: false, message: 'Falha ao excluir cadastro.' }

        if (data.success) await refreshState()
        return data
      } catch {
        return { success: false, message: 'Erro de rede ao excluir cadastro.' }
      }
    },
    [refreshState],
  )

  const toggleBadgeStatus = useCallback(
    async (id: string): Promise<{ success: boolean; message: string }> => {
      try {
        const response = await fetch(`/api/parking/badges/${id}/toggle-status`, {
          method: 'POST',
          credentials: 'include',
        })

        const data = await readJsonSafe<{ success: boolean; message: string }>(response)
        if (!data) return { success: false, message: 'Falha ao alterar status.' }

        if (data.success) await refreshState()
        return data
      } catch {
        return { success: false, message: 'Erro de rede ao alterar status.' }
      }
    },
    [refreshState],
  )

  return {
    vehicles,
    badges,
    spots,
    isLoaded,
    getStats,
    validateBadge,
    getAuthorizedVehiclePlates,
    getParkedVehiclePlates,
    registerEntry,
    registerExit,
    searchByPlate,
    getParkedVehicles,
    getRecentActivity,
    getBusiestDays,
    addBadge,
    updateBadge,
    associateVehicles,
    removeAssociatedVehicle,
    deleteBadge,
    toggleBadgeStatus,
    refreshState,
  }
}
