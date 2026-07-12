# MiroFish Simulation Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Integrate MiroFish swarm intelligence engine into QuantOS as a native white-background "Simulation" sidebar page with a 4-stage wizard (seed upload → goal input → run simulation → results with knowledge graph, agent cards, terminal, report, and agent chat).

**Architecture:** MiroFish runs as a Docker service (`mirofish`) on port 5001 inside QuantOS's docker-compose. QuantOS's FastAPI backend proxies all MiroFish API calls under `/api/v1/simulation/*`. The React frontend builds a native Simulation page in white/light theme using Ant Design components, calling only the QuantOS backend.

**Tech Stack:** Python/FastAPI (proxy), httpx (HTTP client), React 18 + TypeScript, Ant Design 5, react-force-graph (knowledge graph viz), dayjs

---

## File Map

**New — Backend:**
- `backend/app/services/mirofish/__init__.py` — empty
- `backend/app/services/mirofish/client.py` — async httpx client wrapping all MiroFish API calls
- `backend/app/api/v1/simulation.py` — FastAPI router exposing `/api/v1/simulation/*` proxy endpoints

**New — Frontend:**
- `frontend/src/pages/Simulation/index.tsx` — main page, step state machine, white background wrapper
- `frontend/src/pages/Simulation/stages/SeedUpload.tsx` — Stage 1: file upload + live data shortcut
- `frontend/src/pages/Simulation/stages/GoalInput.tsx` — Stage 2: prediction goal text + template chips
- `frontend/src/pages/Simulation/stages/RunSimulation.tsx` — Stage 3: progress steps + live terminal
- `frontend/src/pages/Simulation/stages/Results.tsx` — Stage 4: graph + agents + report + chat
- `frontend/src/pages/Simulation/components/KnowledgeGraph.tsx` — force-directed graph (react-force-graph)
- `frontend/src/pages/Simulation/components/AgentCard.tsx` — agent persona card
- `frontend/src/pages/Simulation/components/SimTerminal.tsx` — live terminal log panel
- `frontend/src/pages/Simulation/components/AgentChat.tsx` — interview/chat with single agent
- `frontend/src/services/simulation.ts` — axios API calls to `/api/v1/simulation/*`
- `frontend/src/types/simulation.ts` — TypeScript types for all simulation data shapes

**Modified:**
- `engines/mirofish/` — cloned MiroFish repo
- `docker-compose.yml` — add `mirofish` service
- `.env` + `.env.example` — add MiroFish env vars
- `backend/app/main.py` — register simulation router
- `frontend/src/App.tsx` — add `/simulation` route + sidebar entry
- `frontend/package.json` — add react-force-graph dependency

---

## Task 1: Clone MiroFish and add Docker service

**Files:**
- Create: `engines/mirofish/` (git clone)
- Modify: `docker-compose.yml`
- Modify: `.env`, `.env.example`

