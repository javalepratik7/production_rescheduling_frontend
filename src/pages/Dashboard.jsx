import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  FolderKanban, Cpu, CalendarDays, AlertTriangle,
  Play, TrendingUp, Clock, IndianRupee,
} from 'lucide-react'
import StatCard from '../components/StatCard'
import { PageLoader, ErrorMsg } from '../components/UI'
import { projectsApi, machinesApi, scheduleApi, disruptionsApi } from '../api/client'

const priorityBadge = {
  HIGH:   'badge-high',
  MEDIUM: 'badge-medium',
  LOW:    'badge-low',
}

export default function Dashboard() {
  const qc = useQueryClient()
  const navigate = useNavigate()
  const [currentDay, setCurrentDay] = useState(1)

  const { data: projects,    isLoading: lp } = useQuery({ queryKey: ['projects'],    queryFn: projectsApi.getAll })
  const { data: machines,    isLoading: lm } = useQuery({ queryKey: ['machines'],    queryFn: machinesApi.getAll })
  const { data: disruptions, isLoading: ld } = useQuery({ queryKey: ['disruptions'], queryFn: disruptionsApi.getAll })
  const { data: schedule,    isLoading: ls, error: se } = useQuery({
    queryKey: ['schedule'],
    queryFn: scheduleApi.getCurrent,
    retry: false,
  })

  const runMutation = useMutation({
    mutationFn: () => scheduleApi.run(currentDay),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['schedule'] })
      qc.invalidateQueries({ queryKey: ['versions'] })
      qc.invalidateQueries({ queryKey: ['impact'] })
    },
  })

  const isLoading = lp || lm || ld || ls

  const totalDelayCost = schedule?.data?.total_delay_cost ?? 0
  const activeDisruptions = disruptions?.data?.length ?? 0
  const breakdown = machines?.data?.filter((m) => m.status === 'BREAKDOWN').length ?? 0

  const scheduleRows = schedule?.data?.schedule?.slice(0, 6) ?? []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">AI-Powered Production Rescheduling Overview</p>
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
          <button
            className="btn-primary"
            onClick={() => runMutation.mutate()}
            disabled={runMutation.isPending}
          >
            <Play className="w-4 h-4" />
            {runMutation.isPending ? 'Optimising...' : 'Run Optimisation'}
          </button>
        </div>
      </div>

      {runMutation.isError && <ErrorMsg message={runMutation.error?.message} />}
      {runMutation.isSuccess && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-sm text-emerald-700">
          ✅ Schedule optimised successfully! Version {runMutation.data?.data?.version_number} created.
        </div>
      )}

      {isLoading ? (
        <PageLoader />
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Projects"   value={projects?.data?.length}     icon={FolderKanban} color="blue" />
            <StatCard label="Total Machines"   value={machines?.data?.length}     icon={Cpu}          color="green" />
            <StatCard
              label="Total Delay Cost"
              value={`₹${Number(totalDelayCost).toLocaleString('en-IN')}`}
              icon={IndianRupee}
              color={totalDelayCost > 0 ? 'red' : 'green'}
              sub={totalDelayCost > 0 ? 'Action required' : 'No delays'}
            />
            <StatCard
              label="Disruptions"
              value={activeDisruptions}
              icon={AlertTriangle}
              color={activeDisruptions > 0 ? 'amber' : 'slate'}
              sub={breakdown > 0 ? `${breakdown} machine(s) down` : 'All machines OK'}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Projects summary */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                  <FolderKanban className="w-4 h-4 text-blue-500" /> Projects
                </h2>
                <button className="text-xs text-blue-600 hover:underline" onClick={() => navigate('/projects')}>
                  View all →
                </button>
              </div>
              <div className="space-y-2">
                {projects?.data?.map((p) => (
                  <div key={p.project_id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                    <div className="flex items-center gap-2">
                      <span className={priorityBadge[p.priority]}>{p.priority}</span>
                      <span className="font-medium text-sm">{p.project_id}</span>
                      <span className="text-xs text-slate-400">{p.name}</span>
                    </div>
                    <div className="text-right text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Due Day {p.due_day}
                      </div>
                      <div className="flex items-center gap-1 text-red-500 justify-end">
                        <IndianRupee className="w-3 h-3" />
                        {Number(p.delay_penalty).toLocaleString('en-IN')}/day
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Current schedule snapshot */}
            <div className="card">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-slate-800 flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-blue-500" /> Current Schedule
                  {schedule?.data?.version_number && (
                    <span className="badge bg-blue-100 text-blue-700">v{schedule.data.version_number}</span>
                  )}
                </h2>
                <button className="text-xs text-blue-600 hover:underline" onClick={() => navigate('/schedule')}>
                  Full view →
                </button>
              </div>
              {se ? (
                <p className="text-sm text-slate-400 text-center py-8">
                  No schedule yet. Click <strong>Run Optimisation</strong> to generate one.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-100">
                        <th className="table-th pl-0">Project</th>
                        <th className="table-th">Machine</th>
                        <th className="table-th">Days</th>
                        <th className="table-th">Priority</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scheduleRows.map((row, i) => (
                        <tr key={i} className="border-b border-slate-50 last:border-0">
                          <td className="table-td pl-0 font-medium">{row.project_id}</td>
                          <td className="table-td">{row.machine_id}</td>
                          <td className="table-td text-slate-500">Day {row.start_day}–{row.end_day}</td>
                          <td className="table-td">
                            <span className={priorityBadge[row.priority]}>{row.priority}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Machine status */}
          <div className="card">
            <h2 className="font-semibold text-slate-800 flex items-center gap-2 mb-4">
              <Cpu className="w-4 h-4 text-blue-500" /> Machine Status
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {machines?.data?.map((m) => (
                <div key={m.machine_id} className="rounded-lg border border-slate-200 p-3 text-center">
                  <p className="font-bold text-slate-800">{m.machine_id}</p>
                  <p className="text-xs text-slate-400">{m.machine_type}</p>
                  <span className={`mt-1.5 badge ${
                    m.status === 'ACTIVE' ? 'badge-active' :
                    m.status === 'BREAKDOWN' ? 'badge-breakdown' : 'badge-maintenance'
                  }`}>{m.status}</span>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
