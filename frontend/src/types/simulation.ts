export interface GraphNode {
  id: string
  label: string
  type: string
  properties?: Record<string, any>
  summary?: string
}

export interface GraphEdge {
  source: string
  target: string
  relation?: string
  weight?: number
}

export interface GraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
}

export interface AgentProfile {
  uuid: string
  name: string
  username?: string
  role?: string
  description?: string
  interests?: string[]
  tags?: string[]
  properties?: Record<string, any>
}

export interface SimConfig {
  simulation_hours: number
  round_duration_minutes: number
  total_rounds: number
  activities_per_hour_range: [number, number]
  peak_hours: string[]
  work_hours: string
  peak_multiplier: number
  work_multiplier: number
  free_multiplier: number
  offpeak_multiplier: number
  agent_count: number
}

export interface Simulation {
  simulation_id: string
  graph_id: string
  goal: string
  status: 'created' | 'preparing' | 'ready' | 'running' | 'completed' | 'failed'
  created_at: string
}

export interface RunStatus {
  simulation_id: string
  status: string
  current_round: number
  total_rounds: number
  logs: string[]
  progress_pct: number
}

export interface Report {
  report_id: string
  simulation_id: string
  title: string
  content: string
  sections?: { title: string; content: string }[]
  created_at: string
}

export interface GraphBuildTask {
  task_id: string
  status: 'pending' | 'running' | 'completed' | 'failed'
  graph_id?: string
  progress?: number
  message?: string
}

export interface SimulationState {
  stage: 1 | 2 | 3 | 4
  seedText: string
  seedFiles: File[]
  goal: string
  graphTaskId: string | null
  graphId: string | null
  graphData: GraphData | null
  simulationId: string | null
  profiles: AgentProfile[]
  config: SimConfig | null
  runStatus: RunStatus | null
  report: Report | null
}
