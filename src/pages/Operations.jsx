import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2 } from 'lucide-react'
import Modal from '../components/Modal'
import { PageLoader, ErrorMsg, EmptyState } from '../components/UI'
import { operationsApi, projectsApi } from '../api/client'

const TYPES = ['CNC', 'VMC', 'LATHE', 'DRILL']
const empty = { project_id: '', operation_id: '', machine_type: 'CNC', duration: 1, sequence_order: 1 }
const priorityBadge = { HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low' }

export default function Operations() {
  const qc = useQueryClient()
  const [modal,   setModal]   = useState(null)
  const [form,    setForm]    = useState(empty)
  const [filter,  setFilter]  = useState('')
  const [error,   setError]   = useState('')

  const { data: opsData, isLoading, isError, error: fetchErr } = useQuery({
    queryKey: ['operations', filter],
    queryFn: () => operationsApi.getAll(filter || undefined),
  })

  const { data: projData } = useQuery({ queryKey: ['projects'], queryFn: projectsApi.getAll })

  const createMut = useMutation({
    mutationFn: operationsApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['operations'] }); setModal(null) },
    onError: (e) => setError(e.message),
  })
  const updateMut = useMutation({
    mutationFn: ({ id, data }) => operationsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['operations'] }); setModal(null) },
    onError: (e) => setError(e.message),
  })
  const deleteMut = useMutation({
    mutationFn: operationsApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['operations'] }),
    onError: (e) => alert(e.message),
  })

  const openCreate = () => { setForm(empty); setError(''); setModal({ mode: 'create' }) }
  const openEdit   = (op) => {
    setForm({ project_id: op.project_id, operation_id: op.operation_id, machine_type: op.machine_type, duration: op.duration, sequence_order: op.sequence_order })
    setError(''); setModal({ mode: 'edit', id: op.id })
  }

  const handleSubmit = (e) => {
    e.preventDefault(); setError('')
    const payload = { ...form, duration: Number(form.duration), sequence_order: Number(form.sequence_order) }
    if (modal.mode === 'create') createMut.mutate(payload)
    else updateMut.mutate({ id: modal.id, data: payload })
  }

  const projects   = projData?.data ?? []
  const operations = opsData?.data ?? []
  const isSaving   = createMut.isPending || updateMut.isPending

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Operations</h1>
          <p className="page-subtitle">Work items assigned to projects and machine types</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Operation
        </button>
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <label className="text-sm text-slate-600 font-medium">Filter by project:</label>
        <select
          className="form-select w-48"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="">All projects</option>
          {projects.map((p) => (
            <option key={p.project_id} value={p.project_id}>{p.project_id} — {p.name}</option>
          ))}
        </select>
      </div>

      {isLoading && <PageLoader />}
      {isError && <ErrorMsg message={fetchErr.message} />}

      {!isLoading && !isError && (
        <div className="card p-0 overflow-hidden">
          {operations.length === 0 ? (
            <EmptyState message="No operations found." />
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Project', 'Operation ID', 'Machine Type', 'Duration', 'Sequence', 'Priority', 'Actions'].map((h) => (
                    <th key={h} className="table-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {operations.map((op) => (
                  <tr key={op.id} className="hover:bg-slate-50 transition-colors">
                    <td className="table-td">
                      <div>
                        <span className="font-mono font-semibold text-slate-800">{op.project_id}</span>
                        <p className="text-xs text-slate-400">{op.project_name}</p>
                      </div>
                    </td>
                    <td className="table-td font-mono">{op.operation_id}</td>
                    <td className="table-td">
                      <span className="badge bg-blue-50 text-blue-700">{op.machine_type}</span>
                    </td>
                    <td className="table-td">{op.duration} day{op.duration > 1 ? 's' : ''}</td>
                    <td className="table-td text-center text-slate-600">{op.sequence_order}</td>
                    <td className="table-td">
                      <span className={priorityBadge[op.priority]}>{op.priority}</span>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <button className="p-1.5 rounded hover:bg-blue-50 text-blue-500" onClick={() => openEdit(op)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button className="p-1.5 rounded hover:bg-red-50 text-red-500" onClick={() => {
                          if (confirm(`Delete operation ${op.operation_id}?`)) deleteMut.mutate(op.id)
                        }}>
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {modal && (
        <Modal
          title={modal.mode === 'create' ? 'New Operation' : 'Edit Operation'}
          onClose={() => setModal(null)}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorMsg message={error} />}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Project *</label>
                {modal.mode === 'create' ? (
                  <select className="form-select" required value={form.project_id}
                    onChange={(e) => setForm({ ...form, project_id: e.target.value })}>
                    <option value="">Select project...</option>
                    {projects.map((p) => (
                      <option key={p.project_id} value={p.project_id}>{p.project_id} — {p.name}</option>
                    ))}
                  </select>
                ) : (
                  <input className="form-input bg-slate-50" disabled value={form.project_id} />
                )}
              </div>
              {modal.mode === 'create' && (
                <div>
                  <label className="form-label">Operation ID *</label>
                  <input className="form-input font-mono" placeholder="OP2" required
                    value={form.operation_id} onChange={(e) => setForm({ ...form, operation_id: e.target.value })} />
                </div>
              )}
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="form-label">Machine Type *</label>
                <select className="form-select" value={form.machine_type}
                  onChange={(e) => setForm({ ...form, machine_type: e.target.value })}>
                  {TYPES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Duration (days) *</label>
                <input className="form-input" type="number" min="1" required
                  value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Sequence Order *</label>
                <input className="form-input" type="number" min="1"
                  value={form.sequence_order} onChange={(e) => setForm({ ...form, sequence_order: e.target.value })} />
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
    </div>
  )
}
