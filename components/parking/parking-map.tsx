"use client"

import { useMemo, useState } from 'react'
import { Car } from 'lucide-react'
import type { ParkingSpot, Vehicle } from '@/lib/types'
import type { ParkingActionResult } from '@/hooks/use-parking'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'

interface ParkingMapProps {
  spots: ParkingSpot[]
  vehicles: Vehicle[]
  onManualExit: (identifier: string, selectedPlate?: string) => Promise<ParkingActionResult>
}

export function ParkingMap({ spots, vehicles, onManualExit }: ParkingMapProps) {
  const [isProcessingSpot, setIsProcessingSpot] = useState<number | null>(null)
  const [resultMessage, setResultMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const parkedBySpot = useMemo(() => {
    const map = new Map<number, Vehicle>()
    vehicles
      .filter((vehicle) => vehicle.status === 'estacionado')
      .forEach((vehicle) => {
        map.set(vehicle.spotNumber, vehicle)
      })
    return map
  }, [vehicles])

  const getVehicleInfo = (spotId: number): Vehicle | undefined => parkedBySpot.get(spotId)

  const handleManualExit = async (spotId: number, accessCode: string, plate: string) => {
    setIsProcessingSpot(spotId)
    const result = await onManualExit(accessCode, plate)
    setResultMessage({ type: result.success ? 'success' : 'error', text: result.message })
    setIsProcessingSpot(null)

    setTimeout(() => setResultMessage(null), 3000)
  }

  const occupiedCount = spots.filter(s => s.isOccupied).length
  const availableCount = spots.filter(s => !s.isOccupied).length

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      {resultMessage && (
        <div
          className={`mb-4 p-3 rounded-md text-sm ${
            resultMessage.type === 'success'
              ? 'bg-accent/10 border border-accent/20 text-accent'
              : 'bg-destructive/10 border border-destructive/20 text-destructive'
          }`}
        >
          {resultMessage.text}
        </div>
      )}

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
              className={`relative aspect-[3/4] rounded-lg border-2 p-1 flex flex-col items-center justify-between transition-colors cursor-default group ${
                spot.isOccupied
                  ? 'bg-destructive/10 border-destructive/30'
                  : 'bg-success/10 border-success/30 hover:bg-success/20'
              }`}
              title={vehicle ? `${vehicle.plate} - ${vehicle.ownerName}` : `Vaga ${spot.id} - Livre`}
            >
              <span className="text-xs font-medium text-muted-foreground">{spot.id}</span>

              {spot.isOccupied && (
                <>
                  <Car className="w-4 h-4 text-destructive mt-1" />
                  <span className="text-[10px] font-mono font-semibold text-destructive mt-1">
                    {vehicle?.plate ?? 'SEM PLACA'}
                  </span>

                  {vehicle && (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-6 px-2 text-[10px]"
                          disabled={isProcessingSpot === spot.id}
                        >
                          {isProcessingSpot === spot.id ? '...' : 'Retirar'}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Retirada manual</AlertDialogTitle>
                          <AlertDialogDescription>
                            Confirma a retirada manual do veiculo {vehicle.plate} da vaga {spot.id}?
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Nao</AlertDialogCancel>
                          <AlertDialogAction onClick={() => void handleManualExit(spot.id, vehicle.accessCode, vehicle.plate)}>
                            Sim
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </>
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
