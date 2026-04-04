import { useState, useEffect, useCallback, type FormEvent } from 'react'
import {
  Users,
  Shield,
  Plus,
  X,
  Loader2,
  Check,
  Ban,
  Building,
} from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import {
  fetchUsers,
  fetchRoles,
  fetchOrgs,
  createUser,
  updateUser,
  assignRole,
  removeRole,
  createRole,
  createOrg,
} from '../api'
import type { UserOut, RoleOut, OrgOut } from '../types'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

type Tab = 'users' | 'roles' | 'orgs'

export default function SettingsPage() {
  const [tab, setTab] = useState<Tab>('users')

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto"
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
        <p className="text-gray-500">Manage users, roles, and organizations.</p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 mb-6 bg-gray-100 p-1 rounded-xl w-fit">
        {([
          { key: 'users', label: 'Users', icon: Users },
          { key: 'roles', label: 'Roles', icon: Shield },
          { key: 'orgs', label: 'Organizations', icon: Building },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={cn(
              'flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all',
              tab === key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            )}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'users' && <UsersTab />}
      {tab === 'roles' && <RolesTab />}
      {tab === 'orgs' && <OrgsTab />}
    </motion.div>
  )
}


// ─── Users Tab ───────────────────────────────────────────────────────

function UsersTab() {
  const [users, setUsers] = useState<UserOut[]>([])
  const [roles, setRoles] = useState<RoleOut[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [u, r] = await Promise.all([fetchUsers(), fetchRoles()])
      setUsers(u)
      setRoles(r)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleToggleActive = async (user: UserOut) => {
    const newActive = !user.is_active
    // Optimistic update
    setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: newActive } : u))
    try {
      const updated = await updateUser(user.id, { is_active: newActive })
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u))
    } catch (err) {
      // Revert on error
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, is_active: !newActive } : u))
      setError(err instanceof Error ? err.message : 'Failed to update')
    }
  }

  const handleAssignRole = async (userId: string, roleName: string) => {
    // Optimistic update — UI updates instantly
    setUsers(prev => prev.map(u =>
      u.id === userId ? { ...u, roles: [...u.roles, roleName] } : u
    ))
    try {
      const updated = await assignRole(userId, roleName)
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u))
    } catch (err) {
      // Revert on error
      setUsers(prev => prev.map(u =>
        u.id === userId ? { ...u, roles: u.roles.filter(r => r !== roleName) } : u
      ))
      setError(err instanceof Error ? err.message : 'Failed to assign role')
    }
  }

  const handleRemoveRole = async (userId: string, roleName: string) => {
    // Optimistic update — UI updates instantly
    setUsers(prev => prev.map(u =>
      u.id === userId ? { ...u, roles: u.roles.filter(r => r !== roleName) } : u
    ))
    try {
      const updated = await removeRole(userId, roleName)
      setUsers(prev => prev.map(u => u.id === updated.id ? updated : u))
    } catch (err) {
      // Revert on error
      setUsers(prev => prev.map(u =>
        u.id === userId ? { ...u, roles: [...u.roles, roleName] } : u
      ))
      setError(err instanceof Error ? err.message : 'Failed to remove role')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Loading users...</span>
      </div>
    )
  }

  return (
    <div>
      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">{error}</div>}

      <div className="flex justify-end mb-4">
        <button
          onClick={() => setShowCreate(true)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all text-sm font-medium"
        >
          <Plus size={16} />
          Create User
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <CreateUserForm
            roles={roles}
            onClose={() => setShowCreate(false)}
            onCreated={(u) => { setUsers(prev => [...prev, u]); setShowCreate(false) }}
          />
        )}
      </AnimatePresence>

      <div className="bg-white rounded-2xl border border-[#E1E3E1] overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-[#E1E3E1]">
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">User</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Roles</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E3E1]">
            {users.map((user) => (
              <tr key={user.id} className="hover:bg-gray-50 transition-all">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
                      {user.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium text-gray-900">{user.username}</div>
                      <div className="text-xs text-gray-500">{user.email || 'No email'}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <div className="flex flex-wrap gap-1.5">
                    {user.roles.map((role) => (
                      <span
                        key={role}
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium',
                          role === 'admin' ? 'bg-red-50 text-red-700' :
                          role === 'editor' ? 'bg-amber-50 text-amber-700' :
                          'bg-blue-50 text-blue-700'
                        )}
                      >
                        {role}
                        <button
                          onClick={() => handleRemoveRole(user.id, role)}
                          className="hover:bg-black/10 rounded-full p-0.5"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                    {/* Add role dropdown */}
                    <RoleDropdown
                      roles={roles}
                      assigned={user.roles}
                      onSelect={(roleName) => handleAssignRole(user.id, roleName)}
                    />
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span className={cn(
                    'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                    user.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                  )}>
                    <div className={cn('w-1.5 h-1.5 rounded-full', user.is_active ? 'bg-emerald-500' : 'bg-red-500')} />
                    {user.is_active ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleToggleActive(user)}
                    className={cn(
                      'p-2 rounded-lg transition-all',
                      user.is_active
                        ? 'text-gray-400 hover:text-red-600 hover:bg-red-50'
                        : 'text-gray-400 hover:text-emerald-600 hover:bg-emerald-50'
                    )}
                    title={user.is_active ? 'Disable user' : 'Enable user'}
                  >
                    {user.is_active ? <Ban size={18} /> : <Check size={18} />}
                  </button>
                </td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-400">
                  <Users size={32} className="mx-auto mb-2 text-gray-300" />
                  <p className="text-sm">No users found</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}


function RoleDropdown({
  roles,
  assigned,
  onSelect,
}: {
  roles: RoleOut[]
  assigned: string[]
  onSelect: (name: string) => void
}) {
  const [open, setOpen] = useState(false)
  const available = roles.filter((r) => !assigned.includes(r.name))

  if (available.length === 0) return null

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-500 hover:bg-gray-200 transition-all"
      >
        <Plus size={10} />
      </button>
      {open && (
        <div className="absolute z-10 mt-1 bg-white border border-[#E1E3E1] rounded-xl shadow-lg py-1 min-w-[120px]">
          {available.map((role) => (
            <button
              key={role.id}
              onClick={() => { onSelect(role.name); setOpen(false) }}
              className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              {role.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}


function CreateUserForm({
  roles,
  onClose,
  onCreated,
}: {
  roles: RoleOut[]
  onClose: () => void
  onCreated: (u: UserOut) => void
}) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [email, setEmail] = useState('')
  const [selectedRoles, setSelectedRoles] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const toggleRole = (name: string) => {
    setSelectedRoles(prev =>
      prev.includes(name) ? prev.filter(r => r !== name) : [...prev, name]
    )
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const user = await createUser({
        username,
        password,
        email: email || undefined,
        role_names: selectedRoles,
      })
      onCreated(user)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create user')
    } finally {
      setLoading(false)
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      className="overflow-hidden"
    >
      <div className="bg-white rounded-2xl border border-[#E1E3E1] shadow-sm p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-gray-900">Create User</h3>
          <button onClick={onClose} className="p-1 text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                required
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                required
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                disabled={loading}
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Roles</label>
            <div className="flex gap-2">
              {roles.map((role) => (
                <button
                  key={role.id}
                  type="button"
                  onClick={() => toggleRole(role.name)}
                  className={cn(
                    'px-3 py-1.5 rounded-lg text-sm font-medium border transition-all',
                    selectedRoles.includes(role.name)
                      ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
                      : 'bg-gray-50 border-[#E1E3E1] text-gray-500 hover:border-gray-300'
                  )}
                >
                  {role.name}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-500 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm text-gray-500 hover:text-gray-700">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all"
            >
              {loading ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </div>
    </motion.div>
  )
}


// ─── Roles Tab ───────────────────────────────────────────────────────

function RolesTab() {
  const [roles, setRoles] = useState<RoleOut[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setRoles(await fetchRoles())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load roles')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setCreating(true)
    setError('')
    try {
      const role = await createRole({ name: newName, description: newDesc || undefined })
      setRoles(prev => [...prev, role])
      setNewName('')
      setNewDesc('')
      setShowCreate(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create role')
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Loading roles...</span>
      </div>
    )
  }

  return (
    <div>
      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">{error}</div>}

      <div className="flex justify-end mb-4">
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all text-sm font-medium"
        >
          <Plus size={16} />
          Create Role
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#E1E3E1] shadow-sm p-6 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Name</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    required
                    disabled={creating}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Description</label>
                  <input
                    type="text"
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    disabled={creating}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-500">Cancel</button>
                <button type="submit" disabled={creating} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all">
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {roles.map((role) => (
          <div key={role.id} className="bg-white rounded-2xl border border-[#E1E3E1] p-5 shadow-sm">
            <div className="flex items-center gap-3 mb-2">
              <div className={cn(
                'w-10 h-10 rounded-lg flex items-center justify-center shrink-0',
                role.name === 'admin' ? 'bg-red-50 text-red-600' :
                role.name === 'editor' ? 'bg-amber-50 text-amber-600' :
                'bg-blue-50 text-blue-600'
              )}>
                <Shield size={20} />
              </div>
              <div>
                <div className="font-medium text-gray-900">{role.name}</div>
                <div className="text-xs text-gray-500">{role.description || 'No description'}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}


// ─── Orgs Tab ────────────────────────────────────────────────────────

function OrgsTab() {
  const [orgs, setOrgs] = useState<OrgOut[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newSlug, setNewSlug] = useState('')
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setOrgs(await fetchOrgs())
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orgs')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault()
    setCreating(true)
    setError('')
    try {
      const org = await createOrg({ name: newName, slug: newSlug })
      setOrgs(prev => [...prev, org])
      setNewName('')
      setNewSlug('')
      setShowCreate(false)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create org')
    } finally {
      setCreating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-gray-500">
        <Loader2 size={16} className="animate-spin" />
        <span className="text-sm">Loading organizations...</span>
      </div>
    )
  }

  return (
    <div>
      {error && <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm mb-4">{error}</div>}

      <div className="flex justify-end mb-4">
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-all text-sm font-medium"
        >
          <Plus size={16} />
          Create Organization
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <form onSubmit={handleCreate} className="bg-white rounded-2xl border border-[#E1E3E1] shadow-sm p-6 mb-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Name</label>
                  <input
                    type="text"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    required
                    disabled={creating}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-1">Slug</label>
                  <input
                    type="text"
                    value={newSlug}
                    onChange={(e) => setNewSlug(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none"
                    required
                    disabled={creating}
                    placeholder="my-org"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setShowCreate(false)} className="px-4 py-2 text-sm text-gray-500">Cancel</button>
                <button type="submit" disabled={creating} className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-all">
                  {creating ? 'Creating...' : 'Create'}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {orgs.map((org) => (
          <div key={org.id} className="bg-white rounded-2xl border border-[#E1E3E1] p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
                <Building size={20} />
              </div>
              <div>
                <div className="font-medium text-gray-900">{org.name}</div>
                <div className="text-xs text-gray-500">{org.slug}</div>
              </div>
            </div>
          </div>
        ))}
        {orgs.length === 0 && (
          <div className="col-span-3 text-center py-12 text-gray-400">
            <Building size={32} className="mx-auto mb-2 text-gray-300" />
            <p className="text-sm">No organizations yet</p>
          </div>
        )}
      </div>
    </div>
  )
}
