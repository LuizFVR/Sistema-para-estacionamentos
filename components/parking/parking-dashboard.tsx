"use client"

import { useState, useEffect } from 'react'
import { useParking } from '@/hooks/use-parking'
import { useAuth } from '@/hooks/use-auth'
import { Header } from './header'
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

export function ParkingDashboard() {
  const [activeTab, setActiveTab] = useState('entrada')
  const [dashboardView, setDashboardView] = useState<'diario' | 'geral'>('diario')
  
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
    deleteBadge,
    toggleBadgeStatus,
  } = useParking()

  const {
    user,
    isAuthenticated,
    isLoaded: isAuthLoaded,
    login,
    logout,
    isDiretoria,
  } = useAuth()

  const isLoaded = isParkingLoaded && isAuthLoaded

  useEffect(() => {
    if (isAuthenticated && isDiretoria()) {
      setActiveTab('dashboard')
    } else if (isAuthenticated) {
      setActiveTab('entrada')
    }
  }, [isAuthenticated, isDiretoria])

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
  const userIsDiretoria = isDiretoria()

  return (
    <div className="min-h-screen bg-background">
      <Header 
        activeTab={activeTab} 
        onTabChange={setActiveTab} 
        user={user}
        onLogout={logout}
        isDiretoria={userIsDiretoria}
      />

      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'dashboard' && userIsDiretoria && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold text-foreground">Dashboard</h2>
              <div className="bg-muted p-1 rounded-lg flex gap-1">
                <button
                  onClick={() => setDashboardView('diario')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    dashboardView === 'diario'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Diario
                </button>
                <button
                  onClick={() => setDashboardView('geral')}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    dashboardView === 'geral'
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Geral
                </button>
              </div>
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

            {dashboardView === 'geral' && userIsDiretoria && (
              <GeneralDashboard data={busiestDays} />
            )}
          </div>
        )}

        {activeTab === 'dashboard' && !userIsDiretoria && (
          <div className="py-8 text-center text-muted-foreground">
            O dashboard geral e restrito a diretoria.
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
            <ParkingMap spots={spots} vehicles={vehicles} />
          </div>
        )}

        {activeTab === 'cadastros' && userIsDiretoria && (
          <div className="py-6">
            <VehicleRegistration
              badges={badges}
              onAddBadge={addBadge}
              onUpdateBadge={updateBadge}
              onAssociateVehicles={associateVehicles}
              onDeleteBadge={deleteBadge}
              onToggleStatus={toggleBadgeStatus}
            />
          </div>
        )}

        {activeTab === 'usuarios-sistema' && userIsDiretoria && user && (
          <div className="py-6">
            <SystemUsersAdmin currentUserId={user.id} />
          </div>
        )}
      </main>
    </div>
  )
}
