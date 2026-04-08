"use client"

import { useEffect, useState, type FormEvent } from 'react'
import { Plus, Pencil, Trash2, Users, Shield } from 'lucide-react'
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
import type { User, UserRole } from '@/lib/types'

interface UsersResponse {
  success: boolean
  message?: string
  users?: User[]
}

interface UserResponse {
  success: boolean
  message: string
  user?: User
}

interface SystemUsersAdminProps {
  currentUserId: string
}

const roleLabels: Record<UserRole, string> = {
  diretoria: 'Diretoria',
  coordenador: 'Coordenador',
  funcionario: 'Funcionario',
  medico: 'Medico',
  enfermeiro: 'Enfermeiro',
  tecnico: 'Tecnico',
}

interface UserFormState {
  username: string
  name: string
  department: string
  role: UserRole
  password: string
  isActive: boolean
}

const emptyForm: UserFormState = {
  username: '',
  name: '',
  department: '',
  role: 'funcionario',
  password: '',
  isActive: true,
}

async function readJsonSafe<T>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T
  } catch {
    return null
  }
}

export function SystemUsersAdmin({ currentUserId }: SystemUsersAdminProps) {
  const [users, setUsers] = useState<User[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [form, setForm] = useState<UserFormState>(emptyForm)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const loadUsers = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/admin/users', {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
      })

      const data = await readJsonSafe<UsersResponse>(response)
      if (!response.ok || !data?.success) {
        setMessage({ type: 'error', text: data?.message ?? 'Falha ao carregar usuarios.' })
        setUsers([])
      } else {
        setUsers(data.users ?? [])
      }
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    void loadUsers()
  }, [])

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text })
    setTimeout(() => setMessage(null), 3500)
  }

  const openCreate = () => {
    setEditingUser(null)
    setForm(emptyForm)
    setIsDialogOpen(true)
  }

  const openEdit = (user: User) => {
    setEditingUser(user)
    setForm({
      username: user.username,
      name: user.name,
      department: user.department,
      role: user.role,
      password: '',
      isActive: user.isActive,
    })
    setIsDialogOpen(true)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()

    const isEdit = Boolean(editingUser)

    const payload = isEdit
      ? {
          name: form.name,
          department: form.department,
          role: form.role,
          isActive: form.isActive,
          password: form.password.trim() || undefined,
        }
      : {
          username: form.username,
          name: form.name,
          department: form.department,
          role: form.role,
          isActive: form.isActive,
          password: form.password,
        }

    const url = isEdit ? `/api/admin/users/${editingUser?.id}` : '/api/admin/users'
    const method = isEdit ? 'PATCH' : 'POST'

    const response = await fetch(url, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })

    const data = await readJsonSafe<UserResponse>(response)
    if (!response.ok || !data?.success) {
      showMessage('error', data?.message ?? 'Falha ao salvar usuario.')
      return
    }

    showMessage('success', data.message)
    setIsDialogOpen(false)
    setForm(emptyForm)
    setEditingUser(null)
    await loadUsers()
  }

  const handleDelete = async (userId: string) => {
    const response = await fetch(`/api/admin/users/${userId}`, {
      method: 'DELETE',
      credentials: 'include',
    })

    const data = await readJsonSafe<{ success: boolean; message: string }>(response)
    if (!response.ok || !data?.success) {
      showMessage('error', data?.message ?? 'Falha ao excluir usuario.')
      return
    }

    showMessage('success', data.message)
    await loadUsers()
  }

  return (
    <div className="space-y-6">
      {message && (
        <div
          className={`p-4 rounded-lg ${
            message.type === 'success'
              ? 'bg-accent/10 text-accent border border-accent/20'
              : 'bg-destructive/10 text-destructive border border-destructive/20'
          }`}
        >
          {message.text}
        </div>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="w-5 h-5" />
              Administracao de Usuarios do Sistema
            </CardTitle>
            <CardDescription>
              Tela exclusiva da diretoria para cadastrar e administrar usuarios de acesso.
            </CardDescription>
          </div>

          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button onClick={openCreate}>
                <Plus className="w-4 h-4 mr-2" />
                Novo Usuario
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>{editingUser ? 'Editar Usuario' : 'Novo Usuario'}</DialogTitle>
                <DialogDescription>
                  {editingUser
                    ? 'Atualize os dados, permissao e status do usuario.'
                    : 'Preencha os dados para criar um novo usuario no sistema.'}
                </DialogDescription>
              </DialogHeader>

              <form onSubmit={handleSubmit} className="space-y-4">
                {!editingUser && (
                  <div className="space-y-2">
                    <Label htmlFor="username">Usuario de login</Label>
                    <Input
                      id="username"
                      value={form.username}
                      onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value.toLowerCase() }))}
                      placeholder="Ex.: joao.silva"
                      required
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="name">Nome</Label>
                  <Input
                    id="name"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Departamento</Label>
                    <Input
                      value={form.department}
                      onChange={(e) => setForm((prev) => ({ ...prev, department: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Perfil</Label>
                    <Select
                      value={form.role}
                      onValueChange={(value) => setForm((prev) => ({ ...prev, role: value as UserRole }))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="diretoria">Diretoria</SelectItem>
                        <SelectItem value="coordenador">Coordenador</SelectItem>
                        <SelectItem value="funcionario">Funcionario</SelectItem>
                        <SelectItem value="medico">Medico</SelectItem>
                        <SelectItem value="enfermeiro">Enfermeiro</SelectItem>
                        <SelectItem value="tecnico">Tecnico</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="password">
                    {editingUser ? 'Nova senha (opcional)' : 'Senha'}
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={form.password}
                    onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                    placeholder={editingUser ? 'Deixe em branco para manter atual' : 'Minimo 8 caracteres'}
                    required={!editingUser}
                  />
                </div>

                <div className="flex items-center gap-2">
                  <input
                    id="isActive"
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm((prev) => ({ ...prev, isActive: e.target.checked }))}
                  />
                  <Label htmlFor="isActive">Usuario ativo</Label>
                </div>

                <DialogFooter>
                  <DialogClose asChild>
                    <Button type="button" variant="outline">
                      Cancelar
                    </Button>
                  </DialogClose>
                  <Button type="submit">{editingUser ? 'Salvar alteracoes' : 'Criar usuario'}</Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>

        <CardContent>
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Carregando usuarios...</p>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Nome</TableHead>
                    <TableHead>Perfil</TableHead>
                    <TableHead>Departamento</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Acoes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-mono">{user.username}</TableCell>
                      <TableCell>{user.name}</TableCell>
                      <TableCell>
                        <span className="inline-flex items-center gap-1">
                          {user.role === 'diretoria' && <Shield className="w-3 h-3" />}
                          {roleLabels[user.role]}
                        </span>
                      </TableCell>
                      <TableCell>{user.department}</TableCell>
                      <TableCell>
                        <BadgeUI variant={user.isActive ? 'default' : 'secondary'}>
                          {user.isActive ? 'Ativo' : 'Inativo'}
                        </BadgeUI>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {user.id !== currentUserId && (
                          <>
                            <Button variant="outline" size="sm" onClick={() => openEdit(user)}>
                              <Pencil className="w-3.5 h-3.5" />
                            </Button>
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button variant="destructive" size="sm">
                                  <Trash2 className="w-3.5 h-3.5" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>Excluir usuario?</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    Essa acao remove o usuario {user.username} permanentemente.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction onClick={() => void handleDelete(user.id)}>
                                    Excluir
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
