'use client'

import { useCallback, useEffect, useState } from 'react'
import { format } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { UserRole } from '@/lib/types'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { useToast } from '@/hooks/use-toast'
import { Loader2, RefreshCw } from 'lucide-react'

interface AuditLog {
  id: string
  action: string
  entity: string
  entityId: string | null
  details: string | null
  createdAt: string
  actorUser: {
    name: string
    role: UserRole
    username: string
  } | null
}

const roleColors: Record<UserRole, string> = {
  coordenador: 'bg-primary/10 text-primary hover:bg-primary/20',
  rh: 'bg-primary/10 text-primary hover:bg-primary/20',
  porteiro: 'bg-muted text-muted-foreground hover:bg-muted/80',
}

const roleLabels: Record<UserRole, string> = {
  coordenador: 'Coordenador',
  rh: 'RH',
  porteiro: 'Porteiro',
}

export function AuditLogsDashboard() {
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const { toast } = useToast()

  const fetchLogs = useCallback(async (currentPage = 1) => {
    try {
      setIsLoading(true)
      const res = await fetch(`/api/admin/logs?page=${currentPage}`)
      if (!res.ok) throw new Error('Falha ao carregar logs')

      const data = await res.json()
      setLogs(data.logs)
      setTotal(data.total)
    } catch {
      toast({
        title: 'Erro',
        description: 'Não foi possível carregar os logs do sistema.',
        variant: 'destructive'
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void fetchLogs(page)
  }, [fetchLogs, page])

  const formatAction = (action: string) => {
    const map: Record<string, string> = {
      'LOGIN': 'Login no sistema',
      'LOGOUT': 'Logout',
      'CREATE_BADGE': 'Cadastro de Crachá',
      'UPDATE_BADGE': 'Atualização de Crachá',
      'VEHICLE_ENTRY': 'Entrada de Veículo',
      'VEHICLE_EXIT': 'Saída de Veículo',
      'CREATE_USER': 'Criação de Usuário',
      'UPDATE_USER': 'Atualização de Usuário',
      'DEACTIVATE_USER': 'Desativação de Usuário'
    }
    return map[action] || action
  }

  const formatEntity = (entity: string) => {
    const map: Record<string, string> = {
      'AUTH': 'Autenticação',
      'BADGE': 'Crachá',
      'PARKING': 'Estacionamento',
      'USER': 'Usuário'
    }
    return map[entity] || entity
  }

  return (
    <Card className="w-full">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Histórico de Operações</CardTitle>
          <CardDescription>
            Acompanhe as ações realizadas pelos usuários no sistema.
          </CardDescription>
        </div>
        <Button 
          variant="outline" 
          size="icon" 
          onClick={() => {
            void fetchLogs(page)
          }} 
          disabled={isLoading}
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
        </Button>
      </CardHeader>
      <CardContent>
        <div className="rounded-md border max-h-[600px] overflow-auto relative">
          <Table>
            <TableHeader className="bg-muted/50 sticky top-0 z-10">
              <TableRow>
                <TableHead>Data/Hora</TableHead>
                <TableHead>Usuário</TableHead>
                <TableHead>Função</TableHead>
                <TableHead>Módulo</TableHead>
                <TableHead>Ação</TableHead>
                <TableHead className="min-w-[250px]">Detalhes</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center">
                    <Loader2 className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ) : logs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                    Nenhum log encontrado
                  </TableCell>
                </TableRow>
              ) : (
                logs.map((log) => (
                  <TableRow key={log.id}>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(log.createdAt), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })}
                    </TableCell>
                    <TableCell className="font-medium">
                      {log.actorUser?.name || 'Sistema'}
                    </TableCell>
                    <TableCell>
                      {log.actorUser && (
                        <Badge variant="secondary" className={roleColors[log.actorUser.role]}>
                          {roleLabels[log.actorUser.role]}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{formatEntity(log.entity)}</Badge>
                    </TableCell>
                    <TableCell className="font-medium text-sm">
                      {formatAction(log.action)}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground max-w-[300px] truncate" title={log.details || ''}>
                      {log.details || '-'}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
        
        <div className="flex items-center justify-between mt-4">
          <p className="text-sm text-muted-foreground">
            Total de {total} registros
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1 || isLoading}
            >
              Anterior
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage(p => p + 1)}
              disabled={logs.length < 50 || isLoading}
            >
              Próxima
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
