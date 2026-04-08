"use client"

import { LogIn, LogOut, Car } from 'lucide-react'
import type { Vehicle } from '@/lib/types'

interface ActivityListProps {
  vehicles: Vehicle[]
}

function formatTime(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

function getRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / (1000 * 60))
  
  if (diffMins < 1) return 'Agora'
  if (diffMins < 60) return `${diffMins}min atrás`
  
  const diffHours = Math.floor(diffMins / 60)
  if (diffHours < 24) return `${diffHours}h atrás`
  
  return date.toLocaleDateString('pt-BR')
}

export function ActivityList({ vehicles }: ActivityListProps) {
  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-foreground">Atividade Recente</h2>
        <span className="text-sm text-muted-foreground">{vehicles.length} registros</span>
      </div>

      <div className="space-y-3">
        {vehicles.length === 0 ? (
          <div className="text-center py-8">
            <Car className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhuma atividade registrada</p>
          </div>
        ) : (
          vehicles.map((vehicle) => {
            const isExit = vehicle.exitTime !== null
            const activityTime = isExit ? vehicle.exitTime! : vehicle.entryTime
            
            return (
              <div
                key={`${vehicle.id}-${isExit ? 'exit' : 'entry'}`}
                className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg"
              >
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  isExit ? 'bg-primary/10' : 'bg-success/10'
                }`}>
                  {isExit ? (
                    <LogOut className="w-4 h-4 text-primary" />
                  ) : (
                    <LogIn className="w-4 h-4 text-success" />
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-medium text-foreground">
                      {vehicle.plate}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-xs ${
                      isExit 
                        ? 'bg-primary/10 text-primary' 
                        : 'bg-success/10 text-success'
                    }`}>
                      {isExit ? 'Saída' : 'Entrada'}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground truncate">
                    {vehicle.ownerName} - {vehicle.department}
                  </p>
                </div>
                
                <div className="text-right flex-shrink-0">
                  <p className="text-sm font-medium text-foreground">
                    {formatTime(activityTime)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {getRelativeTime(activityTime)}
                  </p>
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
