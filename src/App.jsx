import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import Projects from './pages/Projects'
import Machines from './pages/Machines'
import Operations from './pages/Operations'
import Schedule from './pages/Schedule'
import Disruptions from './pages/Disruptions'
import Simulate from './pages/Simulate'

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/"            element={<Dashboard />} />
        <Route path="/projects"    element={<Projects />} />
        <Route path="/machines"    element={<Machines />} />
        <Route path="/operations"  element={<Operations />} />
        <Route path="/schedule"    element={<Schedule />} />
        <Route path="/disruptions" element={<Disruptions />} />
        <Route path="/simulate"    element={<Simulate />} />
        <Route path="*"            element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}
