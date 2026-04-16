"use client"

import { Car, Building2, LogOut, User, Shield, Users, ArrowRightLeft, ArrowLeftRight, Search, CarFront, LayoutDashboard, Settings, FileText } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ModeToggle } from '@/components/mode-toggle'
import type { User as UserType, UserRole } from '@/lib/types'

interface SidebarProps {
  activeTab: string
  onTabChange: (tab: string) => void
  dashboardView: 'diario' | 'geral' | 'historico'
  onDashboardViewChange: (view: 'diario' | 'geral' | 'historico') => void
  user: UserType | null
  onLogout: () => Promise<void>
  isCoordenador: boolean
}

const roleLabels: Record<UserRole, string> = {
  coordenador: 'Coordenador',
  porteiro: 'Porteiro',
  rh: 'RH',
}

export function Sidebar({ activeTab, onTabChange, dashboardView, onDashboardViewChange, user, onLogout, isCoordenador }: SidebarProps) {
  const tabs = [
    { id: 'entrada', label: 'Entrada', icon: ArrowRightLeft },
    { id: 'saida', label: 'Saída', icon: ArrowLeftRight },
    { id: 'pesquisa', label: 'Pesquisa', icon: Search },
    { id: 'vagas', label: 'Vagas', icon: CarFront },
    ...(isCoordenador ? [
      { id: 'cadastros', label: 'Cadastros', icon: Settings },
    ] : []),
  ]

  return (
    <aside className="w-full md:w-64 bg-card border-r border-border shrink-0 flex flex-col md:h-screen sticky top-0 z-50">
      <div className="p-4 border-b border-border flex items-center justify-between md:justify-start gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary flex shrink-0 items-center justify-center">
            <Car className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-foreground leading-tight">Estacionamento</h1>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <Building2 className="w-3 h-3" />
              <span>Hospital Central</span>
            </div>
          </div>
        </div>
        
        {/* Usado apenas no mobile para facilitar acesso rapido ao usuario e tema */}
        <div className="md:hidden flex items-center gap-2">
          <ModeToggle />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="icon" className="w-10 h-10 rounded-full">
                <User className="w-4 h-4 text-primary" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{user?.name}</p>
                  <p className="text-xs leading-none text-muted-foreground">
                    {user?.department} • {user?.role && roleLabels[user.role]}
                  </p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => void onLogout()} className="text-destructive focus:text-destructive">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Sair</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Menu de nivegacão */}
      <nav className="flex-1 p-4 flex md:flex-col gap-2 overflow-x-auto md:overflow-x-hidden md:overflow-y-auto items-center md:items-stretch border-b md:border-b-0 border-border">
        <span className="hidden md:block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 ml-1">Menu</span>
        
        {isCoordenador && (
          <Accordion type="single" collapsible defaultValue="dashboard-ac" className="w-full">
            <AccordionItem value="dashboard-ac" className="border-b-0">
              <AccordionTrigger className="flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors hover:bg-muted hover:no-underline [&[data-state=open]]:bg-muted data-[state=closed]:text-muted-foreground data-[state=open]:text-foreground">
                <div className="flex items-center gap-3">
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Dashboard</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-1 pb-0 pl-11 pr-2 space-y-1">
                <button
                  onClick={() => {
                    onTabChange('dashboard')
                    onDashboardViewChange('diario')
                  }}
                  className={`w-full flex items-center justify-start gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    activeTab === 'dashboard' && dashboardView === 'diario'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  Diário
                </button>
                <button
                  onClick={() => {
                    onTabChange('dashboard')
                    onDashboardViewChange('geral')
                  }}
                  className={`w-full flex justify-start items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    activeTab === 'dashboard' && dashboardView === 'geral'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  Geral
                </button>
                <button
                  onClick={() => {
                    onTabChange('dashboard')
                    onDashboardViewChange('historico')
                  }}
                  className={`w-full flex justify-start items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    activeTab === 'dashboard' && dashboardView === 'historico'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  Histórico Veicular
                </button>
                <button
                  onClick={() => onTabChange('logs')}
                  className={`w-full flex justify-start items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors ${
                    activeTab === 'logs'
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                  }`}
                >
                  Logs / Auditoria
                </button>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        )}

        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex items-center gap-3 px-4 py-3 rounded-md text-sm font-medium transition-colors whitespace-nowrap md:whitespace-normal group ${
              activeTab === tab.id
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <tab.icon className={`w-4 h-4 shrink-0 ${activeTab === tab.id ? 'text-primary-foreground' : 'text-muted-foreground group-hover:text-foreground'}`} />
            <span>{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* Roda-pé da Sidebar apenas no Desktop */}
      <div className="p-4 border-t border-border hidden md:flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-muted-foreground">Tema Visual</span>
          <ModeToggle />
        </div>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="w-full justify-start gap-3 h-14 px-3" title="Opções do Usuário">
              <div className="w-8 h-8 rounded-full bg-primary/10 flex shrink-0 items-center justify-center">
                <User className="w-4 h-4 text-primary" />
              </div>
              <div className="text-left flex-1 overflow-hidden">
                <p className="text-sm font-medium leading-none truncate">{user?.name}</p>
                <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1 truncate">
                  {isCoordenador && <Shield className="w-3 h-3 shrink-0" />}
                  <span className="truncate">{user?.role && roleLabels[user.role]}</span>
                </p>
              </div>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-full min-w-56" side="right" sideOffset={16}>
            <DropdownMenuLabel>
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.name}</p>
                <p className="text-xs leading-none text-muted-foreground">
                  {user?.department}
                </p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {isCoordenador && (
              <>
                <DropdownMenuItem onClick={() => onTabChange('usuarios-sistema')}>
                  <Users className="mr-2 h-4 w-4" />
                  <span>Usuarios do Sistema</span>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onClick={() => void onLogout()} className="text-destructive focus:text-destructive cursor-pointer">
              <LogOut className="mr-2 h-4 w-4" />
              <span>Sair</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
