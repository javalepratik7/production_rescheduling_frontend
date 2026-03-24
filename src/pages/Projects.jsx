import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, IndianRupee } from 'lucide-react'
import Modal from '../components/Modal'
import { PageLoader, ErrorMsg, EmptyState } from '../components/UI'
import { projectsApi } from '../api/client'

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW']
const empty = { project_id: '', name: '', priority: 'MEDIUM', due_day: '', delay_penalty: '' }

const priorityBadge = { HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low' }

export default function Projects() {
  const qc = useQueryClient()
  const [modal, setModal] = useState(null) // null | { mode:'create'|'edit', data }
  const [form, setForm] = useState(empty)
  const [error, setError] = useState('')

  const { data, isLoading, isError, error: fetchErr } = useQuery({
    queryKey: ['projects'],
    queryFn: projectsApi.getAll,
  })

  const createMut = useMutation({
    mutationFn: projectsApi.create,
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); closeModal() },
    onError: (e) => setError(e.message),
  })

  const updateMut = useMutation({
    mutationFn: ({ id, data }) => projectsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['projects'] }); closeModal() },
    onError: (e) => setError(e.message),
  })

  const deleteMut = useMutation({
    mutationFn: projectsApi.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['projects'] }),
    onError: (e) => alert(e.message),
  })

  const openCreate = () => { setForm(empty); setError(''); setModal({ mode: 'create' }) }
  const openEdit   = (p) => {
    setForm({ project_id: p.project_id, name: p.name, priority: p.priority, due_day: p.due_day, delay_penalty: p.delay_penalty })
    setError('')
    setModal({ mode: 'edit', id: p.project_id })
  }
  const closeModal = () => setModal(null)

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    const payload = { ...form, due_day: Number(form.due_day), delay_penalty: Number(form.delay_penalty) }
    if (modal.mode === 'create') createMut.mutate(payload)
    else updateMut.mutate({ id: modal.id, data: payload })
  }

  const handleDelete = (id) => {
    if (confirm(`Delete project ${id}?`)) deleteMut.mutate(id)
  }

  const projects = data?.data ?? []
  const isSaving = createMut.isPending || updateMut.isPending

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">Manage production projects and their priorities</p>
        </div>
        <button className="btn-primary" onClick={openCreate}>
          <Plus className="w-4 h-4" /> New Project
        </button>
      </div>

      {isLoading && <PageLoader />}
      {isError && <ErrorMsg message={fetchErr.message} />}

      {!isLoading && !isError && (
        <div className="card p-0 overflow-hidden">
          {projects.length === 0 ? (
            <EmptyState message="No projects found. Create one to get started." />
          ) : (
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['ID', 'Name', 'Priority', 'Due Day', 'Penalty / Day', 'Actions'].map((h) => (
                    <th key={h} className="table-th">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {projects.map((p) => (
                  <tr key={p.project_id} className="hover:bg-slate-50 transition-colors">
                    <td className="table-td font-mono font-semibold text-slate-800">{p.project_id}</td>
                    <td className="table-td">{p.name}</td>
                    <td className="table-td">
                      <span className={priorityBadge[p.priority]}>{p.priority}</span>
                    </td>
                    <td className="table-td">Day {p.due_day}</td>
                    <td className="table-td">
                      <span className="flex items-center gap-1 text-red-600 font-medium">
                        <IndianRupee className="w-3 h-3" />
                        {Number(p.delay_penalty).toLocaleString('en-IN')}
                      </span>
                    </td>
                    <td className="table-td">
                      <div className="flex items-center gap-2">
                        <button className="p-1.5 rounded hover:bg-blue-50 text-blue-500" onClick={() => openEdit(p)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button className="p-1.5 rounded hover:bg-red-50 text-red-500" onClick={() => handleDelete(p.project_id)}>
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
          title={modal.mode === 'create' ? 'New Project' : `Edit Project — ${modal.id}`}
          onClose={closeModal}
        >
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorMsg message={error} />}
            {modal.mode === 'create' && (
              <div>
                <label className="form-label">Project ID *</label>
                <input className="form-input font-mono" placeholder="P4" required
                  value={form.project_id} onChange={(e) => setForm({ ...form, project_id: e.target.value })} />
              </div>
            )}
            <div>
              <label className="form-label">Name *</label>
              <input className="form-input" placeholder="Project name" required
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="form-label">Priority *</label>
                <select className="form-select" value={form.priority}
                  onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="form-label">Due Day *</label>
                <input className="form-input" type="number" min="1" placeholder="10" required
                  value={form.due_day} onChange={(e) => setForm({ ...form, due_day: e.target.value })} />
              </div>
              <div>
                <label className="form-label">Penalty / Day (₹) *</label>
                <input className="form-input" type="number" min="0" placeholder="5000" required
                  value={form.delay_penalty} onChange={(e) => setForm({ ...form, delay_penalty: e.target.value })} />
              </div>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={closeModal}>Cancel</button>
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
