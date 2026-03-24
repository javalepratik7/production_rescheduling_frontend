import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, WrenchIcon } from 'lucide-react'
import Modal from '../components/Modal'
import { PageLoader, ErrorMsg, EmptyState } from '../components/UI'
import { machinesApi } from '../api/client'

const TYPES    = ['CNC', 'VMC', 'LATHE', 'DRILL']
const STATUSES = ['ACTIVE', 'BREAKDOWN', 'MAINTENANCE']
const emptyMachine = { machine_id: '', machine_type: 'CNC', available_from: 1, status: 'ACTIVE' }
const emptyMaint   = { start_day: '', end_day: '', reason: '' }

export default function Machines() {
  const qc = useQueryClient()
  const [modal,     setModal]     = useState(null)
  const [maintModal, setMaintModal] = useState(null) // { machine_id }
  const [form,      setForm]      = useState(emptyMachine)
  const [maintForm, setMaintForm] = useState(emptyMaint)
  const [error,     setError]     = useState('')
  const [maintErr,  setMaintErr]  = useState('')

  const { data, isLoading, isError, error: fetchErr } = useQuery({
    queryKey: ['machines'],
    queryFn: machinesApi.getAll,
  })

  const createMut = useMutation({
    mutationFn: machinesApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['machines'] }); setModal(null) },
    onError: (e) => setError(e.message),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => machinesApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['machines'] }); setModal(null) },
    onError: (e) => setError(e.message),
  })
  const deleteMut = useMutation({
    mutationFn: machinesApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['machines'] }),
    onError: (e) => alert(e.message),
  })
  const addMaintMut = useMutation({
    mutationFn: ({ id, data }) => machinesApi.addMaintenance(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['machines'] }); setMaintModal(null) },
    onError: (e) => setMaintErr(e.message),
  })
  const removeMaintMut = useMutation({
    mutationFn: ({ machineId, windowId }) => machinesApi.removeMaintenance(machineId, windowId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['machines'] }),
    onError: (e) => alert(e.message),
  })

  const openCreate = () => { setForm(emptyMachine); setError(''); setModal({ mode: 'create' }) }
  const openEdit   = (m) => {
    setForm({ machine_id: m.machine_id, machine_type: m.machine_type, available_from: m.available_from, status: m.status })
    setError(''); setModal({ mode: 'edit', id: m.machine_id })
  }

  const handleSubmit = (e) => {
    e.preventDefault(); setError('')
    const payload = { ...form, available_from: Number(form.available_from) }
    if (modal.mode === 'create') createMut.mutate(payload)
    else updateMut.mutate({ id: modal.id, data: payload })
  }

  const handleMaintSubmit = (e) => {
    e.preventDefault(); setMaintErr('')
    addMaintMut.mutate({
      id: maintModal.machine_id,
      data: { start_day: Number(maintForm.start_day), end_day: Number(maintForm.end_day), reason: maintForm.reason },
    })
  }

  const machines = data?.data ?? []
  const isSaving = createMut.isPending || updateMut.isPending

  const statusBadge = { ACTIVE: 'badge-active', BREAKDOWN: 'badge-breakdown', MAINTENANCE: 'badge-maintenance' }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Machines</h1>
          <p className="page-subtitle">Manage CNC, VMC and other production machines</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Machine
        </button>
      </div>

      {isLoading && <PageLoader />}
      {isError && <ErrorMsg message={fetchErr.message} />}

      {!isLoading && !isError && (
        <div className="space-y-4">
          {machines.length === 0 ? (
            <div className="card"><EmptyState message="No machines found." /></div>
          ) : machines.map((m) => (
            <div key={m.machine_id} className="card space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-lg text-slate-800">{m.machine_id}</span>
                  <span className="badge bg-slate-100 text-slate-600">{m.machine_type}</span>
                  <span className={statusBadge[m.status]}>{m.status}</span>
                  <span className="text-xs text-slate-400">Available from Day {m.available_from}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    className="btn-secondary text-xs py-1.5 px-3"
                    onClick={() => { setMaintForm(emptyMaint); setMaintErr(''); setMaintModal({ machine_id: m.machine_id }) }}
                  >
                    <WrenchIcon className="w-3 h-3" /> Add Maintenance
                  </button>
                  <button className="p-1.5 rounded hover:bg-blue-50 text-blue-500" onClick={() => openEdit(m)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button className="p-1.5 rounded hover:bg-red-50 text-red-500" onClick={() => {
                    if (confirm(`Delete machine ${m.machine_id}?`)) deleteMut.mutate(m.machine_id)
                  }}>
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Maintenance windows */}
              {m.maintenance_windows?.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-2">Maintenance Windows</p>
                  <div className="flex flex-wrap gap-2">
                    {m.maintenance_windows.map((mw) => (
                      <div key={mw.id} className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 text-xs">
                        <WrenchIcon className="w-3 h-3 text-amber-600" />
                        <span className="font-medium text-amber-800">Day {mw.start_day}–{mw.end_day}</span>
                        {mw.reason && <span className="text-amber-600">· {mw.reason}</span>}
                        <button
                          className="ml-1 text-amber-400 hover:text-red-500"
                          onClick={() => {
                            if (confirm('Remove this maintenance window?'))
                              removeMaintMut.mutate({ machineId: m.machine_id, windowId: mw.id })
                          }}
                        >✕</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create / Edit machine modal */}
      {modal && (
        <Modal title={modal.mode === 'create' ? 'New Machine' : `Edit — ${modal.id}`} onClose={() => setModal(null)}>
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorMsg message={error} />}
            {modal.mode === 'create' && (
              <div>
                <label className="form-label">Machine ID *</label>
                <input className="form-input font-mono" placeholder="M4" required
                  value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })} />
              </div>
            )}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="form-label">Type *</label>
                <select className="form-select" value={form.machine_type}
                  onChange={(e) => setForm({ ...form, machine_type: e.target.value })}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Available From *</label>
                <input className="form-input" type="number" min="1"
                  value={form.available_from} onChange={(e) => setForm({ ...form, available_from: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Status *</label>
                <select className="form-select" value={form.status}
                  onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={isSaving}>
                {isSaving ? 'Saving...' : modal.mode === 'create' ? 'Create' : 'Update'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Add maintenance window modal */}
      {maintModal && (
        <Modal title={`Add Maintenance — ${maintModal.machine_id}`} onClose={() => setMaintModal(null)}>
          <form onSubmit={handleMaintSubmit} className="space-y-4">
            {maintErr && <ErrorMsg message={maintErr} />}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Start Day *</label>
                <input className="form-input" type="number" min="1" required
                  value={maintForm.start_day} onChange={(e) => setMaintForm({ ...maintForm, start_day: e.target.value })} />
              </div>
              <div>
                <label className="form-label">End Day *</label>
                <input className="form-input" type="number" min="1" required
                  value={maintForm.end_day} onChange={(e) => setMaintForm({ ...maintForm, end_day: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="form-label">Reason</label>
              <input className="form-input" placeholder="Scheduled maintenance..."
                value={maintForm.reason} onChange={(e) => setMaintForm({ ...maintForm, reason: e.target.value })} />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setMaintModal(null)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={addMaintMut.isPending}>
                {addMaintMut.isPending ? 'Adding...' : 'Add Window'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
