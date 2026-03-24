import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Play, IndianRupee, Info, X } from 'lucide-react'
import GanttChart from '../components/GanttChart'
import Modal from '../components/Modal'
import { PageLoader, ErrorMsg } from '../components/UI'
import { scheduleApi } from '../api/client'

const priorityBadge = { HIGH: 'badge-high', MEDIUM: 'badge-medium', LOW: 'badge-low' }

export default function Schedule() {
  const qc = useQueryClient()
  const [selectedVersion, setSelectedVersion] = useState(null)
  const [explanation, setExplanation] = useState(null)   // { row, reasons[] } | null
  const [currentDay, setCurrentDay] = useState(1)

  const { data: current, isLoading: lc, error: ce } =
    useQuery({ queryKey: ['schedule'], queryFn: scheduleApi.getCurrent, retry: false })

  const { data: versions, isLoading: lv } =
    useQuery({ queryKey: ['versions'], queryFn: scheduleApi.listVersions })

  const { data: impact, isLoading: li } =
    useQuery({ queryKey: ['impact'], queryFn: scheduleApi.getImpact })

  const { data: versionDetail, isLoading: lvd } = useQuery({
    queryKey: ['versionDetail', selectedVersion],
    queryFn: () => scheduleApi.getVersion(selectedVersion),
    enabled: !!selectedVersion,
  })

  const runMut = useMutation({
    mutationFn: () => scheduleApi.run(currentDay),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedule'] })
      qc.invalidateQueries({ queryKey: ['versions'] })
      qc.invalidateQueries({ queryKey: ['impact'] })
    },
  })

  // Build a lookup of operation explanations from the latest run result
  const explanationMap = {}
  const runExplanations = runMut.data?.data?.explanation ?? []
  for (const e of runExplanations) {
    explanationMap[`${e.project_id}:${e.operation_id}`] = e
  }

  const scheduleData = selectedVersion
    ? versionDetail?.data?.schedule
    : current?.data?.schedule

  const currentVersion = current?.data

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Schedule</h1>
          <p className="page-subtitle">AI-optimised production schedule with Gantt view</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-slate-600 whitespace-nowrap">Current Day</label>
            <input
              type="number"
              min="1"
              value={currentDay}
              onChange={(e) => setCurrentDay(Number(e.target.value) || 1)}
              className="form-input w-20"
            />
          </div>
          <button className="btn-primary" onClick={() => runMut.mutate()} disabled={runMut.isPending}>
            <Play className="w-4 h-4" />
            {runMut.isPending ? 'Optimising...' : 'Run Optimisation'}
          </button>
        </div>
      </div>

      {runMut.isError && <ErrorMsg message={runMut.error?.message} />}
      {runMut.isSuccess && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">
          ✅ New schedule version {runMut.data?.data?.version_number} created. Total delay cost: ₹{Number(runMut.data?.data?.total_delay_cost).toLocaleString('en-IN')}
        </div>
      )}

      {/* Summary bar */}
      {!ce && currentVersion && (
        <div className="card flex flex-wrap items-center gap-6 py-4">
          <div>
            <p className="text-xs text-slate-400">Version</p>
            <p className="font-bold text-slate-800">v{currentVersion.version_number}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Triggered by</p>
            <p className="font-medium text-slate-700">{currentVersion.triggered_by}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Delay Cost</p>
            <p className="font-bold text-red-600 flex items-center gap-1">
              <IndianRupee className="w-3.5 h-3.5" />
              {Number(currentVersion.total_delay_cost).toLocaleString('en-IN')}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Operations</p>
            <p className="font-bold text-slate-800">{currentVersion.schedule?.length ?? 0}</p>
          </div>
        </div>
      )}

      {/* Version selector */}
      {!lv && versions?.data?.length > 0 && (
        <div className="flex items-center gap-3">
          <label className="text-sm font-medium text-slate-600">View version:</label>
          <select
            className="form-select w-64"
            value={selectedVersion ?? ''}
            onChange={(e) => setSelectedVersion(e.target.value || null)}
          >
            <option value="">Latest (current)</option>
            {versions.data.map((v) => (
              <option key={v.id} value={v.id}>
                v{v.version_number} — {v.triggered_by}{v.disruption_type ? ` (${v.disruption_type})` : ''}
              </option>
            ))}
          </select>
          {selectedVersion && (
            <button className="text-xs text-blue-600 hover:underline" onClick={() => setSelectedVersion(null)}>
              Clear →
            </button>
          )}
        </div>
      )}

      {/* Gantt Chart */}
      <div className="card">
        <h2 className="font-semibold text-slate-800 mb-4">Gantt Chart — Machine Timeline</h2>
        {(lc || lvd) ? (
          <PageLoader />
        ) : ce && !selectedVersion ? (
          <p className="text-center text-sm text-slate-400 py-12">
            No schedule yet. Click <strong>Run Optimisation</strong> to generate one.
          </p>
        ) : (
          <GanttChart schedule={scheduleData} />
        )}
      </div>

      {/* Schedule table */}
      {scheduleData?.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h2 className="font-semibold text-slate-800">Operation Details</h2>
          </div>
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Project', 'Operation', 'Machine', 'Start', 'End', 'Priority', 'Delay', 'Status', ''].map((h) => (
                  <th key={h} className="table-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {scheduleData.map((row, i) => {
                const delay = Math.max(0, row.end_day - row.due_day)
                return (
                  <tr key={i} className="hover:bg-slate-50 transition-colors">
                    <td className="table-td font-mono font-semibold">{row.project_id}</td>
                    <td className="table-td font-mono">{row.operation_id}</td>
                    <td className="table-td">{row.machine_id}</td>
                    <td className="table-td">Day {row.start_day}</td>
                    <td className="table-td">Day {row.end_day}</td>
                    <td className="table-td">
                      <span className={priorityBadge[row.priority]}>{row.priority}</span>
                    </td>
                    <td className="table-td">
                      {delay > 0
                        ? <span className="text-red-600 font-medium">+{delay} day{delay > 1 ? 's' : ''}</span>
                        : <span className="text-emerald-600">On time</span>}
                    </td>
                    <td className="table-td">
                      {row.is_fixed
                        ? <span className="badge bg-slate-100 text-slate-500">🔒 Fixed</span>
                        : <span className="badge bg-blue-50 text-blue-600">Scheduled</span>}
                    </td>
                    <td className="table-td">
                      <button
                        className="p-1 text-slate-400 hover:text-blue-500"
                        title="View AI explanation"
                        onClick={() => {
                          const key = `${row.project_id}:${row.operation_id}`
                          const exp = explanationMap[key]
                          if (exp) {
                            setExplanation(exp)
                          } else {
                            // Fall back: build explanation from available row data
                            setExplanation({
                              project_id: row.project_id,
                              operation_id: row.operation_id,
                              machine_id: row.machine_id,
                              start_day: row.start_day,
                              end_day: row.end_day,
                              reasons: [
                                `Project ${row.project_id} — Priority: ${row.priority}`,
                                `Penalty: ₹${Number(row.delay_penalty).toLocaleString('en-IN')}/day`,
                                `Assigned to machine ${row.machine_id} (Day ${row.start_day}–${row.end_day})`,
                                Math.max(0, row.end_day - row.due_day) > 0
                                  ? `Delayed by ${row.end_day - row.due_day} day(s) past due Day ${row.due_day}`
                                  : `Completes on Day ${row.end_day} — within due Day ${row.due_day}`,
                              ],
                            })
                          }
                        }}
                      >
                        <Info className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Explanation modal */}
      {explanation && (
        <Modal title={`AI Explanation — ${explanation.project_id} / ${explanation.operation_id}`} onClose={() => setExplanation(null)}>
          <div className="space-y-3">
            <div className="flex items-center gap-3 text-sm">
              <span className="font-mono font-semibold text-slate-800">{explanation.machine_id}</span>
              <span className="text-slate-400">Day {explanation.start_day}–{explanation.end_day}</span>
            </div>
            <ul className="space-y-2">
              {explanation.reasons?.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <span className="text-blue-400 mt-0.5 flex-shrink-0">•</span>
                  {r}
                </li>
              ))}
            </ul>
          </div>
        </Modal>
      )}

      {/* Impact reports */}
      {!li && impact?.data?.length > 0 && (
        <div className="card p-0 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h2 className="font-semibold text-slate-800">Impact Analysis Reports</h2>
            <p className="text-xs text-slate-400 mt-0.5">Across all disruption events</p>
          </div>
          <table className="w-full">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['Project', 'Disruption', 'Orig. End', 'New End', 'Delay Days', 'Cost Impact', 'Reasoning'].map((h) => (
                  <th key={h} className="table-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {impact.data.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="table-td font-mono font-semibold">{r.project_id}</td>
                  <td className="table-td text-xs text-slate-500">{r.disruption_type}</td>
                  <td className="table-td">Day {r.original_end_day ?? '—'}</td>
                  <td className="table-td">Day {r.rescheduled_end_day ?? '—'}</td>
                  <td className="table-td">
                    {r.delay_days > 0
                      ? <span className="text-red-600 font-medium">{r.delay_days} day(s)</span>
                      : <span className="text-emerald-600">0</span>}
                  </td>
                  <td className="table-td">
                    <span className={r.cost_impact > 0 ? 'text-red-600 font-medium' : 'text-emerald-600 font-medium'}>
                      {r.cost_impact > 0 ? '+' : ''}₹{Number(r.cost_impact).toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="table-td text-xs text-slate-500 max-w-xs truncate" title={r.reasoning}>
                    {r.reasoning}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
