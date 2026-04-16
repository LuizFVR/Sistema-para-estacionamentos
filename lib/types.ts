export type UserRole = 'coordenador' | 'porteiro' | 'rh'
export type BadgeRole =
  | 'medico'
  | 'anestesista'
  | 'enfermagem'
  | 'fisioterapeuta'
  | 'recepcao'
  | 'equipe_limpeza'
  | 'equipe_manutencao'
  | 'ti'

export interface User {
  id: string
  username: string
  password?: string
  name: string
  role: UserRole
  department: string
  isActive: boolean
}

export interface Vehicle {
  id: string
  plate: string
  accessCode: string
  ownerName: string
  department: string
  vehicleType: 'carro' | 'moto' | 'van'
  vehicleModel?: string
  vehicleColor?: string
  entryTime: string
  exitTime: string | null
  spotNumber: number
  status: 'estacionado' | 'saiu'
}

export interface AuthorizedVehicle {
  id: string
  vehicleType: 'carro' | 'moto' | 'van'
  model: string
  color: string
  plate: string
}

export interface Badge {
  id: string
  matricula: string
  cpf: string
  accessCode: string
  ownerName: string
  department: string
  role: BadgeRole
  isActive: boolean
  vehicles: AuthorizedVehicle[]
}

export interface ParkingSpot {
  id: number
  isOccupied: boolean
  vehicleId: string | null
}

export interface ParkingStats {
  totalSpots: number
  occupiedSpots: number
  availableSpots: number
  occupancyRate: number
  todayEntries: number
  todayExits: number
}

export interface DailyOccupancyStat {
  dateKey: string
  label: string
  count: number
}
