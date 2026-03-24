import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { FlaskConical, Plus, Trash2, Play, IndianRupee } from 'lucide-react'
import GanttChart from '../components/GanttChart'
import { ErrorMsg } from '../components/UI'
import { scheduleApi, projectsApi } from '../api/client'

const OVERRIDE_TYPES = ['PRIORITY_CHANGE', 'MACHINE_BREAKDOWN', 'MAINTENANCE_ADDED']
const PRIORITIES = ['HIGH', 'MEDIUM', 'LOW']

const emptyOverride = { type: 'PRIORITY_CHANGE', project_id: '', machine_id: '', new_priority: 'HIGH', start_day: '', end_day: '' }

export default function Simulate() {
  const [currentDay, setCurrentDay] = useState(1)
  const [overrides, setOverrides]   = useState([{ ...emptyOverride }])
  const [result, setResult]         = useState(null)
  const [error, setError]           = useState('')

  // Fetch projects to resolve due_day for simulation result rows
  const { data: projectsData } = useQuery({ queryKey: ['projects'], queryFn: projectsApi.getAll })
  const projectDueDayMap = Object.fromEntries(
    (projectsData?.data ?? []).map((p) => [p.project_id, p.due_day])
  )

  const simMut = useMutation({
    mutationFn: scheduleApi.simulate,
    onSuccess: (data) => { setResult(data.data); setError('') },
    onError: (e) => { setError(e.message); setResult(null) },
  })

  const addOverride   = () => setOverrides([...overrides, { ...emptyOverride }])
  const removeOverride = (i) => setOverrides(overrides.filter((_, idx) => idx !== i))
  const updateOverride = (i, key, val) => {
    const updated = overrides.map((o, idx) => idx === i ? { ...o, [key]: val } : o)
    setOverrides(updated)
  }

  const handleRun = () => {
    setError('')
    // Build clean scenario_overrides for the API
    const scenario_overrides = overrides.map((o) => {
      if (o.type === 'PRIORITY_CHANGE')    return { type: o.type, project_id: o.project_id, new_priority: o.new_priority }
      if (o.type === 'MACHINE_BREAKDOWN')  return { type: o.type, machine_id: o.machine_id }
      if (o.type === 'MAINTENANCE_ADDED')  return { type: o.type, machine_id: o.machine_id, start_day: Number(o.start_day), end_day: Number(o.end_day) }
      return o
    }).filter((o) => (o.project_id || o.machine_id) && o.type)

    simMut.mutate({ current_day: Number(currentDay), scenario_overrides })
  }

  const priorityBadge = { HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low' }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title flex items-center gap-2">
          <FlaskConical className="w-6 h-6 text-violet-500" /> What-If Simulation
        </h1>
        <p className="page-subtitle">
          Test scenarios without affecting the live schedule. Results are never persisted.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scenario builder */}
        <div className="card space-y-5">
          <h2 className="font-semibold text-slate-800">Scenario Builder</h2>

          <div>
            <label className="form-label">Simulation Start Day</label>
            <input
              className="form-input w-32"
              type="number"
              min="1"
              value={currentDay}
              onChange={(e) => setCurrentDay(e.target.value)}
            />
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="form-label mb-0">Scenario Overrides</label>
              <button className="btn-secondary text-xs py-1.5 px-2.5" onClick={addOverride}>
                <Plus className="w-3 h-3" /> Add Override
              </button>
            </div>

            {overrides.map((o, i) => (
              <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500">Override #{i + 1}</span>
                  {overrides.length > 1 && (
                    <button className="text-red-400 hover:text-red-600" onClick={() => removeOverride(i)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div>
                  <label className="form-label">Type</label>
                  <select className="form-select" value={o.type}
                    onChange={(e) => updateOverride(i, 'type', e.target.value)}>
                    {OVERRIDE_TYPES.map((t) => (
                      <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                    ))}
                  </select>
                </div>

                {o.type === 'PRIORITY_CHANGE' && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="form-label">Project ID</label>
                      <input className="form-input font-mono" placeholder="P1" value={o.project_id}
                        onChange={(e) => updateOverride(i, 'project_id', e.target.value)} />
                    </div>
                    <div>
                      <label className="form-label">New Priority</label>
                      <select className="form-select" value={o.new_priority}
                        onChange={(e) => updateOverride(i, 'new_priority', e.target.value)}>
                        {PRIORITIES.map((p) => <option key={p}>{p}</option>)}
                      </select>
                    </div>
                  </div>
                )}

                {o.type === 'MACHINE_BREAKDOWN' && (
                  <div>
                    <label className="form-label">Machine ID</label>
                    <input className="form-input font-mono" placeholder="M1" value={o.machine_id}
                      onChange={(e) => updateOverride(i, 'machine_id', e.target.value)} />
                  </div>
                )}

                {o.type === 'MAINTENANCE_ADDED' && (
                  <div className="space-y-3">
                    <div>
                      <label className="form-label">Machine ID</label>
                      <input className="form-input font-mono" placeholder="M2" value={o.machine_id}
                        onChange={(e) => updateOverride(i, 'machine_id', e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="form-label">Start Day</label>
                        <input className="form-input" type="number" min="1" value={o.start_day}
                          onChange={(e) => updateOverride(i, 'start_day', e.target.value)} />
                      </div>
                      <div>
                        <label className="form-label">End Day</label>
                        <input className="form-input" type="number" min="1" value={o.end_day}
                          onChange={(e) => updateOverride(i, 'end_day', e.target.value)} />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {error && <ErrorMsg message={error} />}

          <button
            className="btn-primary w-full justify-center py-2.5"
            onClick={handleRun}
            disabled={simMut.isPending}
          >
            <Play className="w-4 h-4" />
            {simMut.isPending ? 'Running simulation...' : 'Run Simulation'}
          </button>

          <p className="text-xs text-center text-slate-400">Results are not saved to the database</p>
        </div>

        {/* Results summary */}
        <div className="space-y-4">
          {!result && !simMut.isPending && (
            <div className="card flex flex-col items-center justify-center h-64 text-slate-400 text-center">
              <FlaskConical className="w-10 h-10 mb-3 text-slate-300" />
              <p className="text-sm">Configure your scenario overrides and click <strong>Run Simulation</strong></p>
            </div>
          )}

          {simMut.isPending && (
            <div className="card flex items-center justify-center h-32">
              <div className="animate-spin rounded-full border-2 border-slate-200 border-t-violet-500 w-8 h-8" />
            </div>
          )}

          {result && (
            <>
              <div className="card bg-violet-50 border-violet-200 space-y-3">
                <h3 className="font-semibold text-violet-900">Simulation Result</h3>
                <div className="flex items-center gap-6">
                  <div>
                    <p className="text-xs text-violet-600">Total Delay Cost</p>
                    <p className="text-2xl font-bold text-violet-900 flex items-center gap-1">
                      <IndianRupee className="w-5 h-5" />
                      {Number(result.total_delay_cost).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-violet-600">Operations scheduled</p>
                    <p className="text-2xl font-bold text-violet-900">{result.schedule?.length}</p>
                  </div>
                </div>
                {result.total_delay_cost === 0
                  ? <p className="text-sm text-emerald-700 font-medium">✅ Zero delay — all projects on time!</p>
                  : <p className="text-sm text-red-700">⚠ Some projects may be delayed in this scenario.</p>}
              </div>

              {/* Operation table */}
              <div className="card p-0 overflow-hidden">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      {['Project', 'Op', 'Machine', 'Days', 'End vs Due'].map((h) => (
                        <th key={h} className="table-th">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {result.schedule?.map((row, i) => {
                      const dueDay = row.due_day ?? projectDueDayMap[row.project_id] ?? null
                      const delay = dueDay != null ? Math.max(0, row.end_day - dueDay) : null
                      return (
                        <tr key={i} className="hover:bg-slate-50">
                          <td className="table-td font-mono font-semibold">{row.project_id}</td>
                          <td className="table-td font-mono">{row.operation_id}</td>
                          <td className="table-td">{row.machine_id}</td>
                          <td className="table-td text-slate-500">Day {row.start_day}–{row.end_day}</td>
                          <td className="table-td">
                            {delay === null ? '—' : delay > 0
                              ? <span className="text-red-600 font-medium">+{delay}d late</span>
                              : <span className="text-emerald-600">On time</span>}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Gantt for simulation result */}
      {result?.schedule?.length > 0 && (
        <div className="card">
          <h2 className="font-semibold text-slate-800 mb-4">Simulated Gantt Chart</h2>
          <GanttChart schedule={result.schedule} />
        </div>
      )}

      {/* AI Explanation */}
      {result?.explanation?.length > 0 && (
        <div className="card space-y-3">
          <h2 className="font-semibold text-slate-800">AI Explanation</h2>
          <div className="space-y-3">
            {result.explanation.map((e, i) => (
              <div key={i} className="border border-slate-200 rounded-xl p-4">
                <p className="font-medium text-slate-800 mb-2">
                  {e.project_id} / {e.operation_id} → {e.machine_id}
                  <span className="ml-2 text-xs text-slate-400">Day {e.start_day}–{e.end_day}</span>
                </p>
                <ul className="space-y-1">
                  {e.reasons.map((r, j) => (
                    <li key={j} className="text-xs text-slate-600 flex items-start gap-2">
                      <span className="text-blue-400 mt-0.5">•</span> {r}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