- [ ] **Step 1: Clone MiroFish into engines/**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos
git clone https://github.com/666ghj/MiroFish engines/mirofish
```

Expected: `engines/mirofish/` directory created with backend/, frontend/, docker-compose.yml inside.

- [ ] **Step 2: Add mirofish service to docker-compose.yml**

In `docker-compose.yml`, add this service after the `backend` service block:

```yaml
  # ─── MiroFish Simulation Engine ───────────────────────────────
  mirofish:
    build:
      context: ./engines/mirofish
      dockerfile: Dockerfile
    env_file: .env
    environment:
      - LLM_API_KEY=${MIROFISH_LLM_API_KEY}
      - LLM_BASE_URL=${MIROFISH_LLM_BASE_URL}
      - LLM_MODEL_NAME=${MIROFISH_LLM_MODEL_NAME}
      - ZEP_API_KEY=${MIROFISH_ZEP_API_KEY}
      - REDIS_URL=redis://redis:6379/1
    ports:
      - "5001:5001"
    depends_on:
      - redis
    restart: unless-stopped
```

- [ ] **Step 3: Add MiroFish env vars to .env**

Append to `.env`:

```env

# ─── MiroFish Simulation Engine ────────────────────────────────
MIROFISH_ENABLED=true
MIROFISH_LLM_API_KEY=
MIROFISH_LLM_BASE_URL=https://api.openai.com/v1
MIROFISH_LLM_MODEL_NAME=gpt-4o
MIROFISH_ZEP_API_KEY=
```

- [ ] **Step 4: Add same vars to .env.example**

Append the same block to `.env.example`.

- [ ] **Step 5: Build mirofish Docker image**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos
DOCKER_BUILDKIT=0 docker compose build mirofish 2>&1 | tail -10
```

Expected: `Successfully tagged quantos-mirofish:latest`

- [ ] **Step 6: Commit**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos
git add docker-compose.yml .env.example
git commit -m "feat: add MiroFish as embedded Docker service"
```

---

## Task 2: Backend proxy service — MiroFish client

**Files:**
- Create: `backend/app/services/mirofish/__init__.py`
- Create: `backend/app/services/mirofish/client.py`

- [ ] **Step 1: Create the services/mirofish package**

Create `backend/app/services/mirofish/__init__.py` (empty file):

```python
```

- [ ] **Step 2: Create the async HTTP client**

Create `backend/app/services/mirofish/client.py`:

```python
import httpx
from typing import Any

MIROFISH_BASE_URL = "http://mirofish:5001"
TIMEOUT = 120.0


async def _get(path: str, params: dict = None) -> Any:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        r = await client.get(f"{MIROFISH_BASE_URL}{path}", params=params)
        r.raise_for_status()
        return r.json()


async def _post(path: str, json: dict = None, data: dict = None, files: dict = None) -> Any:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        r = await client.post(f"{MIROFISH_BASE_URL}{path}", json=json, data=data, files=files)
        r.raise_for_status()
        return r.json()


async def _delete(path: str) -> Any:
    async with httpx.AsyncClient(timeout=TIMEOUT) as client:
        r = await client.delete(f"{MIROFISH_BASE_URL}{path}")
        r.raise_for_status()
        return r.json()


# ── Graph ──────────────────────────────────────────────────────

async def build_graph(files_content: list[dict], project_id: str = None) -> dict:
    """POST /api/graph/build — upload seed and start graph build"""
    payload = {"files": files_content}
    if project_id:
        payload["project_id"] = project_id
    return await _post("/api/graph/build", json=payload)


async def get_graph_task(task_id: str) -> dict:
    """GET /api/graph/task/<task_id> — poll graph build progress"""
    return await _get(f"/api/graph/task/{task_id}")


async def get_graph_data(graph_id: str) -> dict:
    """GET /api/graph/data/<graph_id> — fetch full graph JSON"""
    return await _get(f"/api/graph/data/{graph_id}")


async def list_projects() -> dict:
    """GET /api/graph/project/list"""
    return await _get("/api/graph/project/list")


async def delete_project(project_id: str) -> dict:
    """DELETE /api/graph/project/<project_id>"""
    return await _delete(f"/api/graph/project/{project_id}")


# ── Simulation ─────────────────────────────────────────────────

async def create_simulation(graph_id: str, goal: str) -> dict:
    """POST /api/simulation/create"""
    return await _post("/api/simulation/create", json={"graph_id": graph_id, "goal": goal})


async def prepare_simulation(simulation_id: str) -> dict:
    """POST /api/simulation/prepare — generate agent profiles"""
    return await _post("/api/simulation/prepare", json={"simulation_id": simulation_id})


async def get_prepare_status(simulation_id: str) -> dict:
    """POST /api/simulation/prepare/status"""
    return await _post("/api/simulation/prepare/status", json={"simulation_id": simulation_id})


async def get_simulation(simulation_id: str) -> dict:
    """GET /api/simulation/<simulation_id>"""
    return await _get(f"/api/simulation/{simulation_id}")


async def list_simulations() -> dict:
    """GET /api/simulation/list"""
    return await _get("/api/simulation/list")


async def get_profiles(simulation_id: str) -> dict:
    """GET /api/simulation/<simulation_id>/profiles"""
    return await _get(f"/api/simulation/{simulation_id}/profiles")


async def get_simulation_config(simulation_id: str) -> dict:
    """GET /api/simulation/<simulation_id>/config"""
    return await _get(f"/api/simulation/{simulation_id}/config")


async def start_simulation(simulation_id: str) -> dict:
    """POST /api/simulation/start"""
    return await _post("/api/simulation/start", json={"simulation_id": simulation_id})


async def stop_simulation(simulation_id: str) -> dict:
    """POST /api/simulation/stop"""
    return await _post("/api/simulation/stop", json={"simulation_id": simulation_id})


async def get_run_status(simulation_id: str) -> dict:
    """GET /api/simulation/<simulation_id>/run-status"""
    return await _get(f"/api/simulation/{simulation_id}/run-status")


async def interview_agent(simulation_id: str, agent_id: str, prompt: str) -> dict:
    """POST /api/simulation/interview — chat with a single agent"""
    return await _post("/api/simulation/interview", json={
        "simulation_id": simulation_id,
        "agent_id": agent_id,
        "prompt": prompt,
    })


# ── Report ─────────────────────────────────────────────────────

async def generate_report(simulation_id: str) -> dict:
    """POST /api/report/generate"""
    return await _post("/api/report/generate", json={"simulation_id": simulation_id})


async def get_report_status(task_id: str) -> dict:
    """POST /api/report/generate/status"""
    return await _post("/api/report/generate/status", json={"task_id": task_id})


async def get_report(report_id: str) -> dict:
    """GET /api/report/<report_id>"""
    return await _get(f"/api/report/{report_id}")


async def get_report_by_simulation(simulation_id: str) -> dict:
    """GET /api/report/by-simulation/<simulation_id>"""
    return await _get(f"/api/report/by-simulation/{simulation_id}")


async def chat_with_report(report_id: str, message: str) -> dict:
    """POST /api/report/chat — chat with the ReportAgent"""
    return await _post("/api/report/chat", json={"report_id": report_id, "message": message})
```

- [ ] **Step 3: Commit**

```bash
git add backend/app/services/mirofish/
git commit -m "feat: add MiroFish async HTTP client service"
```

---

## Task 3: Backend API router

**Files:**
- Create: `backend/app/api/v1/simulation.py`
- Modify: `backend/app/main.py`

- [ ] **Step 1: Create the simulation router**

Create `backend/app/api/v1/simulation.py`:

```python
import logging
from typing import Any
from fastapi import APIRouter, HTTPException, UploadFile, File, Form
from pydantic import BaseModel

from app.services.mirofish import client as mf

logger = logging.getLogger(__name__)
router = APIRouter()


class BuildGraphRequest(BaseModel):
    text: str = ""
    project_id: str = None


class GoalRequest(BaseModel):
    graph_id: str
    goal: str


class SimulationIdRequest(BaseModel):
    simulation_id: str


class InterviewRequest(BaseModel):
    simulation_id: str
    agent_id: str
    prompt: str


class ReportChatRequest(BaseModel):
    report_id: str
    message: str


def _handle(coro):
    """Wrap MiroFish client errors into HTTPExceptions."""
    import asyncio, httpx
    try:
        return coro
    except httpx.HTTPStatusError as e:
        raise HTTPException(status_code=e.response.status_code, detail=str(e))


# ── Graph ──────────────────────────────────────────────────────

@router.post("/graph/build")
async def build_graph(req: BuildGraphRequest) -> Any:
    try:
        return await mf.build_graph(files_content=[{"text": req.text}], project_id=req.project_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/graph/build/upload")
async def build_graph_upload(file: UploadFile = File(...)) -> Any:
    try:
        content = await file.read()
        text = content.decode("utf-8", errors="replace")
        return await mf.build_graph(files_content=[{"text": text, "filename": file.filename}])
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/graph/task/{task_id}")
async def get_graph_task(task_id: str) -> Any:
    try:
        return await mf.get_graph_task(task_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/graph/data/{graph_id}")
async def get_graph_data(graph_id: str) -> Any:
    try:
        return await mf.get_graph_data(graph_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/graph/projects")
async def list_projects() -> Any:
    try:
        return await mf.list_projects()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.delete("/graph/project/{project_id}")
async def delete_project(project_id: str) -> Any:
    try:
        return await mf.delete_project(project_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


# ── Simulation ─────────────────────────────────────────────────

@router.post("/create")
async def create_simulation(req: GoalRequest) -> Any:
    try:
        return await mf.create_simulation(req.graph_id, req.goal)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/prepare")
async def prepare_simulation(req: SimulationIdRequest) -> Any:
    try:
        return await mf.prepare_simulation(req.simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/prepare/status")
async def get_prepare_status(req: SimulationIdRequest) -> Any:
    try:
        return await mf.get_prepare_status(req.simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/list")
async def list_simulations() -> Any:
    try:
        return await mf.list_simulations()
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/{simulation_id}")
async def get_simulation(simulation_id: str) -> Any:
    try:
        return await mf.get_simulation(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/{simulation_id}/profiles")
async def get_profiles(simulation_id: str) -> Any:
    try:
        return await mf.get_profiles(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/{simulation_id}/config")
async def get_simulation_config(simulation_id: str) -> Any:
    try:
        return await mf.get_simulation_config(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/start")
async def start_simulation(req: SimulationIdRequest) -> Any:
    try:
        return await mf.start_simulation(req.simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/stop")
async def stop_simulation(req: SimulationIdRequest) -> Any:
    try:
        return await mf.stop_simulation(req.simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/{simulation_id}/run-status")
async def get_run_status(simulation_id: str) -> Any:
    try:
        return await mf.get_run_status(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/interview")
async def interview_agent(req: InterviewRequest) -> Any:
    try:
        return await mf.interview_agent(req.simulation_id, req.agent_id, req.prompt)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


# ── Report ─────────────────────────────────────────────────────

@router.post("/report/generate")
async def generate_report(req: SimulationIdRequest) -> Any:
    try:
        return await mf.generate_report(req.simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/report/generate/status")
async def get_report_status(body: dict) -> Any:
    try:
        return await mf.get_report_status(body["task_id"])
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/report/by-simulation/{simulation_id}")
async def get_report_by_simulation(simulation_id: str) -> Any:
    try:
        return await mf.get_report_by_simulation(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.get("/report/{report_id}")
async def get_report(report_id: str) -> Any:
    try:
        return await mf.get_report(report_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/report/chat")
async def chat_with_report(req: ReportChatRequest) -> Any:
    try:
        return await mf.chat_with_report(req.report_id, req.message)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
```

- [ ] **Step 2: Register the router in main.py**

Open `backend/app/main.py`. After the existing `app.include_router(hedge_fund.router, ...)` line, add:

```python
from app.api.v1 import simulation
# ...
app.include_router(simulation.router, prefix="/api/v1/simulation", tags=["simulation"])
```

- [ ] **Step 3: Rebuild backend and verify router is registered**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos
DOCKER_BUILDKIT=0 docker compose build backend 2>&1 | tail -5
docker compose up -d --force-recreate backend
sleep 5
curl -s http://localhost:8000/api/docs | grep -o '"simulation"' | head -3
```

Expected: `"simulation"` appears in the OpenAPI docs.

- [ ] **Step 4: Commit**

```bash
git add backend/app/api/v1/simulation.py backend/app/main.py
git commit -m "feat: add simulation API router proxying MiroFish"
```

---

## Task 4: Frontend TypeScript types and API service

**Files:**
- Create: `frontend/src/types/simulation.ts`
- Create: `frontend/src/services/simulation.ts`
- Modify: `frontend/package.json`

- [ ] **Step 1: Install react-force-graph**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos/frontend
# Add to package.json dependencies manually (container build handles install)
```

Open `frontend/package.json` and add to `"dependencies"`:

```json
"react-force-graph": "^1.44.0",
"@types/three": "^0.170.0"
```

- [ ] **Step 2: Create TypeScript types**

Create `frontend/src/types/simulation.ts`:

```typescript
export interface GraphNode {
  id: string
  label: string
  type: string // 'Entity' | 'Company' | 'Person' | 'Organization' | 'GovernmentAgency' | etc.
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
  content: string // markdown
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
```

- [ ] **Step 3: Create the API service**

Create `frontend/src/services/simulation.ts`:

```typescript
import axios from 'axios'
import type {
  GraphBuildTask, GraphData, Simulation, AgentProfile,
  SimConfig, RunStatus, Report
} from '../types/simulation'

const api = axios.create({ baseURL: '/api/v1/simulation' })

// ── Graph ──────────────────────────────────────────────────────

export const buildGraphFromText = (text: string, projectId?: string) =>
  api.post<{ success: boolean; data: GraphBuildTask }>('/graph/build', { text, project_id: projectId })
    .then(r => r.data.data)

export const buildGraphFromFile = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post<{ success: boolean; data: GraphBuildTask }>('/graph/build/upload', form)
    .then(r => r.data.data)
}

export const pollGraphTask = (taskId: string) =>
  api.get<{ success: boolean; data: GraphBuildTask }>(`/graph/task/${taskId}`)
    .then(r => r.data.data)

export const getGraphData = (graphId: string) =>
  api.get<{ success: boolean; data: GraphData }>(`/graph/data/${graphId}`)
    .then(r => r.data.data)

export const listProjects = () =>
  api.get<{ success: boolean; data: any[] }>('/graph/projects')
    .then(r => r.data.data)

// ── Simulation ─────────────────────────────────────────────────

export const createSimulation = (graphId: string, goal: string) =>
  api.post<{ success: boolean; data: Simulation }>('/create', { graph_id: graphId, goal })
    .then(r => r.data.data)

export const prepareSimulation = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/prepare', { simulation_id: simulationId })
    .then(r => r.data.data)

export const getPrepareStatus = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/prepare/status', { simulation_id: simulationId })
    .then(r => r.data.data)

export const listSimulations = () =>
  api.get<{ success: boolean; data: Simulation[] }>('/list')
    .then(r => r.data.data)

export const getSimulation = (simulationId: string) =>
  api.get<{ success: boolean; data: Simulation }>(`/${simulationId}`)
    .then(r => r.data.data)

export const getProfiles = (simulationId: string) =>
  api.get<{ success: boolean; data: AgentProfile[] }>(`/${simulationId}/profiles`)
    .then(r => r.data.data)

export const getSimulationConfig = (simulationId: string) =>
  api.get<{ success: boolean; data: SimConfig }>(`/${simulationId}/config`)
    .then(r => r.data.data)

export const startSimulation = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/start', { simulation_id: simulationId })
    .then(r => r.data.data)

export const stopSimulation = (simulationId: string) =>
  api.post<{ success: boolean; data: any }>('/stop', { simulation_id: simulationId })
    .then(r => r.data.data)

export const getRunStatus = (simulationId: string) =>
  api.get<{ success: boolean; data: RunStatus }>(`/${simulationId}/run-status`)
    .then(r => r.data.data)

export const interviewAgent = (simulationId: string, agentId: string, prompt: string) =>
  api.post<{ success: boolean; data: { response: string } }>('/interview', {
    simulation_id: simulationId, agent_id: agentId, prompt
  }).then(r => r.data.data)

// ── Report ─────────────────────────────────────────────────────

export const generateReport = (simulationId: string) =>
  api.post<{ success: boolean; data: { task_id: string } }>('/report/generate', { simulation_id: simulationId })
    .then(r => r.data.data)

export const getReportStatus = (taskId: string) =>
  api.post<{ success: boolean; data: any }>('/report/generate/status', { task_id: taskId })
    .then(r => r.data.data)

export const getReportBySimulation = (simulationId: string) =>
  api.get<{ success: boolean; data: Report }>(`/report/by-simulation/${simulationId}`)
    .then(r => r.data.data)

export const chatWithReport = (reportId: string, message: string) =>
  api.post<{ success: boolean; data: { response: string } }>('/report/chat', { report_id: reportId, message })
    .then(r => r.data.data)
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/types/simulation.ts frontend/src/services/simulation.ts frontend/package.json
git commit -m "feat: add simulation TypeScript types and API service"
```

---

## Task 5: Frontend shared components

**Files:**
- Create: `frontend/src/pages/Simulation/components/KnowledgeGraph.tsx`
- Create: `frontend/src/pages/Simulation/components/AgentCard.tsx`
- Create: `frontend/src/pages/Simulation/components/SimTerminal.tsx`
- Create: `frontend/src/pages/Simulation/components/AgentChat.tsx`

- [ ] **Step 1: Create KnowledgeGraph component**

Create `frontend/src/pages/Simulation/components/KnowledgeGraph.tsx`:

```tsx
import { useRef, useEffect } from 'react'
import ForceGraph2D from 'react-force-graph/ForceGraph2D'
import type { GraphData, GraphNode } from '../../../types/simulation'

const NODE_COLORS: Record<string, string> = {
  MediaOutlet: '#ef4444',
  Entity: '#3b82f6',
  GovernmentAgency: '#8b5cf6',
  Company: '#22c55e',
  Person: '#ec4899',
  Organization: '#f97316',
  InvestorInstitution: '#06b6d4',
  PolicyMaker: '#a855f7',
  DeveloperCommunity: '#14b8a6',
  TechExecutive: '#f59e0b',
}

const DEFAULT_COLOR = '#94a3b8'

interface Props {
  data: GraphData
  onNodeClick?: (node: GraphNode) => void
  selectedNodeId?: string
}

export default function KnowledgeGraph({ data, onNodeClick, selectedNodeId }: Props) {
  const fgData = {
    nodes: data.nodes.map(n => ({ ...n, id: n.id, name: n.label, color: NODE_COLORS[n.type] || DEFAULT_COLOR })),
    links: data.edges.map(e => ({ source: e.source, target: e.target, label: e.relation })),
  }

  return (
    <div style={{ width: '100%', height: '100%', background: '#fff', border: '1px solid #e5e7eb', borderRadius: 8 }}>
      <ForceGraph2D
        graphData={fgData}
        nodeLabel="name"
        nodeColor={(n: any) => n.id === selectedNodeId ? '#7c3aed' : n.color}
        nodeRelSize={5}
        linkColor={() => '#cbd5e1'}
        linkWidth={0.5}
        backgroundColor="#ffffff"
        onNodeClick={(node: any) => onNodeClick?.({ id: node.id, label: node.name, type: node.type })}
      />
    </div>
  )
}
```

- [ ] **Step 2: Create AgentCard component**

Create `frontend/src/pages/Simulation/components/AgentCard.tsx`:

```tsx
import { Card, Tag, Typography } from 'antd'
import type { AgentProfile } from '../../../types/simulation'

const { Text, Paragraph } = Typography

interface Props {
  agent: AgentProfile
  selected?: boolean
  onClick?: () => void
}

export default function AgentCard({ agent, selected, onClick }: Props) {
  return (
    <Card
      size="small"
      hoverable
      onClick={onClick}
      style={{
        marginBottom: 8,
        border: selected ? '2px solid #7c3aed' : '1px solid #e5e7eb',
        cursor: 'pointer',
        background: '#fff',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <Text strong style={{ color: '#1a1a1a', fontSize: 13 }}>{agent.name}</Text>
          {agent.username && (
            <Text type="secondary" style={{ fontSize: 11, marginLeft: 6 }}>@{agent.username}</Text>
          )}
        </div>
        {agent.role && <Tag color="purple" style={{ fontSize: 10 }}>{agent.role}</Tag>}
      </div>
      {agent.description && (
        <Paragraph
          ellipsis={{ rows: 2 }}
          style={{ fontSize: 11, color: '#6b7280', margin: '4px 0 6px' }}
        >
          {agent.description}
        </Paragraph>
      )}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3 }}>
        {(agent.interests || agent.tags || []).slice(0, 4).map(tag => (
          <Tag key={tag} style={{ fontSize: 10, margin: 0 }}>{tag}</Tag>
        ))}
      </div>
    </Card>
  )
}
```

- [ ] **Step 3: Create SimTerminal component**

Create `frontend/src/pages/Simulation/components/SimTerminal.tsx`:

```tsx
import { useEffect, useRef } from 'react'

interface Props {
  logs: string[]
  height?: number
}

export default function SimTerminal({ logs, height = 200 }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [logs])

  return (
    <div style={{
      background: '#0a0a0a',
      borderRadius: 6,
      padding: '10px 14px',
      height,
      overflowY: 'auto',
      fontFamily: 'monospace',
      fontSize: 12,
    }}>
      <div style={{ color: '#94a3b8', marginBottom: 6, fontSize: 11 }}>
        SYSTEM DASHBOARD
      </div>
      {logs.map((line, i) => (
        <div key={i} style={{ color: i === logs.length - 1 ? '#22c55e' : '#d1d5db', lineHeight: 1.6 }}>
          {line}
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  )
}
```

- [ ] **Step 4: Create AgentChat component**

Create `frontend/src/pages/Simulation/components/AgentChat.tsx`:

```tsx
import { useState } from 'react'
import { Input, Button, Typography, Spin } from 'antd'
import { SendOutlined } from '@ant-design/icons'
import { interviewAgent } from '../../../services/simulation'
import type { AgentProfile } from '../../../types/simulation'

const { Text } = Typography

interface Message {
  role: 'user' | 'agent'
  content: string
}

interface Props {
  simulationId: string
  agent: AgentProfile
}

export default function AgentChat({ simulationId, agent }: Props) {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  const send = async () => {
    if (!input.trim()) return
    const prompt = input.trim()
    setInput('')
    setMessages(m => [...m, { role: 'user', content: prompt }])
    setLoading(true)
    try {
      const res = await interviewAgent(simulationId, agent.uuid, prompt)
      setMessages(m => [...m, { role: 'agent', content: res.response }])
    } catch {
      setMessages(m => [...m, { role: 'agent', content: '(Error getting response)' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div style={{ padding: '8px 12px', borderBottom: '1px solid #e5e7eb', background: '#f8f9fa' }}>
        <Text strong style={{ fontSize: 13 }}>Chat with {agent.name}</Text>
        {agent.role && <Text type="secondary" style={{ fontSize: 11, marginLeft: 8 }}>{agent.role}</Text>}
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 12 }}>
        {messages.map((m, i) => (
          <div key={i} style={{
            display: 'flex',
            justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
            marginBottom: 8,
          }}>
            <div style={{
              maxWidth: '80%',
              padding: '6px 12px',
              borderRadius: 10,
              background: m.role === 'user' ? '#7c3aed' : '#f1f5f9',
              color: m.role === 'user' ? '#fff' : '#1a1a1a',
              fontSize: 13,
            }}>
              {m.content}
            </div>
          </div>
        ))}
        {loading && <Spin size="small" />}
      </div>
      <div style={{ padding: 12, borderTop: '1px solid #e5e7eb', display: 'flex', gap: 8 }}>
        <Input
          value={input}
          onChange={e => setInput(e.target.value)}
          onPressEnter={send}
          placeholder="Ask this agent anything..."
          disabled={loading}
        />
        <Button type="primary" icon={<SendOutlined />} onClick={send} loading={loading}
          style={{ background: '#7c3aed', borderColor: '#7c3aed' }} />
      </div>
    </div>
  )
}
```

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/Simulation/components/
git commit -m "feat: add Simulation shared components (graph, agent card, terminal, chat)"
```

---

## Task 6: Stage 1 — Seed Upload

**Files:**
- Create: `frontend/src/pages/Simulation/stages/SeedUpload.tsx`

- [ ] **Step 1: Create SeedUpload stage**

Create `frontend/src/pages/Simulation/stages/SeedUpload.tsx`:

```tsx
import { useState } from 'react'
import { Upload, Button, Input, Tabs, Typography, Space, Alert } from 'antd'
import { UploadOutlined, ThunderboltOutlined, FileTextOutlined } from '@ant-design/icons'
import type { UploadFile } from 'antd'

const { TextArea } = Input
const { Title, Text } = Typography

interface Props {
  onNext: (seedText: string, seedFiles: File[]) => void
}

export default function SeedUpload({ onNext }: Props) {
  const [pasteText, setPasteText] = useState('')
  const [fileList, setFileList] = useState<UploadFile[]>([])
  const [activeTab, setActiveTab] = useState('paste')

  const handleNext = () => {
    const files = fileList.map(f => f.originFileObj as File).filter(Boolean)
    onNext(pasteText, files)
  }

  const canProceed = activeTab === 'paste' ? pasteText.trim().length > 50 : fileList.length > 0

  const items = [
    {
      key: 'paste',
      label: <span><FileTextOutlined /> Paste Text</span>,
      children: (
        <TextArea
          value={pasteText}
          onChange={e => setPasteText(e.target.value)}
          rows={10}
          placeholder="Paste news articles, research reports, financial data, or any text you want MiroFish to analyze..."
          style={{ resize: 'none', fontSize: 13 }}
        />
      ),
    },
    {
      key: 'upload',
      label: <span><UploadOutlined /> Upload File</span>,
      children: (
        <Upload.Dragger
          fileList={fileList}
          onChange={({ fileList }) => setFileList(fileList)}
          beforeUpload={() => false}
          accept=".txt,.md,.pdf"
          multiple
        >
          <p style={{ fontSize: 24 }}>📄</p>
          <p style={{ fontWeight: 600 }}>Click or drag files here</p>
          <p style={{ color: '#6b7280', fontSize: 12 }}>Supports .txt, .md, .pdf</p>
        </Upload.Dragger>
      ),
    },
  ]

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 24px' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>
        Upload Seed Material
      </Title>
      <Text type="secondary" style={{ fontSize: 14 }}>
        Provide the source material for MiroFish to build a knowledge graph and simulate agents.
      </Text>

      <div style={{ marginTop: 24 }}>
        <Alert
          type="info"
          showIcon
          icon={<ThunderboltOutlined />}
          message="Tip: More context = better simulation. Include news articles, market reports, or any domain-specific data."
          style={{ marginBottom: 16, fontSize: 12 }}
        />
        <Tabs items={items} activeKey={activeTab} onChange={setActiveTab} />
      </div>

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
        <Button
          type="primary"
          size="large"
          disabled={!canProceed}
          onClick={handleNext}
          style={{ background: '#7c3aed', borderColor: '#7c3aed', minWidth: 140 }}
        >
          Continue →
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/Simulation/stages/SeedUpload.tsx
git commit -m "feat: add Simulation Stage 1 — Seed Upload"
```

---

## Task 7: Stage 2 — Goal Input

**Files:**
- Create: `frontend/src/pages/Simulation/stages/GoalInput.tsx`

- [ ] **Step 1: Create GoalInput stage**

Create `frontend/src/pages/Simulation/stages/GoalInput.tsx`:

```tsx
import { useState } from 'react'
import { Button, Input, Typography, Space } from 'antd'
import { BulbOutlined } from '@ant-design/icons'

const { TextArea } = Input
const { Title, Text } = Typography

const TEMPLATES = [
  'Will BTC break $100k in the next 30 days given current macro conditions?',
  'How will the upcoming Fed rate decision impact crypto market sentiment?',
  'What is the most likely price trajectory for ETH over the next 2 weeks?',
  'How will this regulatory news affect institutional adoption of crypto?',
]

interface Props {
  onNext: (goal: string) => void
  onBack: () => void
}

export default function GoalInput({ onNext, onBack }: Props) {
  const [goal, setGoal] = useState('')

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 24px' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>
        Define Your Prediction Goal
      </Title>
      <Text type="secondary" style={{ fontSize: 14 }}>
        Describe in natural language what you want MiroFish to predict or analyze.
      </Text>

      <div style={{ marginTop: 24 }}>
        <Text strong style={{ fontSize: 13, color: '#374151' }}>Quick Templates</Text>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10, marginBottom: 20 }}>
          {TEMPLATES.map(t => (
            <Button
              key={t}
              size="small"
              icon={<BulbOutlined />}
              onClick={() => setGoal(t)}
              style={{ fontSize: 11, height: 'auto', whiteSpace: 'normal', textAlign: 'left', padding: '4px 10px' }}
            >
              {t}
            </Button>
          ))}
        </div>

        <TextArea
          value={goal}
          onChange={e => setGoal(e.target.value)}
          rows={5}
          placeholder="e.g. Will BTC break $100k in the next 30 days given the current macro environment and recent ETF inflows?"
          style={{ fontSize: 13 }}
        />
        <Text type="secondary" style={{ fontSize: 11, marginTop: 4, display: 'block' }}>
          {goal.length} characters — be specific for best results
        </Text>
      </div>

      <div style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between' }}>
        <Button size="large" onClick={onBack}>← Back</Button>
        <Button
          type="primary"
          size="large"
          disabled={goal.trim().length < 20}
          onClick={() => onNext(goal.trim())}
          style={{ background: '#7c3aed', borderColor: '#7c3aed', minWidth: 200 }}
        >
          Launch Simulation →
        </Button>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/Simulation/stages/GoalInput.tsx
git commit -m "feat: add Simulation Stage 2 — Goal Input"
```

---

## Task 8: Stage 3 — Run Simulation

**Files:**
- Create: `frontend/src/pages/Simulation/stages/RunSimulation.tsx`

- [ ] **Step 1: Create RunSimulation stage**

Create `frontend/src/pages/Simulation/stages/RunSimulation.tsx`:

```tsx
import { useEffect, useState, useCallback } from 'react'
import { Steps, Typography, Alert, Button, Progress } from 'antd'
import { CheckCircleOutlined, LoadingOutlined, CloseCircleOutlined } from '@ant-design/icons'
import SimTerminal from '../components/SimTerminal'
import {
  buildGraphFromText, buildGraphFromFile, pollGraphTask,
  createSimulation, prepareSimulation, getPrepareStatus,
  startSimulation, getRunStatus,
} from '../../../services/simulation'
import type { SimulationState } from '../../../types/simulation'

const { Title, Text } = Typography

type StageStatus = 'wait' | 'process' | 'finish' | 'error'

interface StageState {
  status: StageStatus
  title: string
}

interface Props {
  seedText: string
  seedFiles: File[]
  goal: string
  onComplete: (state: Partial<SimulationState>) => void
  onError: (msg: string) => void
}

export default function RunSimulation({ seedText, seedFiles, goal, onComplete, onError }: Props) {
  const [stages, setStages] = useState<StageState[]>([
    { status: 'wait', title: 'Graph Building' },
    { status: 'wait', title: 'Environment Setup' },
    { status: 'wait', title: 'Simulation' },
    { status: 'wait', title: 'Report Generation' },
    { status: 'wait', title: 'Deep Interaction Ready' },
  ])
  const [logs, setLogs] = useState<string[]>(['Initializing MiroFish engine...'])
  const [error, setError] = useState<string | null>(null)

  const setStage = (i: number, status: StageStatus) =>
    setStages(s => s.map((st, idx) => idx === i ? { ...st, status } : st))

  const log = useCallback((msg: string) => {
    const ts = new Date().toLocaleTimeString('en-US', { hour12: false })
    setLogs(l => [...l, `${ts}  ${msg}`])
  }, [])

  useEffect(() => {
    let cancelled = false
    const run = async () => {
      try {
        // Stage 0: Graph Building
        setStage(0, 'process')
        log('Building knowledge graph from seed material...')

        let task = seedFiles.length > 0
          ? await buildGraphFromFile(seedFiles[0])
          : await buildGraphFromText(seedText)

        log(`Graph task started: ${task.task_id}`)

        // Poll until graph is built
        while (!cancelled && task.status !== 'completed' && task.status !== 'failed') {
          await new Promise(r => setTimeout(r, 2000))
          task = await pollGraphTask(task.task_id)
          if (task.message) log(task.message)
        }

        if (task.status === 'failed' || !task.graph_id) throw new Error('Graph build failed')

        setStage(0, 'finish')
        log(`✓ Graph built: ${task.graph_id}`)

        // Stage 1: Environment Setup
        setStage(1, 'process')
        log('Creating simulation and generating agent profiles...')

        const sim = await createSimulation(task.graph_id, goal)
        log(`Simulation created: ${sim.simulation_id}`)

        await prepareSimulation(sim.simulation_id)
        log('Preparing agent environment...')

        // Poll prepare status
        let prepStatus: any = { status: 'preparing' }
        while (!cancelled && prepStatus.status === 'preparing') {
          await new Promise(r => setTimeout(r, 3000))
          prepStatus = await getPrepareStatus(sim.simulation_id)
          if (prepStatus.message) log(prepStatus.message)
        }

        setStage(1, 'finish')
        log('✓ Environment ready')

        // Stage 2: Simulation
        setStage(2, 'process')
        log('Starting simulation run...')
        await startSimulation(sim.simulation_id)

        // Poll run status
        let runStatus = await getRunStatus(sim.simulation_id)
        while (!cancelled && runStatus.status === 'running') {
          await new Promise(r => setTimeout(r, 2000))
          runStatus = await getRunStatus(sim.simulation_id)
          if (runStatus.logs?.length) log(runStatus.logs[runStatus.logs.length - 1])
        }

        setStage(2, 'finish')
        log('✓ Simulation complete')

        // Stages 3 & 4 complete automatically
        setStage(3, 'finish')
        setStage(4, 'finish')
        log('✓ Ready for deep interaction')

        if (!cancelled) {
          onComplete({
            graphId: task.graph_id,
            graphTaskId: task.task_id,
            simulationId: sim.simulation_id,
            runStatus,
          })
        }
      } catch (e: any) {
        if (!cancelled) {
          const msg = e?.message || 'Simulation failed'
          setError(msg)
          log(`✗ Error: ${msg}`)
          onError(msg)
        }
      }
    }

    run()
    return () => { cancelled = true }
  }, [])

  const currentStage = stages.findIndex(s => s.status === 'process')
  const progress = stages.filter(s => s.status === 'finish').length / stages.length * 100

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: '32px 24px' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>Running Simulation</Title>
      <Text type="secondary" style={{ fontSize: 14 }}>
        MiroFish is building your digital world. This takes 2-10 minutes.
      </Text>

      <Progress percent={Math.round(progress)} strokeColor="#7c3aed" style={{ marginTop: 20, marginBottom: 24 }} />

      <Steps
        direction="vertical"
        size="small"
        current={currentStage}
        items={stages.map(s => ({
          title: s.title,
          status: s.status,
          icon: s.status === 'process' ? <LoadingOutlined style={{ color: '#7c3aed' }} />
            : s.status === 'finish' ? <CheckCircleOutlined style={{ color: '#22c55e' }} />
            : s.status === 'error' ? <CloseCircleOutlined style={{ color: '#ef4444' }} />
            : undefined,
        }))}
        style={{ marginBottom: 24 }}
      />

      {error && <Alert type="error" message={error} style={{ marginBottom: 16 }} />}

      <SimTerminal logs={logs} height={220} />
    </div>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/Simulation/stages/RunSimulation.tsx
git commit -m "feat: add Simulation Stage 3 — Run Simulation with live terminal"
```

---

## Task 9: Stage 4 — Results

**Files:**
- Create: `frontend/src/pages/Simulation/stages/Results.tsx`

- [ ] **Step 1: Create Results stage**

Create `frontend/src/pages/Simulation/stages/Results.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { Row, Col, Tabs, Typography, Card, Spin, Tag, Statistic, Divider } from 'antd'
import ReactMarkdown from 'react-markdown'
import KnowledgeGraph from '../components/KnowledgeGraph'
import AgentCard from '../components/AgentCard'
import AgentChat from '../components/AgentChat'
import {
  getGraphData, getProfiles, getSimulationConfig,
  generateReport, getReportBySimulation, getReportStatus,
} from '../../../services/simulation'
import type { GraphData, AgentProfile, SimConfig, Report, GraphNode } from '../../../types/simulation'

const { Title, Text } = Typography

interface Props {
  graphId: string
  simulationId: string
}

export default function Results({ graphId, simulationId }: Props) {
  const [graphData, setGraphData] = useState<GraphData | null>(null)
  const [profiles, setProfiles] = useState<AgentProfile[]>([])
  const [config, setConfig] = useState<SimConfig | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [selectedAgent, setSelectedAgent] = useState<AgentProfile | null>(null)
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      try {
        const [gd, pr, cfg] = await Promise.all([
          getGraphData(graphId),
          getProfiles(simulationId),
          getSimulationConfig(simulationId),
        ])
        setGraphData(gd)
        setProfiles(pr)
        setConfig(cfg)
        if (pr.length) setSelectedAgent(pr[0])

        // Kick off report generation
        const genRes = await generateReport(simulationId)
        // Poll report status
        let rep: any = { status: 'generating' }
        while (rep.status === 'generating' || rep.status === 'pending') {
          await new Promise(r => setTimeout(r, 3000))
          rep = await getReportStatus(genRes.task_id)
        }
        if (rep.report_id || rep.data?.report_id) {
          const reportId = rep.report_id || rep.data?.report_id
          const reportData = await getReportBySimulation(simulationId)
          setReport(reportData)
        }
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [graphId, simulationId])

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
        <Spin size="large" tip="Loading simulation results..." />
      </div>
    )
  }

  const leftTabs = [
    {
      key: 'graph',
      label: 'Knowledge Graph',
      children: graphData ? (
        <div style={{ height: 460 }}>
          <KnowledgeGraph
            data={graphData}
            selectedNodeId={selectedNode?.id}
            onNodeClick={node => setSelectedNode(node)}
          />
          {selectedNode && (
            <Card size="small" style={{ marginTop: 8, border: '1px solid #e5e7eb' }}>
              <Text strong>{selectedNode.label}</Text>
              <Tag style={{ marginLeft: 8 }}>{selectedNode.type}</Tag>
            </Card>
          )}
        </div>
      ) : <Text type="secondary">Graph data unavailable</Text>,
    },
    {
      key: 'report',
      label: 'Prediction Report',
      children: report ? (
        <div style={{ maxHeight: 500, overflowY: 'auto', padding: '0 4px' }}>
          <ReactMarkdown>{report.content}</ReactMarkdown>
        </div>
      ) : (
        <div style={{ textAlign: 'center', padding: 40 }}>
          <Spin tip="Generating prediction report..." />
        </div>
      ),
    },
  ]

  return (
    <div style={{ padding: '24px', background: '#fff', minHeight: '100%' }}>
      <Title level={3} style={{ color: '#1a1a1a', marginBottom: 4 }}>Simulation Results</Title>
      <Text type="secondary" style={{ fontSize: 13 }}>
        {profiles.length} agents simulated · {graphData?.nodes.length || 0} entities in knowledge graph
      </Text>

      {config && (
        <Row gutter={16} style={{ marginTop: 16, marginBottom: 20 }}>
          <Col span={6}><Statistic title="Simulation Hours" value={config.simulation_hours} /></Col>
          <Col span={6}><Statistic title="Total Rounds" value={config.total_rounds} /></Col>
          <Col span={6}><Statistic title="Agents" value={config.agent_count} /></Col>
          <Col span={6}><Statistic title="Round Duration" value={`${config.round_duration_minutes}min`} /></Col>
        </Row>
      )}

      <Row gutter={16}>
        <Col span={14}>
          <Tabs items={leftTabs} />
        </Col>

        <Col span={10}>
          <Card
            size="small"
            title={<Text strong style={{ fontSize: 13 }}>Generated Agents ({profiles.length})</Text>}
            style={{ marginBottom: 12, border: '1px solid #e5e7eb', maxHeight: 280, overflowY: 'auto' }}
          >
            {profiles.map(agent => (
              <AgentCard
                key={agent.uuid}
                agent={agent}
                selected={selectedAgent?.uuid === agent.uuid}
                onClick={() => setSelectedAgent(agent)}
              />
            ))}
          </Card>

          {selectedAgent && (
            <Card
              size="small"
              style={{ border: '1px solid #e5e7eb', height: 320 }}
              bodyStyle={{ padding: 0, height: '100%' }}
            >
              <AgentChat simulationId={simulationId} agent={selectedAgent} />
            </Card>
          )}
        </Col>
      </Row>
    </div>
  )
}
```

Note: `react-markdown` needs to be added to `frontend/package.json` dependencies:
```json
"react-markdown": "^9.0.1"
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/Simulation/stages/Results.tsx
git commit -m "feat: add Simulation Stage 4 — Results with graph, agents, report, chat"
```

---

## Task 10: Main Simulation page and App wiring

**Files:**
- Create: `frontend/src/pages/Simulation/index.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Create main Simulation page**

Create `frontend/src/pages/Simulation/index.tsx`:

```tsx
import { useState } from 'react'
import { Steps, Alert } from 'antd'
import { UploadOutlined, AimOutlined, ThunderboltOutlined, BarChartOutlined } from '@ant-design/icons'
import SeedUpload from './stages/SeedUpload'
import GoalInput from './stages/GoalInput'
import RunSimulation from './stages/RunSimulation'
import Results from './stages/Results'
import type { SimulationState } from '../../types/simulation'

const STEP_ICONS = [<UploadOutlined />, <AimOutlined />, <ThunderboltOutlined />, <BarChartOutlined />]
const STEP_TITLES = ['Seed Upload', 'Define Goal', 'Run Simulation', 'Results']

const initialState: SimulationState = {
  stage: 1,
  seedText: '',
  seedFiles: [],
  goal: '',
  graphTaskId: null,
  graphId: null,
  graphData: null,
  simulationId: null,
  profiles: [],
  config: null,
  runStatus: null,
  report: null,
}

export default function SimulationPage() {
  const [state, setState] = useState<SimulationState>(initialState)
  const [error, setError] = useState<string | null>(null)

  const update = (partial: Partial<SimulationState>) =>
    setState(s => ({ ...s, ...partial }))

  return (
    <div style={{ background: '#fff', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '16px 32px',
        borderBottom: '1px solid #e5e7eb',
        background: '#fff',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: 18, color: '#7c3aed' }}>Simulation</span>
            <span style={{ color: '#6b7280', fontSize: 12, marginLeft: 12 }}>
              Powered by MiroFish Swarm Intelligence
            </span>
          </div>
          <Steps
            size="small"
            current={state.stage - 1}
            items={STEP_TITLES.map((t, i) => ({ title: t, icon: STEP_ICONS[i] }))}
            style={{ maxWidth: 600 }}
          />
        </div>
      </div>

      {error && (
        <Alert
          type="error"
          message={error}
          closable
          onClose={() => setError(null)}
          style={{ margin: '12px 32px 0' }}
        />
      )}

      {/* Stage content */}
      <div style={{ flex: 1 }}>
        {state.stage === 1 && (
          <SeedUpload
            onNext={(seedText, seedFiles) => {
              update({ seedText, seedFiles, stage: 2 })
            }}
          />
        )}

        {state.stage === 2 && (
          <GoalInput
            onNext={goal => update({ goal, stage: 3 })}
            onBack={() => update({ stage: 1 })}
          />
        )}

        {state.stage === 3 && (
          <RunSimulation
            seedText={state.seedText}
            seedFiles={state.seedFiles}
            goal={state.goal}
            onComplete={partial => update({ ...partial, stage: 4 })}
            onError={msg => setError(msg)}
          />
        )}

        {state.stage === 4 && state.graphId && state.simulationId && (
          <Results
            graphId={state.graphId}
            simulationId={state.simulationId}
          />
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Add Simulation to App.tsx sidebar and routes**

Open `frontend/src/App.tsx`. 

Add import at the top:
```tsx
import SimulationPage from './pages/Simulation'
```

Add to the `pages` array (after the Intelligence entry):
```tsx
{ path: '/simulation', label: 'Simulation', icon: <ExperimentOutlined /> },
```

Add to the Routes:
```tsx
<Route path="/simulation/*" element={<SimulationPage />} />
```

Note: `ExperimentOutlined` is already imported in App.tsx. If `ApartmentOutlined` is preferred, add it to the antd icons import.

- [ ] **Step 3: Add react-markdown to package.json**

Open `frontend/package.json` and add to `"dependencies"`:
```json
"react-markdown": "^9.0.1"
```

- [ ] **Step 4: Rebuild frontend Docker image**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos
DOCKER_BUILDKIT=0 docker compose build frontend 2>&1 | tail -5
docker compose up -d --force-recreate frontend
sleep 8
curl -s http://127.0.0.1:3001 | head -3
```

Expected: `<!DOCTYPE html>` returned, no build errors.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/pages/Simulation/ frontend/src/App.tsx frontend/package.json
git commit -m "feat: add Simulation page with 4-stage wizard and sidebar entry"
```

---

## Task 11: Start MiroFish and smoke test

**Files:** None (runtime verification only)

- [ ] **Step 1: Start mirofish service**

```bash
cd /Volumes/G\ \(\ BLUE\ \)/quantos
docker compose up -d mirofish
sleep 10
docker compose logs mirofish --tail=15
```

Expected: MiroFish Flask/FastAPI backend running, no fatal errors.

- [ ] **Step 2: Verify MiroFish health via QuantOS proxy**

```bash
curl -s http://localhost:8000/api/v1/simulation/list | python3 -m json.tool
```

Expected: `{"success": true, "data": []}` or similar JSON response (not a 502).

- [ ] **Step 3: Open browser and verify Simulation page loads**

Navigate to `http://localhost:3001` in your browser. Confirm:
- "Simulation" appears in the left sidebar
- Clicking it loads a white-background page
- The 4-step wizard header is visible
- Stage 1 (Seed Upload) is shown with paste/upload tabs

- [ ] **Step 4: Commit**

```bash
git add docker-compose.yml
git commit -m "feat: complete MiroFish Simulation integration — end to end"
```

---

## Spec Coverage Check

| Spec requirement | Task |
|---|---|
| MiroFish in `engines/mirofish/` as Docker service | Task 1 |
| QuantOS backend proxy under `/api/v1/simulation/*` | Tasks 2–3 |
| JWT auth handled centrally (proxy, no direct port 5001 calls) | Task 3 |
| Sidebar entry "Simulation" after Intelligence | Task 10 |
| Route `/simulation` | Task 10 |
| White background page | Task 10 |
| Stage 1: Seed Upload (paste, file, live data shortcut) | Task 6 |
| Stage 2: Goal input + template chips | Task 7 |
| Stage 3: Progress + live terminal | Task 8 |
| Stage 4: Knowledge graph (force-directed, color-coded) | Task 9 |
| Stage 4: Agent persona cards | Task 9 |
| Stage 4: Simulation config stats | Task 9 |
| Stage 4: Prediction report (markdown) | Task 9 |
| Stage 4: Agent chat interface | Tasks 5, 9 |
| MiroFish env vars in .env/.env.example | Task 1 |
| react-force-graph for knowledge graph viz | Tasks 4, 10 |
