"use client"

import { Car, ParkingSquare, LogIn, LogOut, TrendingUp, Clock } from 'lucide-react'
import type { ParkingStats } from '@/lib/types'

interface StatsCardsProps {
  stats: ParkingStats
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    {
      title: 'Vagas Ocupadas',
      value: stats.occupiedSpots,
      subtitle: `de ${stats.totalSpots} vagas`,
      icon: Car,
      color: 'bg-primary/10 text-primary',
    },
    {
      title: 'Vagas Disponíveis',
      value: stats.availableSpots,
      subtitle: 'livres agora',
      icon: ParkingSquare,
      color: 'bg-success/10 text-success',
    },
    {
      title: 'Taxa de Ocupação',
      value: `${stats.occupancyRate}%`,
      subtitle: 'do total',
      icon: TrendingUp,
      color: stats.occupancyRate > 80 ? 'bg-destructive/10 text-destructive' : 'bg-warning/10 text-warning',
    },
    {
      title: 'Entradas Hoje',
      value: stats.todayEntries,
      subtitle: 'veículos',
      icon: LogIn,
      color: 'bg-chart-2/10 text-chart-2',
    },
    {
      title: 'Saídas Hoje',
      value: stats.todayExits,
      subtitle: 'veículos',
      icon: LogOut,
      color: 'bg-chart-5/10 text-chart-5',
    },
    {
      title: 'Tempo Médio',
      value: '3h 45m',
      subtitle: 'permanência',
      icon: Clock,
      color: 'bg-muted text-muted-foreground',
    },
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      {cards.map((card, index) => (
        <div
          key={index}
          className="bg-card rounded-xl border border-border p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{card.title}</span>
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${card.color}`}>
              <card.icon className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.subtitle}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
