"use client"

import { useState, type FormEvent } from 'react'
import { Plus, Search, Edit2, Trash2, Check, X, CreditCard, Printer, Car } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge as BadgeUI } from '@/components/ui/badge'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import type { Badge, BadgeRole } from '@/lib/types'
import type { VehicleAssociationInput } from '@/hooks/use-parking'
import { AccessBarcode } from './access-barcode'

interface VehicleRegistrationProps {
  badges: Badge[]
  onAddBadge: (badge: Omit<Badge, 'id' | 'accessCode' | 'vehicles'>) => Promise<{
    success: boolean
    message: string
    badge?: Badge
  }>
  onUpdateBadge: (id: string, badge: Partial<Badge>) => Promise<{ success: boolean; message: string; badge?: Badge }>
  onAssociateVehicles: (id: string, vehicles: VehicleAssociationInput[]) => Promise<{
    success: boolean
    message: string
    badge?: Badge
  }>
  onRemoveVehicle: (badgeId: string, vehicleId: string) => Promise<{
    success: boolean
    message: string
    badge?: Badge
  }>
  onDeleteBadge: (id: string) => Promise<{ success: boolean; message: string }>
  onToggleStatus: (id: string) => Promise<{ success: boolean; message: string }>
}

const roleLabels: Record<BadgeRole, string> = {
  medico: 'Medico',
  anestesista: 'Anestesista',
  enfermagem: 'Enfermagem',
  fisioterapeuta: 'Fisioterapeuta',
  recepcao: 'Recepcao',
  equipe_limpeza: 'Equipe de Limpeza',
  equipe_manutencao: 'Equipe de Manutencao',
  ti: 'TI',
}

const departments = [
  'Administracao',
  'Cardiologia',
  'Cirurgia',
  'Diretoria Geral',
  'Emergencia',
  'Enfermagem',
  'Farmacia',
  'Laboratorio',
  'Ortopedia',
  'Pediatria',
  'Radiologia',
  'UTI',
]

interface UserFormData {
  matricula: string
  cpf: string
  ownerName: string
  department: string
  role: BadgeRole
  isActive: boolean
}

interface VehicleFormRow {
  vehicleType: 'carro' | 'moto' | 'van'
  model: string
  color: string
  plate: string
}

const initialUserFormData: UserFormData = {
  matricula: '',
  cpf: '',
  ownerName: '',
  department: '',
  role: 'medico',
  isActive: true,
}

const initialVehicleRow: VehicleFormRow = {
  vehicleType: 'carro',
  model: '',
  color: '',
  plate: '',
}

