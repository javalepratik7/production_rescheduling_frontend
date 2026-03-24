// Project color palette for the Gantt chart
const COLORS = [
  { bg: '#3b82f6', text: '#fff' }, // blue
  { bg: '#10b981', text: '#fff' }, // emerald
  { bg: '#f59e0b', text: '#fff' }, // amber
  { bg: '#8b5cf6', text: '#fff' }, // violet
  { bg: '#ef4444', text: '#fff' }, // red
  { bg: '#06b6d4', text: '#fff' }, // cyan
]

export default function GanttChart({ schedule }) {
  if (!schedule?.length) return (
    <p className="text-center text-sm text-slate-400 py-12">No schedule data to display.</p>
  )

  // Build unique sorted lists
  const machines   = [...new Set(schedule.map((r) => r.machine_id))].sort()
  const projects   = [...new Set(schedule.map((r) => r.project_id))].sort()
  const maxDay     = Math.max(...schedule.map((r) => r.end_day), 1)
  const totalDays  = maxDay + 2

  const projectColor = Object.fromEntries(
    projects.map((pid, i) => [pid, COLORS[i % COLORS.length]])
  )

  //Day ruler ticks
  const ticks = Array.from({ length: totalDays }, (_, i) => i + 1)

  const COL_WIDTH = 40 // px per day
  const ROW_H     = 52

  return (
    <div className="overflow-x-auto">
      <div style={{ minWidth: totalDays * COL_WIDTH + 120 }}>
        {/* Day ruler */}
        <div className="flex" style={{ marginLeft: 120 }}>
          {ticks.map((d) => (
            <div
              key={d}
              style={{ width: COL_WIDTH, flexShrink: 0 }}
              className="text-center text-xs text-slate-400 py-1 border-l border-slate-200 first:border-l-0"
            >
              {d}
            </div>
          ))}
        </div>

        {/* Machine rows */}
        {machines.map((machineId) => {
          const ops = schedule.filter((r) => r.machine_id === machineId)
          return (
            <div key={machineId} className="flex items-center" style={{ height: ROW_H }}>
              {/* Machine label */}
              <div
                style={{ width: 120, flexShrink: 0 }}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border-r border-b border-slate-200 h-full flex items-center px-3"
              >
                {machineId}
              </div>

              {/* Timeline grid */}
              <div
                className="relative border-b border-slate-200 h-full"
                style={{ width: totalDays * COL_WIDTH }}
              >
                {/* Grid lines */}
                {ticks.map((d) => (
                  <div
                    key={d}
                    className="absolute top-0 bottom-0 border-l border-slate-100"
                    style={{ left: (d - 1) * COL_WIDTH }}
                  />
                ))}

                {/* Operation bars */}
                {ops.map((op, i) => {
                  const color  = projectColor[op.project_id]
                  const left   = (op.start_day - 1) * COL_WIDTH
                  const width  = op.duration * COL_WIDTH - 4

                  return (
                    <div
                      key={i}
                      title={`${op.project_id} / ${op.operation_id} — Day ${op.start_day}–${op.end_day}`}
                      style={{
                        left:            left + 2,
                        width:           width,
                        backgroundColor: color.bg,
                        color:           color.text,
                        top:             6,
                        height:          ROW_H - 14,
                      }}
                      className="absolute rounded-md flex items-center justify-center text-xs font-semibold shadow-sm select-none cursor-default"
                    >
                      {op.project_id}
                      {op.is_fixed ? ' 🔒' : ''}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}

        {/* Legend */}
        <div className="flex items-center gap-4 mt-4 flex-wrap" style={{ marginLeft: 120 }}>
          {projects.map((pid) => (
            <div key={pid} className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: projectColor[pid].bg }} />
              <span className="text-xs text-slate-600">{pid}</span>
            </div>
          ))}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            🔒 = fixed (completed)
          </div>
        </div>
      </div>
    </div>
  )
}
