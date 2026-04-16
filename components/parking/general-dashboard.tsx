"use client"

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { DailyOccupancyStat, Vehicle } from '@/lib/types'
import { BarChart, Bar, CartesianGrid, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import { Clock, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface GeneralDashboardProps {
  data: DailyOccupancyStat[]
  allVehicles: Vehicle[]
}

export function GeneralDashboard({ data, allVehicles }: GeneralDashboardProps) {
  const [selectedDate, setSelectedDate] = useState<string>('')

  const topDay = data[0]
  const totalAnalyzedDays = data.length

  const filteredVehicles = selectedDate
    ? allVehicles.filter(v => {
        const entryDate = new Date(v.entryTime)
        // Adjust formatting to local YYYY-MM-DD for comparison
        const y = entryDate.getFullYear()
        const m = String(entryDate.getMonth() + 1).padStart(2, '0')
        const d = String(entryDate.getDate()).padStart(2, '0')
        return `${y}-${m}-${d}` === selectedDate
      })
    : []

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
            <CardTitle>
              {topDay?.label}
              {topDay?.dateKey && (
                <span className="text-sm font-normal text-muted-foreground ml-2 capitalize">
                  ({new Date(topDay.dateKey + 'T00:00:00').toLocaleDateString('pt-BR', { weekday: 'long' })})
                </span>
              )}
            </CardTitle>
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

      <Card>
        <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <CardTitle>Histórico Diário</CardTitle>
            <CardDescription>Consulte quais veículos estacionaram em uma data específica</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Label htmlFor="date-filter" className="sr-only">Data</Label>
            <Input 
              id="date-filter" 
              type="date" 
              value={selectedDate} 
              onChange={(e) => setSelectedDate(e.target.value)} 
              className="w-full md:w-auto"
            />
          </div>
        </CardHeader>
        <CardContent>
            {!selectedDate ? (
              <div className="p-8 text-center border rounded-lg border-dashed">
                <Search className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">Selecione uma data para ver os registros completos.</p>
              </div>
            ) : filteredVehicles.length === 0 ? (
              <div className="p-8 text-center border rounded-lg">
                <p className="text-muted-foreground">Nenhum veículo registrado nesta data (<strong>{new Date(selectedDate + 'T00:00:00').toLocaleDateString('pt-BR')}</strong>).</p>
              </div>
            ) : (
              <div className="overflow-x-auto border rounded-lg">
                <table className="w-full">
                  <thead>
                    <tr className="bg-muted/50">
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Vaga</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Placa</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Ocupante</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Entrada / Saída</th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredVehicles.map((vehicle) => (
                      <tr key={vehicle.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 text-sm font-medium">{vehicle.spotNumber || '-'}</td>
                        <td className="py-3 px-4 text-sm font-mono">{vehicle.plate}</td>
                        <td className="py-3 px-4 text-sm">{vehicle.ownerName} - {vehicle.department}</td>
                        <td className="py-3 px-4 text-sm text-muted-foreground whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <span className="text-green-600 font-medium">
                              {new Date(vehicle.entryTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {vehicle.exitTime && (
                              <>
                                <span>-</span>
                                <span className="text-orange-600 font-medium">
                                  {new Date(vehicle.exitTime).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {vehicle.status === 'estacionado' ? (
                            <span className="inline-flex items-center px-2 py-1 rounded bg-green-500/10 text-green-600 font-medium text-xs">Atual</span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded bg-muted text-muted-foreground font-medium text-xs">Baixado</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  )
}
