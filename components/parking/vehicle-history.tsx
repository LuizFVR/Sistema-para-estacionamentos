"use client"

import { useState, useRef, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import type { Vehicle } from '@/lib/types'
import { Search, Car } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

interface VehicleHistoryProps {
  vehicles: Vehicle[]
}

export function VehicleHistory({ vehicles }: VehicleHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  // Ocultar sugestões quando clicar fora
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Gerar sugestões unicas (Placas e Nomes)
  const uniqueSuggestions = Array.from(
    new Set(vehicles.flatMap(v => [v.plate, v.ownerName]))
  ).filter(Boolean)

  const activeSuggestions = searchTerm 
    ? uniqueSuggestions.filter(s => 
        s.toLowerCase().includes(searchTerm.toLowerCase()) && 
        s.toLowerCase() !== searchTerm.toLowerCase()
      ).slice(0, 6)
    : []

  const filteredVehicles = vehicles.filter(vehicle => {
    // Search Term Filter
    const matchesSearch = 
      !searchTerm || 
      vehicle.plate.toLowerCase().includes(searchTerm.toLowerCase()) || 
      vehicle.ownerName.toLowerCase().includes(searchTerm.toLowerCase())
      
    // Start Date Filter
    let matchesStartDate = true
    if (startDate) {
      const vEntry = new Date(vehicle.entryTime)
      const sDate = new Date(startDate + 'T00:00:00')
      matchesStartDate = vEntry >= sDate
    }

    // End Date Filter
    let matchesEndDate = true
    if (endDate) {
      const vEntry = new Date(vehicle.entryTime)
      const eDate = new Date(endDate + 'T23:59:59')
      matchesEndDate = vEntry <= eDate
    }

    return matchesSearch && matchesStartDate && matchesEndDate
  }).sort((a, b) => new Date(b.entryTime).getTime() - new Date(a.entryTime).getTime())

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Buscar Movimentações</CardTitle>
          <CardDescription>Pesquise o histórico por placa, ocupante ou intervalo de datas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="search">Placa ou Ocupante</Label>
              <div className="relative" ref={containerRef}>
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="search"
                  placeholder="EX: ABC1234 ou João..."
                  className="pl-9"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setShowSuggestions(true)
                  }}
                  onFocus={() => setShowSuggestions(true)}
                  autoComplete="off"
                />
                
                {showSuggestions && activeSuggestions.length > 0 && (
                  <div className="absolute top-11 left-0 right-0 z-50 bg-popover border border-border rounded-md shadow-md overflow-hidden">
                    <ul className="max-h-48 overflow-y-auto py-1">
                      {activeSuggestions.map((suggestion, index) => (
                        <li 
                          key={index}
                          className="px-3 py-2 text-sm text-popover-foreground hover:bg-muted cursor-pointer transition-colors"
                          onClick={() => {
                            setSearchTerm(suggestion)
                            setShowSuggestions(false)
                          }}
                        >
                          {suggestion}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="startDate">Data Inicial</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="endDate">Data Final</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Resultados Encontrados ({filteredVehicles.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {filteredVehicles.length === 0 ? (
            <div className="p-12 text-center flex flex-col items-center border rounded-lg border-dashed">
              <Car className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="text-lg font-medium text-foreground">Nenhuma movimentação encontrada</p>
              <p className="text-sm text-muted-foreground">Tente alterar os filtros de busca acima.</p>
            </div>
          ) : (
            <div className="overflow-x-auto border rounded-lg">
              <table className="w-full">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Placa</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Ocupante / Setor</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Entrada</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Saída</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Tempo</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredVehicles.map((vehicle) => {
                    const entryObj = new Date(vehicle.entryTime)
                    const exitObj = vehicle.exitTime ? new Date(vehicle.exitTime) : null
                    
                    let durationText = '-'
                    if (exitObj) {
                      const diffMs = exitObj.getTime() - entryObj.getTime()
                      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60))
                      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
                      durationText = `${diffHrs}h ${diffMins}min`
                    } else {
                      const diffMs = new Date().getTime() - entryObj.getTime()
                      const diffHrs = Math.floor(diffMs / (1000 * 60 * 60))
                      const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))
                      durationText = `${diffHrs}h ${diffMins}min (em andamento)`
                    }

                    return (
                      <tr key={vehicle.id} className="hover:bg-muted/30 transition-colors">
                        <td className="py-3 px-4 text-sm font-mono font-medium">{vehicle.plate}</td>
                        <td className="py-3 px-4 text-sm">
                          {vehicle.ownerName}
                          <span className="block text-xs text-muted-foreground">{vehicle.department}</span>
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {entryObj.toLocaleDateString('pt-BR')} <br/>
                          <span className="text-green-600 font-medium">
                            {entryObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {exitObj ? (
                            <>
                              {exitObj.toLocaleDateString('pt-BR')} <br/>
                              <span className="text-orange-600 font-medium">
                                {exitObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </>
                          ) : (
                            '-'
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {durationText}
                        </td>
                        <td className="py-3 px-4 text-sm">
                          {vehicle.status === 'estacionado' ? (
                            <span className="inline-flex items-center px-2 py-1 rounded bg-green-500/10 text-green-600 font-medium text-xs">Pátio</span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 rounded bg-muted text-muted-foreground font-medium text-xs">Baixado</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
