import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, AlertTriangle, IndianRupee, ChevronDown, ChevronRight } from 'lucide-react'
import Modal from '../components/Modal'
import { PageLoader, ErrorMsg, EmptyState } from '../components/UI'
import { disruptionsApi, projectsApi, machinesApi } from '../api/client'

const DISRUPTION_TYPES = [
  { value: 'PRIORITY_CHANGE',    label: 'Priority Change',    entity: 'PROJECT' },
  { value: 'MACHINE_BREAKDOWN',  label: 'Machine Breakdown',  entity: 'MACHINE' },
  { value: 'MAINTENANCE_ADDED',  label: 'Add Maintenance',    entity: 'MACHINE' },
  { value: 'MATERIAL_SHORTAGE',  label: 'Material Shortage',  entity: 'PROJECT' },
]

const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW']

const typeColors = {
  PRIORITY_CHANGE:   'bg-purple-100 text-purple-700',
  MACHINE_BREAKDOWN: 'bg-red-100 text-red-700',
  MAINTENANCE_ADDED: 'bg-amber-100 text-amber-700',
  MATERIAL_SHORTAGE: 'bg-orange-100 text-orange-700',
}

export default function Disruptions() {
  const qc = useQueryClient()
  const [modal,    setModal]    = useState(false)
  const [expanded, setExpanded] = useState(null)
  const [error,    setError]    = useState('')
  const [result,   setResult]   = useState(null)

  const [form, setForm] = useState({
    disruption_type:      'PRIORITY_CHANGE',
    affected_entity_type: 'PROJECT',
    affected_entity_id:   '',
    description:          '',
    effective_day:        1,
    metadata:             { new_priority: 'HIGH' },
  })

  const { data: disruptions, isLoading, isError, error: fetchErr } =
    useQuery({ queryKey: ['disruptions'], queryFn: disruptionsApi.getAll })

  const { data: projects } = useQuery({ queryKey: ['projects'], queryFn: projectsApi.getAll })
  const { data: machines } = useQuery({ queryKey: ['machines'], queryFn: machinesApi.getAll })

  const createMut = useMutation({
    mutationFn: disruptionsApi.create,
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['disruptions'] })
      qc.invalidateQueries({ queryKey: ['schedule'] })
      qc.invalidateQueries({ queryKey: ['versions'] })
      qc.invalidateQueries({ queryKey: ['impact'] })
      setResult(data.data)
      setModal(false)
    },
    onError: (e) => setError(e.message),
  })

  const selectedType = DISRUPTION_TYPES.find((t) => t.value === form.disruption_type)
  const entityType   = selectedType?.entity ?? 'PROJECT'
  const entityList   = entityType === 'PROJECT' ? (projects?.data ?? []) : (machines?.data ?? [])
  const entityKey    = entityType === 'PROJECT' ? 'project_id' : 'machine_id'

  const handleTypeChange = (type) => {
    const t = DISRUPTION_TYPES.find((d) => d.value === type)
    setForm({
      ...form,
      disruption_type:      type,
      affected_entity_type: t?.entity ?? 'PROJECT',
      affected_entity_id:   '',
      metadata:             type === 'PRIORITY_CHANGE' ? { new_priority: 'HIGH' }
                           : type === 'MAINTENANCE_ADDED' ? { start_day: '', end_day: '' }
                           : {},
    })
  }

  const handleSubmit = (e) => {
    e.preventDefault(); setError('')
    const payload = {
      ...form,
      effective_day: Number(form.effective_day),
      metadata: {
        ...form.metadata,
        ...(form.metadata.start_day ? { start_day: Number(form.metadata.start_day) } : {}),
        ...(form.metadata.end_day   ? { end_day:   Number(form.metadata.end_day)   } : {}),
      },
    }
    createMut.mutate(payload)
  }

  const list = disruptions?.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Disruptions</h1>
          <p className="page-subtitle">Record disruption events — automatically triggers AI rescheduling</p>
        </div>
        <button className="btn-primary" onClick={() => { setModal(true); setError(''); setResult(null) }}>
          <Plus className="w-4 h-4" /> Record Disruption
        </button>
      </div>

      {/* Last result banner */}
      {result && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-2">
          <p className="font-semibold text-emerald-800 flex items-center gap-2">
            ✅ Disruption recorded — Schedule v{result.new_version_number} generated
          </p>
          {result.impact_report && (
            <div className="text-sm text-emerald-700 space-y-1">
              <p>{result.impact_report.summary}</p>
              <p>Projects impacted: <strong>{result.impact_report.projects_impacted}</strong></p>
              <p>Net cost change:
                <strong className={result.impact_report.total_cost_delta > 0 ? ' text-red-600' : ' text-emerald-700'}>
                  {' '}₹{Number(result.impact_report.total_cost_delta).toLocaleString('en-IN')}
                </strong>
              </p>
            </div>
          )}
        </div>
      )}

      {isLoading && <PageLoader />}
      {isError && <ErrorMsg message={fetchErr.message} />}

      {!isLoading && !isError && list.length === 0 && (
        <div className="card"><EmptyState message="No disruptions recorded yet." /></div>
      )}

      {/* Disruption list */}
      <div className="space-y-3">
        {list.map((d) => (
          <div key={d.id} className="card p-0 overflow-hidden">
            <button
              className="w-full flex items-center justify-between px-5 py-4 hover:bg-slate-50 text-left"
              onClick={() => setExpanded(expanded === d.id ? null : d.id)}
            >
              <div className="flex items-center gap-3">
                <AlertTriangle className="w-4 h-4 text-amber-500 flex-shrink-0" />
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`badge ${typeColors[d.disruption_type]}`}>{d.disruption_type.replace(/_/g, ' ')}</span>
                    <span className="text-sm font-medium text-slate-800">{d.affected_entity_id}</span>
                    <span className="text-xs text-slate-400">({d.affected_entity_type})</span>
                    <span className="text-xs text-slate-400">· Effective Day {d.effective_day}</span>
                  </div>
                  {d.description && <p className="text-xs text-slate-500 mt-0.5">{d.description}</p>}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                {new Date(d.created_at).toLocaleString()}
                {expanded === d.id ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
              </div>
            </button>

            {expanded === d.id && (
              <ImpactDetail disruptionId={d.id} />
            )}
          </div>
        ))}
      </div>

      {/* Create disruption modal */}
      {modal && (
        <Modal title="Record Disruption" onClose={() => setModal(false)} size="lg">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && <ErrorMsg message={error} />}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="form-label">Disruption Type *</label>
                <select className="form-select" value={form.disruption_type}
                  onChange={(e) => handleTypeChange(e.target.value)}>
                  {DISRUPTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="form-label">Effective Day *</label>
                <input className="form-input" type="number" min="1" required
                  value={form.effective_day}
                  onChange={(e) => setForm({ ...form, effective_day: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="form-label">{entityType === 'PROJECT' ? 'Affected Project' : 'Affected Machine'} *</label>
              <select className="form-select" required value={form.affected_entity_id}
                onChange={(e) => setForm({ ...form, affected_entity_id: e.target.value })}>
                <option value="">Select {entityType.toLowerCase()}...</option>
                {entityList.map((e) => (
                  <option key={e[entityKey]} value={e[entityKey]}>
                    {e[entityKey]}{e.name ? ` — ${e.name}` : e.machine_type ? ` (${e.machine_type})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Conditional metadata fields */}
            {form.disruption_type === 'PRIORITY_CHANGE' && (
              <div>
                <label className="form-label">New Priority *</label>
                <select className="form-select" value={form.metadata.new_priority}
                  onChange={(e) => setForm({ ...form, metadata: { new_priority: e.target.value } })}>
                  {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
            )}

            {form.disruption_type === 'MAINTENANCE_ADDED' && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="form-label">Start Day *</label>
                  <input className="form-input" type="number" min="1" required
                    value={form.metadata.start_day || ''}
                    onChange={(e) => setForm({ ...form, metadata: { ...form.metadata, start_day: e.target.value } })} />
                </div>
                <div>
                  <label className="form-label">End Day *</label>
                  <input className="form-input" type="number" min="1" required
                    value={form.metadata.end_day || ''}
                    onChange={(e) => setForm({ ...form, metadata: { ...form.metadata, end_day: e.target.value } })} />
                </div>
              </div>
            )}

            <div>
              <label className="form-label">Description</label>
              <textarea className="form-input" rows={2} placeholder="Optional description..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </div>

            <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-xs text-blue-700">
              ℹ Recording this disruption will automatically trigger the AI rescheduling engine and generate an impact report.
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" className="btn-secondary" onClick={() => setModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={createMut.isPending}>
                {createMut.isPending ? 'Processing...' : 'Record & Reschedule'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}

function ImpactDetail({ disruptionId }) {
  const { data, isLoading } = useQuery({
    queryKey: ['disruption', disruptionId],
    queryFn:  () => disruptionsApi.getById(disruptionId),
  })

  if (isLoading) return <div className="px-5 pb-4 text-xs text-slate-400">Loading impact...</div>

  const reports = data?.data?.impact_reports ?? []

  if (!reports.length) return (
    <div className="px-5 pb-4 text-xs text-slate-400">No impact report available.</div>
  )

  return (
    <div className="px-5 pb-4 border-t border-slate-100">
      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mt-3 mb-2">Impact Report</p>
      <div className="space-y-2">
        {reports.map((r) => (
          <div key={r.id} className="flex items-start gap-4 text-sm bg-slate-50 rounded-lg p-3">
            <span className="font-mono font-bold text-slate-800 w-8 flex-shrink-0">{r.project_id}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-slate-500">
                End day: <strong>{r.original_end_day}</strong> → <strong>{r.rescheduled_end_day}</strong>
                {r.delay_days > 0 && <span className="ml-2 text-red-600">(+{r.delay_days} delay)</span>}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">{r.reasoning}</p>
            </div>
            <span className={`text-xs font-semibold flex-shrink-0 flex items-center gap-0.5 ${Number(r.cost_impact) > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
              <IndianRupee className="w-3 h-3" />{Number(r.cost_impact).toLocaleString('en-IN')}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}
