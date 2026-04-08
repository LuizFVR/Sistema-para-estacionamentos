"use client"

import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { CreditCard, CheckCircle2, XCircle } from 'lucide-react'
import type { Vehicle } from '@/lib/types'
import type { ParkingActionResult } from '@/hooks/use-parking'

interface BadgeReaderProps {
  mode: 'entrada' | 'saida'
  onBadgeRead: (
    accessCode: string,
    vehicleType?: 'carro' | 'moto' | 'van',
    selectedPlate?: string,
  ) => Promise<ParkingActionResult>
  onGetVehicleOptions: (identifier: string) => Promise<string[]>
}

export function BadgeReader({ mode, onBadgeRead, onGetVehicleOptions }: BadgeReaderProps) {
  const [identifier, setIdentifier] = useState('')
  const [selectedPlate, setSelectedPlate] = useState('')
  const [vehicleOptions, setVehicleOptions] = useState<string[]>([])
  const [result, setResult] = useState<ParkingActionResult | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  const hasMultipleOptions = vehicleOptions.length > 1

  useEffect(() => {
    if (!identifier.trim()) {
      setVehicleOptions([])
      setSelectedPlate('')
      return
    }

    const load = async () => {
      const options = await onGetVehicleOptions(identifier.trim())
      setVehicleOptions(options)

      if (options.length === 1) {
        setSelectedPlate(options[0])
      }
    }

    void load()
  }, [identifier, mode, onGetVehicleOptions])

  const resolvedPlate = useMemo(() => {
    if (selectedPlate.trim()) return selectedPlate.trim()
    if (vehicleOptions.length === 1) return vehicleOptions[0]
    return undefined
  }, [selectedPlate, vehicleOptions])

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!identifier.trim()) return

    setIsProcessing(true)
    await new Promise((resolve) => setTimeout(resolve, 600))

    const response = await onBadgeRead(identifier.trim(), undefined, resolvedPlate)

    if (response.requiresVehicleSelection && response.vehicleOptions?.length) {
      setVehicleOptions(response.vehicleOptions)
      if (response.vehicleOptions.length === 1) {
        setSelectedPlate(response.vehicleOptions[0])
      }
    }

    setResult(response)
    setIsProcessing(false)

    if (response.success) {
      setIdentifier('')
      setSelectedPlate('')
      setVehicleOptions([])
    }
  }

  return (
    <div className="bg-card rounded-xl border border-border p-6 max-w-xl mx-auto">
      <div className="flex items-center gap-3 mb-6">
        <div
          className={`w-12 h-12 rounded-xl flex items-center justify-center ${
            mode === 'entrada' ? 'bg-success/10' : 'bg-primary/10'
          }`}
        >
          <CreditCard className={`w-6 h-6 ${mode === 'entrada' ? 'text-success' : 'text-primary'}`} />
        </div>
        <div>
          <h2 className="text-xl font-semibold text-foreground">
            {mode === 'entrada' ? 'Registrar Entrada' : 'Registrar Saida'}
          </h2>
          <p className="text-sm text-muted-foreground">
            Informe codigo de acesso ou placa. Se houver mais de um veiculo, selecione abaixo.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-foreground mb-2">Codigo de Acesso ou Placa</label>
          <input
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
            placeholder="Ex: EST-AB12C-1234 ou ABC-1234"
            className="w-full px-4 py-3 bg-muted border border-border rounded-lg text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary text-lg font-mono"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Selecionar veiculo</label>
            <select
              value={selectedPlate}
              onChange={(e) => setSelectedPlate(e.target.value)}
              className="w-full px-4 py-3 bg-muted border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
              disabled={vehicleOptions.length === 0}
            >
              <option value="">Selecione a placa</option>
              {vehicleOptions.map((plate) => (
                <option key={plate} value={plate}>
                  {plate}
                </option>
              ))}
            </select>
          </div>
        </div>

        {hasMultipleOptions && !selectedPlate.trim() && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-3 py-2">
            Este usuario possui mais de um veiculo. Selecione a placa para continuar.
          </p>
        )}

        <button
          type="submit"
          disabled={!identifier.trim() || isProcessing}
          className={`w-full py-4 rounded-lg font-semibold text-lg transition-colors flex items-center justify-center gap-2 ${
            mode === 'entrada'
              ? 'bg-success text-success-foreground hover:bg-success/90 disabled:bg-success/50'
              : 'bg-primary text-primary-foreground hover:bg-primary/90 disabled:bg-primary/50'
          } disabled:cursor-not-allowed`}
        >
          {isProcessing ? (
            <>
              <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Processando...</span>
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5" />
              <span>{mode === 'entrada' ? 'Registrar Entrada' : 'Registrar Saida'}</span>
            </>
          )}
        </button>
      </form>

      {result && (
        <div
          className={`mt-6 p-4 rounded-lg flex items-start gap-3 ${
            result.success
              ? 'bg-success/10 border border-success/20'
              : 'bg-destructive/10 border border-destructive/20'
          }`}
        >
          {result.success ? (
            <CheckCircle2 className="w-5 h-5 text-success flex-shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-5 h-5 text-destructive flex-shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <p className={`font-medium ${result.success ? 'text-success' : 'text-destructive'}`}>
              {result.success ? 'Sucesso!' : 'Erro'}
            </p>
            <p className="text-sm text-foreground mt-1">{result.message}</p>
            {result.vehicle && (
              <div className="mt-2 text-sm text-muted-foreground">
                <p>
                  <strong>Placa:</strong> {result.vehicle.plate}
                </p>
                <p>
                  <strong>Proprietario:</strong> {result.vehicle.ownerName}
                </p>
                <p>
                  <strong>Departamento:</strong> {result.vehicle.department}
                </p>
                {result.duration && (
                  <p>
                    <strong>Duracao:</strong> {result.duration}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6 p-4 bg-muted/50 rounded-lg">
        <p className="text-xs text-muted-foreground text-center">
          Se o porteiro digitar a placa no campo principal, o sistema registra direto nesse veiculo.
        </p>
      </div>
    </div>
  )
}
