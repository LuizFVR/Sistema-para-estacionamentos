"use client"

import { Car, Building2, LogOut, User, Shield, Users } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { User as UserType, UserRole } from '@/lib/types'

interface HeaderProps {
  activeTab: string
  onTabChange: (tab: string) => void
  user: UserType | null
  onLogout: () => Promise<void>
  isDiretoria: boolean
}

const roleLabels: Record<UserRole, string> = {
  diretoria: 'Diretoria',
  coordenador: 'Coordenador',
  funcionario: 'Funcionário',
  medico: 'Médico',
  enfermeiro: 'Enfermeiro',
  tecnico: 'Técnico',
}

export function Header({ activeTab, onTabChange, user, onLogout, isDiretoria }: HeaderProps) {
  const tabs = [
    { id: 'entrada', label: 'Entrada' },
    { id: 'saida', label: 'Saída' },
    { id: 'pesquisa', label: 'Pesquisa' },
    { id: 'vagas', label: 'Vagas' },
    ...(isDiretoria ? [
      { id: 'dashboard', label: 'Dashboard' },
      { id: 'cadastros', label: 'Cadastros' },
    ] : []),
  ]

  return (
    <header className="bg-card border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
              <Car className="w-6 h-6 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-foreground">Estacionamento</h1>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Building2 className="w-3 h-3" />
                <span>Hospital Central</span>
              </div>
            </div>
          </div>
          
          <nav className="flex items-center gap-1 bg-muted p-1 rounded-lg">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="w-4 h-4 text-primary" />
                </div>
                <div className="text-left hidden sm:block">
                  <p className="text-sm font-medium leading-none">{user?.name}</p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    {isDiretoria && <Shield className="w-3 h-3" />}
                    {user?.role && roleLabels[user.role]}
                  </p>
                </div>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.department}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {isDiretoria && (
                <>
                  <DropdownMenuItem onClick={() => onTabChange('usuarios-sistema')}>
                    <Users className="mr-2 h-4 w-4" />
                    <span>Usuarios do Sistema</span>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}
              <DropdownMenuItem onClick={() => void onLogout()} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sair</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
