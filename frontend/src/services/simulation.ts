import axios from 'axios'
import type {
  GraphBuildTask, GraphData, Simulation, AgentProfile,
  SimConfig, RunStatus, Report
} from '../types/simulation'

const api = axios.create({ baseURL: '/api/v1/simulation' })

// ── Graph ──────────────────────────────────────────────────────

export const buildGraphFromText = (text: string, projectId?: string) =>
  api.post<{ success: boolean; data: GraphBuildTask }>('/graph/build', { text, project_id: projectId })
    .then(r => r.data.data ?? r.data)

export const buildGraphFromFile = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post<{ success: boolean; data: GraphBuildTask }>('/graph/build/upload', form)
    .then(r => r.data.data ?? r.data)
}

export const pollGraphTask = (taskId: string) =>
  api.get<{ success: boolean; data: GraphBuildTask }>(`/graph/task/${taskId}`)
    .then(r => r.data.data ?? r.data)

export const getGraphData = (graphId: string) =>
  api.get<{ success: boolean; data: GraphData }>(`/graph/data/${graphId}`)
    .then(r => r.data.data ?? r.data)

export const listProjects = () =>
  api.get<{ success: boolean; data: any[] }>('/graph/projects')
    .then(r => r.data.data ?? r.data)

// ── Simulation ─────────────────────────────────────────────────

export const createSimulation = (graphId: string, goal: string) =>
  api.post<{ success: boolean; data: Simulation }>('/create', { graph_id: graphId, goal })
    .then(r => r.data.data ?? r.data)

export const prepareSimulation = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/prepare', { simulation_id: simulationId })
    .then(r => r.data.data ?? r.data)

export const getPrepareStatus = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/prepare/status', { simulation_id: simulationId })
    .then(r => r.data.data ?? r.data)

export const listSimulations = () =>
  api.get<{ success: boolean; data: Simulation[] }>('/list')
    .then(r => r.data.data ?? r.data)

export const getSimulation = (simulationId: string) =>
  api.get<{ success: boolean; data: Simulation }>(`/${simulationId}`)
    .then(r => r.data.data ?? r.data)

export const getProfiles = (simulationId: string) =>
  api.get<{ success: boolean; data: AgentProfile[] }>(`/${simulationId}/profiles`)
    .then(r => r.data.data ?? r.data)

export const getSimulationConfig = (simulationId: string) =>
  api.get<{ success: boolean; data: SimConfig }>(`/${simulationId}/config`)
    .then(r => r.data.data ?? r.data)

export const startSimulation = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/start', { simulation_id: simulationId })
    .then(r => r.data.data ?? r.data)

export const stopSimulation = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/stop', { simulation_id: simulationId })
    .then(r => r.data.data ?? r.data)

export const getRunStatus = (simulationId: string) =>
  api.get<{ success: boolean; data: RunStatus }>(`/${simulationId}/run-status`)
    .then(r => r.data.data ?? r.data)

export const interviewAgent = (simulationId: string, agentId: string, prompt: string) =>
  api.post<{ success: boolean; data: { response: string } }>('/interview', {
    simulation_id: simulationId, agent_id: agentId, prompt
  }).then(r => r.data.data ?? r.data)

// ── Report ─────────────────────────────────────────────────────

export const generateReport = (simulationId: string) =>
  api.post<{ success: boolean; data: { task_id: string } }>('/report/generate', { simulation_id: simulationId })
    .then(r => r.data.data ?? r.data)

export const getReportStatus = (taskId: string) =>
  api.post<{ success: boolean; data: any }>('/report/generate/status', { task_id: taskId })
    .then(r => r.data.data ?? r.data)

export const getReportBySimulation = (simulationId: string) =>
  api.get<{ success: boolean; data: Report }>(`/report/by-simulation/${simulationId}`)
    .then(r => r.data.data ?? r.data)

export const chatWithReport = (reportId: string, message: string) =>
  api.post<{ success: boolean; data: { response: string } }>('/report/chat', { report_id: reportId, message })
    .then(r => r.data.data ?? r.data)
