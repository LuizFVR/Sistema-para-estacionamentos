"use client"

import { Car } from 'lucide-react'
import type { ParkingSpot, Vehicle } from '@/lib/types'

interface ParkingMapProps {
  spots: ParkingSpot[]
  vehicles: Vehicle[]
}

export function ParkingMap({ spots, vehicles }: ParkingMapProps) {
  const getVehicleInfo = (spotId: number): Vehicle | undefined => {
    const spot = spots.find(s => s.id === spotId)
    if (spot?.vehicleId) {
      return vehicles.find(v => v.id === spot.vehicleId)
    }
    return undefined
  }

  const occupiedCount = spots.filter(s => s.isOccupied).length
  const availableCount = spots.filter(s => !s.isOccupied).length

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Mapa de Vagas</h2>
          <p className="text-sm text-muted-foreground">Visualização em tempo real</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-success" />
            <span className="text-sm text-muted-foreground">Livre ({availableCount})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-destructive" />
            <span className="text-sm text-muted-foreground">Ocupada ({occupiedCount})</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-10 gap-2">
        {spots.map((spot) => {
          const vehicle = getVehicleInfo(spot.id)
          
          return (
            <div
              key={spot.id}
              className={`relative aspect-[3/4] rounded-lg border-2 flex flex-col items-center justify-center transition-colors cursor-default group ${
                spot.isOccupied
                  ? 'bg-destructive/10 border-destructive/30'
                  : 'bg-success/10 border-success/30 hover:bg-success/20'
              }`}
              title={vehicle ? `${vehicle.plate} - ${vehicle.ownerName}` : `Vaga ${spot.id} - Livre`}
            >
              <span className="text-xs font-medium text-muted-foreground">
                {spot.id}
              </span>
              {spot.isOccupied && (
                <Car className="w-4 h-4 text-destructive mt-1" />
              )}
              
              {vehicle && (
                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-2 bg-popover border border-border rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-10">
                  <p className="text-xs font-mono font-bold text-foreground">{vehicle.plate}</p>
                  <p className="text-xs text-muted-foreground">{vehicle.ownerName}</p>
                </div>
              )}
            </div>
          )
        })}
      </div>

      <div className="mt-6 pt-6 border-t border-border">
        <h3 className="text-sm font-medium text-foreground mb-3">Setores</h3>
        <div className="grid grid-cols-4 gap-4 text-sm">
          <div className="p-3 bg-muted rounded-lg">
            <p className="font-medium text-foreground">Setor A</p>
            <p className="text-muted-foreground">Vagas 1-20</p>
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="font-medium text-foreground">Setor B</p>
            <p className="text-muted-foreground">Vagas 21-40</p>
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="font-medium text-foreground">Setor C</p>
            <p className="text-muted-foreground">Vagas 41-60</p>
          </div>
          <div className="p-3 bg-muted rounded-lg">
            <p className="font-medium text-foreground">Setor D</p>
            <p className="text-muted-foreground">Vagas 61-80</p>
          </div>
        </div>
      </div>
    </div>
  )
}
