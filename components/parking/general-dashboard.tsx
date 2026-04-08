"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { DailyOccupancyStat } from '@/lib/types'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'

interface GeneralDashboardProps {
  data: DailyOccupancyStat[]
}

export function GeneralDashboard({ data }: GeneralDashboardProps) {
  const topDay = data[0]
  const totalAnalyzedDays = data.length

  if (data.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Dashboard Geral</CardTitle>
          <CardDescription>Sem dados suficientes para gerar o grafico.</CardDescription>
        </CardHeader>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Dia com maior movimento</CardDescription>
            <CardTitle>{topDay?.label}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{topDay?.count ?? 0} veiculos registrados</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Dias analisados</CardDescription>
            <CardTitle>{totalAnalyzedDays}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Baseado no historico de entradas</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Total no ranking</CardDescription>
            <CardTitle>{data.reduce((acc, item) => acc + item.count, 0)}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">Soma de veiculos nos dias destacados</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Dias com mais veiculos estacionados</CardTitle>
          <CardDescription>Ranking dos dias com maior volume de entradas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} width={28} />
                <Tooltip formatter={(value: number) => [`${value} veiculos`, 'Quantidade']} />
                <Bar dataKey="count" fill="hsl(var(--primary))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
