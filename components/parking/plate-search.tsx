"use client"

import { useState, type FormEvent } from 'react'
import { Search, Car, Clock, MapPin, User, Building } from 'lucide-react'
import type { Vehicle } from '@/lib/types'

interface PlateSearchProps {
  onSearch: (plate: string) => Promise<Vehicle[]>
}

function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function calculateDuration(entryTime: string, exitTime: string | null): string {
  const entry = new Date(entryTime)
  const exit = exitTime ? new Date(exitTime) : new Date()
  const durationMs = exit.getTime() - entry.getTime()
  const hours = Math.floor(durationMs / (1000 * 60 * 60))
  const minutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60))
  return `${hours}h ${minutes}min`
}

export function PlateSearch({ onSearch }: PlateSearchProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [results, setResults] = useState<Vehicle[]>([])
  const [hasSearched, setHasSearched] = useState(false)

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault()
    if (!searchQuery.trim()) return
    
    const searchResults = await onSearch(searchQuery)
    setResults(searchResults)
    setHasSearched(true)
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-card rounded-xl border border-border p-6 mb-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
            <Search className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-foreground">Pesquisa de Veículos</h2>
            <p className="text-sm text-muted-foreground">
              Pesquise por placa completa ou parcial
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex gap-3">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value.toUpperCase())}
            placeholder="Digite a placa (ex: ABC-1234)"
            className="flex-1 px-4 py-3 bg-muted border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary font-mono text-lg"
          />
          <button
            type="submit"
            className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-semibold hover:bg-primary/90 transition-colors flex items-center gap-2"
          >
            <Search className="w-5 h-5" />
            <span>Pesquisar</span>
          </button>
        </form>
      </div>

      {hasSearched && (
        <div className="space-y-4">
          {results.length > 0 ? (
            <>
              <p className="text-sm text-muted-foreground">
                {results.length} resultado(s) encontrado(s)
              </p>
              {results.map((vehicle) => (
                <div
                  key={vehicle.id}
                  className="bg-card rounded-xl border border-border p-5"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        vehicle.status === 'estacionado' 
                          ? 'bg-success/10' 
                          : 'bg-muted'
                      }`}>
                        <Car className={`w-5 h-5 ${
                          vehicle.status === 'estacionado' 
                            ? 'text-success' 
                            : 'text-muted-foreground'
                        }`} />
                      </div>
                      <div>
                        <p className="font-mono text-xl font-bold text-foreground">
                          {vehicle.plate}
                        </p>
                        <span className={`inline-block px-2 py-0.5 rounded-full text-xs font-medium ${
                          vehicle.status === 'estacionado'
                            ? 'bg-success/10 text-success'
                            : 'bg-muted text-muted-foreground'
                        }`}>
                          {vehicle.status === 'estacionado' ? 'Estacionado' : 'Saiu'}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-muted-foreground">Tipo</p>
                      <p className="font-medium text-foreground capitalize">{vehicle.vehicleType}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-border">
                    <div className="flex items-center gap-2">
                      <User className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Proprietário</p>
                        <p className="text-sm font-medium text-foreground">{vehicle.ownerName}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Building className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Departamento</p>
                        <p className="text-sm font-medium text-foreground">{vehicle.department}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Vaga</p>
                        <p className="text-sm font-medium text-foreground">#{vehicle.spotNumber}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-muted-foreground" />
                      <div>
                        <p className="text-xs text-muted-foreground">Duração</p>
                        <p className="text-sm font-medium text-foreground">
                          {calculateDuration(vehicle.entryTime, vehicle.exitTime)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-4 border-t border-border grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Entrada</p>
                      <p className="text-foreground">{formatDate(vehicle.entryTime)}</p>
                    </div>
                    {vehicle.exitTime && (
                      <div>
                        <p className="text-muted-foreground">Saída</p>
                        <p className="text-foreground">{formatDate(vehicle.exitTime)}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </>
          ) : (
            <div className="bg-card rounded-xl border border-border p-8 text-center">
              <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                <Search className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-medium text-foreground mb-2">
                Nenhum veículo encontrado
              </h3>
              <p className="text-sm text-muted-foreground">
                Não encontramos nenhum veículo com a placa "{searchQuery}"
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
