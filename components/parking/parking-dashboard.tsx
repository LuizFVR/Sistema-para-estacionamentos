"use client"

import { useState, useEffect } from 'react'
import { useParking } from '@/hooks/use-parking'
import { useAuth } from '@/hooks/use-auth'
import { Sidebar } from './sidebar'
import { StatsCards } from './stats-cards'
import { BadgeReader } from './badge-reader'
import { PlateSearch } from './plate-search'
import { ParkingMap } from './parking-map'
import { ActivityList } from './activity-list'
import { VehicleTable } from './vehicle-table'
import { VehicleRegistration } from './vehicle-registration'
import { LoginForm } from './login-form'
import { GeneralDashboard } from './general-dashboard'
import { SystemUsersAdmin } from './system-users-admin'
import { AuditLogsDashboard } from './audit-logs'
import { VehicleHistory } from './vehicle-history'

export function ParkingDashboard() {
  const [activeTab, setActiveTab] = useState('entrada')
  const [dashboardView, setDashboardView] = useState<'diario' | 'geral' | 'historico'>('diario')
  
  const {
    vehicles,
    badges,
    spots,
    isLoaded: isParkingLoaded,
    getStats,
    registerEntry,
    registerExit,
    getAuthorizedVehiclePlates,
    getParkedVehiclePlates,
    searchByPlate,
    getParkedVehicles,
    getRecentActivity,
    getBusiestDays,
    addBadge,
    updateBadge,
    associateVehicles,
    removeAssociatedVehicle,
    deleteBadge,
    toggleBadgeStatus,
  } = useParking()

  const {
    user,
    isAuthenticated,
    isLoaded: isAuthLoaded,
    login,
    logout,
    isCoordenador,
  } = useAuth()

  const isLoaded = isParkingLoaded && isAuthLoaded

  useEffect(() => {
    if (isAuthenticated && isCoordenador()) {
      setActiveTab('dashboard')
    } else if (isAuthenticated) {
      setActiveTab('entrada')
    }
  }, [isAuthenticated, isCoordenador])

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-muted-foreground">Carregando sistema...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <LoginForm onLogin={login} />
  }

  const stats = getStats()
  const parkedVehicles = getParkedVehicles()
  const recentActivity = getRecentActivity(10)
  const busiestDays = getBusiestDays(10)
  const userIsCoordenador = isCoordenador()

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      <Sidebar 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        dashboardView={dashboardView}
        onDashboardViewChange={setDashboardView}
        user={user}
        onLogout={logout}
        isCoordenador={userIsCoordenador}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 md:h-screen md:overflow-y-auto">
        {activeTab === 'dashboard' && userIsCoordenador && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-foreground">Dashboard{dashboardView === 'diario' ? ' Diário' : dashboardView === 'geral' ? ' Geral' : ' - Histórico Veicular'}</h2>
            </div>

            {dashboardView === 'diario' && (
              <>
                <StatsCards stats={stats} />

                <div className="grid lg:grid-cols-3 gap-6">
                  <div className="lg:col-span-2">
                    <VehicleTable vehicles={parkedVehicles} />
                  </div>
                  <div>
                    <ActivityList vehicles={recentActivity} />
                  </div>
                </div>
              </>
            )}

            {dashboardView === 'geral' && userIsCoordenador && (
              <GeneralDashboard data={busiestDays} allVehicles={vehicles} />
            )}

            {dashboardView === 'historico' && userIsCoordenador && (
              <VehicleHistory vehicles={vehicles} />
            )}
          </div>
        )}

        {activeTab === 'dashboard' && !userIsCoordenador && (
          <div className="py-8 text-center text-muted-foreground">
            O dashboard geral e restrito ao coordenador.
          </div>
        )}

        {activeTab === 'entrada' && (
          <div className="py-8">
            <BadgeReader
              mode="entrada"
              onBadgeRead={async (accessCode, vehicleType, selectedPlate) =>
                registerEntry(accessCode, vehicleType, selectedPlate)
              }
              onGetVehicleOptions={async (accessCode) => getAuthorizedVehiclePlates(accessCode)}
            />
          </div>
        )}

        {activeTab === 'saida' && (
          <div className="py-8">
            <BadgeReader
              mode="saida"
              onBadgeRead={async (accessCode, _vehicleType, selectedPlate) =>
                registerExit(accessCode, selectedPlate)
              }
              onGetVehicleOptions={async (accessCode) => getParkedVehiclePlates(accessCode)}
            />
          </div>
        )}

        {activeTab === 'pesquisa' && (
          <div className="py-8">
            <PlateSearch onSearch={async (plate) => searchByPlate(plate)} />
          </div>
        )}

        {activeTab === 'vagas' && (
          <div className="py-6">
            <ParkingMap
              spots={spots}
              vehicles={vehicles}
              onManualExit={async (identifier, selectedPlate) => registerExit(identifier, selectedPlate)}
            />
          </div>
        )}

        {activeTab === 'cadastros' && userIsCoordenador && (
          <div className="py-6">
            <VehicleRegistration
              badges={badges}
              onAddBadge={addBadge}
              onUpdateBadge={updateBadge}
              onAssociateVehicles={associateVehicles}
              onRemoveVehicle={removeAssociatedVehicle}
              onDeleteBadge={deleteBadge}
              onToggleStatus={toggleBadgeStatus}
            />
          </div>
        )}

        {activeTab === 'usuarios-sistema' && userIsCoordenador && user && (
          <div className="py-6">
            <SystemUsersAdmin currentUserId={user.id} />
          </div>
        )}

        {activeTab === 'logs' && userIsCoordenador && (
          <div className="py-6">
            <AuditLogsDashboard />
          </div>
        )}
      </main>
    </div>
  )
}
