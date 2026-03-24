import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
  timeout: 30_000,
})

api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg =
      err.response?.data?.error ||
      err.response?.data?.message ||
      err.message ||
      'Something went wrong'
    return Promise.reject(new Error(msg))
  }
)

// ── Projects ─────────────────────────────────────────────────
export const projectsApi = {
  getAll:  ()       => api.get('/projects'),
  getById: (id)     => api.get(`/projects/${id}`),
  create:  (data)   => api.post('/projects', data),
  update:  (id, d)  => api.put(`/projects/${id}`, d),
  remove:  (id)     => api.delete(`/projects/${id}`),
}

// ── Machines ─────────────────────────────────────────────────
export const machinesApi = {
  getAll:  ()          => api.get('/machines'),
  getById: (id)        => api.get(`/machines/${id}`),
  create:  (data)      => api.post('/machines', data),
  update:  (id, d)     => api.put(`/machines/${id}`, d),
  remove:  (id)        => api.delete(`/machines/${id}`),
  addMaintenance:    (id, d)         => api.post(`/machines/${id}/maintenance`, d),
  removeMaintenance: (id, windowId)  => api.delete(`/machines/${id}/maintenance/${windowId}`),
}

// ── Operations ───────────────────────────────────────────────
export const operationsApi = {
  getAll:  (projectId) => api.get('/operations', { params: projectId ? { project_id: projectId } : {} }),
  getById: (id)        => api.get(`/operations/${id}`),
  create:  (data)      => api.post('/operations', data),
  update:  (id, d)     => api.put(`/operations/${id}`, d),
  remove:  (id)        => api.delete(`/operations/${id}`),
}

// ── Schedule ─────────────────────────────────────────────────
export const scheduleApi = {
  run:         (currentDay) => api.post('/schedule/run', { current_day: currentDay }),
  getCurrent:  ()           => api.get('/schedule'),
  listVersions: ()          => api.get('/schedule/versions'),
  getVersion:  (id)         => api.get(`/schedule/versions/${id}`),
  getImpact:   ()           => api.get('/schedule/impact'),
  simulate:    (payload)    => api.post('/schedule/simulate', payload),
}

// ── Disruptions ──────────────────────────────────────────────
export const disruptionsApi = {
  getAll:  ()     => api.get('/disruptions'),
  getById: (id)   => api.get(`/disruptions/${id}`),
  create:  (data) => api.post('/disruptions', data),
}

export default api
