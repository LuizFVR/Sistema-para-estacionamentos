"use client"

import { Car, Clock } from 'lucide-react'
import type { Vehicle } from '@/lib/types'

interface VehicleTableProps {
  vehicles: Vehicle[]
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function calculateDuration(entryTime: string): string {
  const entry = new Date(entryTime)
  const now = new Date()
  const durationMs = now.getTime() - entry.getTime()
  const hours = Math.floor(durationMs / (1000 * 60 * 60))
  const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60))
  return `${hours}h ${minutes}min`
}

export function VehicleTable({ vehicles }: VehicleTableProps) {
  const parkedVehicles = vehicles.filter(v => v.status === 'estacionado')

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      <div className="p-4 border-b border-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Car className="w-5 h-5 text-primary" />
          <h2 className="font-semibold text-foreground">Veículos Estacionados</h2>
        </div>
        <span className="text-sm text-muted-foreground">{parkedVehicles.length} veículo(s)</span>
      </div>

      {parkedVehicles.length === 0 ? (
        <div className="p-8 text-center">
          <Car className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Nenhum veículo estacionado</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Vaga</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Placa</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Proprietário</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Departamento</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Entrada</th>
                <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Duração</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {parkedVehicles.map((vehicle) => (
                <tr key={vehicle.id} className="hover:bg-muted/30 transition-colors">
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded bg-primary/10 text-primary font-medium text-sm">
                      {vehicle.spotNumber}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono font-medium text-foreground">
                    {vehicle.plate}
                  </td>
                  <td className="py-3 px-4 text-foreground">
                    {vehicle.ownerName}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {vehicle.department}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">
                    {formatDate(vehicle.entryTime)}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <Clock className="w-4 h-4" />
                      <span>{calculateDuration(vehicle.entryTime)}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