function normalizePlate(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

function isMercosulPlate(normalizedPlate: string): boolean {
  return /^[A-Z]{3}[0-9][A-Z][0-9]{2}$/.test(normalizedPlate)
}

function isLegacyPlate(normalizedPlate: string): boolean {
  return /^[A-Z]{3}[0-9]{4}$/.test(normalizedPlate)
}

function formatPlate(value: string): string {
  const cleaned = normalizePlate(value)
  if (isMercosulPlate(cleaned)) return cleaned
  if (isLegacyPlate(cleaned)) return `${cleaned.slice(0, 3)}-${cleaned.slice(3)}`
  return cleaned
}

export function VehicleRegistration({
  badges,
  onAddBadge,
  onUpdateBadge,
  onAssociateVehicles,
  onRemoveVehicle,
  onDeleteBadge,
  onToggleStatus,
}: VehicleRegistrationProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [userFormData, setUserFormData] = useState<UserFormData>(initialUserFormData)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false)
  const [isVehicleDialogOpen, setIsVehicleDialogOpen] = useState(false)
  const [vehicleRows, setVehicleRows] = useState<VehicleFormRow[]>([{ ...initialVehicleRow }])
  const [selectedBadgeIdForVehicle, setSelectedBadgeIdForVehicle] = useState<string | null>(null)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const selectedBadgeForVehicle = selectedBadgeIdForVehicle
    ? badges.find((badge) => badge.id === selectedBadgeIdForVehicle) ?? null
    : null

  const formatCpf = (value: string): string => {
    const digits = value.replace(/\D/g, '').slice(0, 11)
    if (digits.length <= 3) return digits
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`
  }

  const filteredBadges = badges.filter((badge) => {
    const search = searchTerm.toLowerCase()
    return (
      badge.matricula.toLowerCase().includes(search) ||
      badge.cpf.includes(search) ||
      badge.accessCode.toLowerCase().includes(search) ||
      badge.ownerName.toLowerCase().includes(search) ||
      badge.vehicles.some((vehicle) => vehicle.plate.toLowerCase().includes(search)) ||
      badge.department.toLowerCase().includes(search)
    )
  })

  const handleUserSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const userData = {
      matricula: userFormData.matricula.toUpperCase().trim(),
      cpf: userFormData.cpf,
      ownerName: userFormData.ownerName,
      department: userFormData.department,
      role: userFormData.role,
      isActive: userFormData.isActive,
    }

    const result = editingId ? await onUpdateBadge(editingId, userData) : await onAddBadge(userData)

    setMessage({ type: result.success ? 'success' : 'error', text: result.message })
    if (result.success) {
      setUserFormData(initialUserFormData)
      setEditingId(null)
      setIsUserDialogOpen(false)
    }

    setTimeout(() => setMessage(null), 3500)
  }

  const handleEdit = (badge: Badge) => {
    setUserFormData({
      matricula: badge.matricula,
      cpf: formatCpf(badge.cpf),
      ownerName: badge.ownerName,
      department: badge.department,
      role: badge.role,
      isActive: badge.isActive,
    })
    setEditingId(badge.id)
    setIsUserDialogOpen(true)
  }

  const handleOpenVehicleAssociation = (badge: Badge) => {
    setSelectedBadgeIdForVehicle(badge.id)
    setVehicleRows([{ ...initialVehicleRow }])
    setIsVehicleDialogOpen(true)
  }

  const handleVehicleRowChange = (index: number, patch: Partial<VehicleFormRow>) => {
    setVehicleRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }

  const handleAddVehicleRow = () => {
    setVehicleRows((prev) => [...prev, { ...initialVehicleRow }])
  }

  const handleVehicleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!selectedBadgeIdForVehicle) return

    const payload = vehicleRows
      .map((row) => ({
        vehicleType: row.vehicleType,
        model: row.model.trim(),
        color: row.color.trim(),
        plate: formatPlate(row.plate),
      }))
      .filter((item) => item.plate.length > 0)

    const result = await onAssociateVehicles(selectedBadgeIdForVehicle, payload)
    setMessage({ type: result.success ? 'success' : 'error', text: result.message })

    if (result.success) {
      setIsVehicleDialogOpen(false)
      setVehicleRows([{ ...initialVehicleRow }])
      setSelectedBadgeIdForVehicle(null)
    }

    setTimeout(() => setMessage(null), 3500)
  }

  const handleDelete = async (id: string) => {
    const result = await onDeleteBadge(id)
    setMessage({ type: result.success ? 'success' : 'error', text: result.message })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleRemoveVehicle = async (badgeId: string, vehicleId: string) => {
    const result = await onRemoveVehicle(badgeId, vehicleId)
    setMessage({ type: result.success ? 'success' : 'error', text: result.message })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleToggleStatus = async (id: string) => {
    const result = await onToggleStatus(id)
    setMessage({ type: result.success ? 'success' : 'error', text: result.message })
    setTimeout(() => setMessage(null), 3000)
  }

  const handleOpenUserDialog = () => {
    setUserFormData(initialUserFormData)
    setEditingId(null)
    setIsUserDialogOpen(true)
  }

  const handlePrintCard = (badge: Badge) => {
    const barcodeSvgId = `barcode-${badge.id}`
    const barcodeElement = document.getElementById(barcodeSvgId)
    if (!barcodeElement) return

    const popup = window.open('', '_blank', 'width=820,height=620')
    if (!popup) return

    const barcodeMarkup = barcodeElement.outerHTML
    const cpf = formatCpf(badge.cpf)

    popup.document.write(`
      <html>
        <head>
          <title>Etiqueta de Acesso - ${badge.matricula}</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 0; padding: 24px; color: #111827; background: #ffffff; }
            .card { width: 520px; border: 1px solid #d1d5db; border-radius: 12px; padding: 18px; }
            .title { font-size: 18px; font-weight: 700; margin-bottom: 12px; }
            .line { font-size: 13px; margin: 6px 0; }
            .label { color: #4b5563; font-weight: 600; }
            .access { font-family: 'Courier New', monospace; font-size: 14px; font-weight: 700; margin-top: 12px; padding: 8px 10px; border-radius: 6px; background: #f3f4f6; }
            .barcode { margin-top: 14px; padding: 10px; border: 1px dashed #9ca3af; border-radius: 8px; display: inline-block; }
            .vehicles { margin-top: 10px; padding-left: 20px; }
            .hint { margin-top: 10px; font-size: 11px; color: #6b7280; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="title">Cartao de Acesso - Estacionamento</div>
            <div class="line"><span class="label">Nome:</span> ${badge.ownerName}</div>
            <div class="line"><span class="label">Matricula:</span> ${badge.matricula}</div>
            <div class="line"><span class="label">CPF:</span> ${cpf}</div>
            <div class="line"><span class="label">Departamento:</span> ${badge.department}</div>
            <div class="access">Codigo de Acesso: ${badge.accessCode}</div>
            <div class="barcode">${barcodeMarkup}</div>
            <div class="hint">Apresente este cartao no leitor de codigo de barras para liberar entrada e saida.</div>
          </div>
          <script>window.onload = function() { window.print(); }</script>
        </body>
      </html>
    `)
    popup.document.close()
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`p-4 rounded-lg flex items-center gap-2 ${
            message.type === 'success'
              ? 'bg-accent/10 text-accent border border-accent/20'
              : 'bg-destructive/10 text-destructive border border-destructive/20'
          }`}
        >
          {message.type === 'success' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
          <span>{message.text}</span>
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="w-5 h-5" />
              Cadastro de Usuarios e Acessos
            </CardTitle>
            <CardDescription className="mt-1">
              Cadastre o usuario e associe veiculos depois pelo botao dedicado.
            </CardDescription>
          </div>

          <Dialog open={isUserDialogOpen} onOpenChange={setIsUserDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={handleOpenUserDialog}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Usuario
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>{editingId ? 'Editar Usuario' : 'Novo Usuario'}</DialogTitle>
                <DialogDescription>
                  {editingId
                    ? 'Atualize os dados do usuario.'
                    : 'Cadastre o usuario. Depois associe veiculos no botao ao lado de editar.'}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleUserSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="matricula">Matricula</Label>
                    <Input
                      id="matricula"
                      placeholder="Ex: MAT-1024"
                      value={userFormData.matricula}
                      onChange={(e) => setUserFormData({ ...userFormData, matricula: e.target.value.toUpperCase() })}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cpf">CPF</Label>
                    <Input
                      id="cpf"
                      placeholder="000.000.000-00"
                      value={userFormData.cpf}
                      onChange={(e) => setUserFormData({ ...userFormData, cpf: formatCpf(e.target.value) })}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="ownerName">Nome do Usuario</Label>
                  <Input
                    id="ownerName"
                    placeholder="Nome completo"
                    value={userFormData.ownerName}
                    onChange={(e) => setUserFormData({ ...userFormData, ownerName: e.target.value })}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="department">Departamento</Label>
                    <Select
                      value={userFormData.department}
                      onValueChange={(value) => setUserFormData({ ...userFormData, department: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((dept) => (
                          <SelectItem key={dept} value={dept}>
                            {dept}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="role">Cargo</Label>
                    <Select
                      value={userFormData.role}
                      onValueChange={(value) => setUserFormData({ ...userFormData, role: value as BadgeRole })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecione" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(roleLabels).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <DialogFooter className="gap-2 sm:gap-0">
                  <DialogClose asChild>
                    <Button type="button" variant="outline">Cancelar</Button>
                  </DialogClose>
                  <Button type="submit">{editingId ? 'Salvar Alteracoes' : 'Cadastrar Usuario'}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <Dialog open={isVehicleDialogOpen} onOpenChange={setIsVehicleDialogOpen}>
            <DialogContent className="sm:max-w-2xl">
              <DialogHeader>
                <DialogTitle>Associar Veiculos</DialogTitle>
                <DialogDescription>
                  Informe tipo, modelo, cor e placa. Use + para adicionar mais veiculos.
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleVehicleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label>Veiculos associados</Label>
                  <div className="border rounded-md overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead>Placa</TableHead>
                          <TableHead>Tipo</TableHead>
                          <TableHead>Modelo</TableHead>
                          <TableHead>Cor</TableHead>
                          <TableHead className="text-right">Acoes</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {!selectedBadgeForVehicle || selectedBadgeForVehicle.vehicles.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={5} className="text-center text-muted-foreground py-3">
                              Nenhum veiculo associado.
                            </TableCell>
                          </TableRow>
                        ) : (
                          selectedBadgeForVehicle.vehicles.map((vehicle) => (
                            <TableRow key={vehicle.id}>
                              <TableCell className="font-mono">{vehicle.plate}</TableCell>
                              <TableCell className="capitalize">{vehicle.vehicleType}</TableCell>
                              <TableCell>{vehicle.model}</TableCell>
                              <TableCell>{vehicle.color}</TableCell>
                              <TableCell className="text-right">
                                <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <Button variant="ghost" size="icon" title="Remover veiculo">
                                      <Trash2 className="w-4 h-4 text-destructive" />
                                    </Button>
                                  </AlertDialogTrigger>
                                  <AlertDialogContent>
                                    <AlertDialogHeader>
                                      <AlertDialogTitle>Remover veiculo?</AlertDialogTitle>
                                      <AlertDialogDescription>
                                        Deseja remover a placa {vehicle.plate} deste usuario?
                                      </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                      <AlertDialogCancel>Nao</AlertDialogCancel>
                                      <AlertDialogAction
                                        onClick={() => {
                                          if (!selectedBadgeForVehicle) return
                                          void handleRemoveVehicle(selectedBadgeForVehicle.id, vehicle.id)
                                        }}
                                      >
                                        Sim
                                      </AlertDialogAction>
                                    </AlertDialogFooter>
                                  </AlertDialogContent>
                                </AlertDialog>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>

                {vehicleRows.map((row, index) => (
                  <div key={index} className="grid grid-cols-1 md:grid-cols-4 gap-3 border rounded-md p-3">
                    <Select
                      value={row.vehicleType}
                      onValueChange={(value) => handleVehicleRowChange(index, { vehicleType: value as VehicleFormRow['vehicleType'] })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Tipo" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="carro">Carro</SelectItem>
                        <SelectItem value="moto">Moto</SelectItem>
                        <SelectItem value="van">Van</SelectItem>
                      </SelectContent>
                    </Select>

                    <Input
                      placeholder="Modelo"
                      value={row.model}
                      onChange={(e) => handleVehicleRowChange(index, { model: e.target.value })}
                    />

                    <Input
                      placeholder="Cor"
                      value={row.color}
                      onChange={(e) => handleVehicleRowChange(index, { color: e.target.value })}
                    />

                    <Input
                      placeholder="ABC1D23 ou ABC-1234"
                      value={row.plate}
                      onChange={(e) => handleVehicleRowChange(index, { plate: e.target.value.toUpperCase() })}
                    />
                  </div>
                ))}

                <div className="flex items-center justify-between">
                  <Button type="button" variant="outline" onClick={handleAddVehicleRow}>
                    <Plus className="w-4 h-4 mr-2" />
                    Adicionar Veiculo
                  </Button>

                  <div className="flex gap-2">
                    <DialogClose asChild>
                      <Button type="button" variant="outline">Cancelar</Button>
                    </DialogClose>
                    <Button type="submit">Salvar Veiculos</Button>
                  </div>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          <div className="flex items-center gap-4 mb-4">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por matricula, CPF, codigo, nome ou placa..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="text-sm text-muted-foreground">{filteredBadges.length} de {badges.length} registros</div>
          </div>

          <div className="border rounded-lg overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead>Matricula</TableHead>
                  <TableHead>CPF</TableHead>
                  <TableHead>Codigo de Acesso</TableHead>
                  <TableHead>Codigo de Barras</TableHead>
                  <TableHead>Usuario</TableHead>
                  <TableHead>Departamento</TableHead>
                  <TableHead>Cargo</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-right">Acoes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBadges.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      {searchTerm ? 'Nenhum registro encontrado.' : 'Nenhum cadastro realizado.'}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBadges.map((badge) => (
                    <TableRow key={badge.id}>
                      <TableCell className="font-mono font-medium">{badge.matricula}</TableCell>
                      <TableCell className="font-mono">{formatCpf(badge.cpf)}</TableCell>
                      <TableCell className="font-mono text-xs">{badge.accessCode}</TableCell>
                      <TableCell>
                        <div className="space-y-2">
                          <AccessBarcode value={badge.accessCode} svgId={`barcode-${badge.id}`} />
                          <Button type="button" variant="outline" size="sm" className="w-full" onClick={() => handlePrintCard(badge)}>
                            <Printer className="w-4 h-4 mr-2" />
                            Imprimir
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>{badge.ownerName}</TableCell>
                      <TableCell>{badge.department}</TableCell>
                      <TableCell>{roleLabels[badge.role]}</TableCell>
                      <TableCell className="text-center">
                        <BadgeUI variant={badge.isActive ? 'default' : 'secondary'} className={badge.isActive ? 'bg-accent text-accent-foreground' : ''}>
                          {badge.isActive ? 'Ativo' : 'Inativo'}
                        </BadgeUI>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="icon" onClick={() => handleToggleStatus(badge.id)} title={badge.isActive ? 'Desativar' : 'Ativar'}>
                            {badge.isActive ? <X className="w-4 h-4 text-destructive" /> : <Check className="w-4 h-4 text-accent" />}
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(badge)} title="Editar Usuario">
                            <Edit2 className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleOpenVehicleAssociation(badge)} title="Associar Veiculos">
                            <Car className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" title="Excluir">
                                <Trash2 className="w-4 h-4 text-destructive" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Confirmar Exclusao</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Tem certeza que deseja excluir a matricula <strong>{badge.matricula}</strong> de <strong>{badge.ownerName}</strong>?
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => void handleDelete(badge.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                  Excluir
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
