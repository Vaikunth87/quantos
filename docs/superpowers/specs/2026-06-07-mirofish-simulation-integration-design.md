# MiroFish Simulation Integration Design

**Date:** 2026-06-07  
**Status:** Approved  
**Scope:** Integrate MiroFish swarm intelligence prediction engine into QuantOS as a native "Simulation" module

---

## Overview

MiroFish (https://github.com/666ghj/MiroFish) is a multi-agent swarm intelligence prediction engine. It takes seed materials (news, reports, market data) and simulates thousands of agents with independent personalities to produce prediction reports, knowledge graphs, and an interactive agent chat interface.

It is integrated into QuantOS as an embedded Docker service, exposed through QuantOS's backend proxy, and rendered natively in QuantOS's React frontend as a new **Simulation** sidebar page.

---

## Architecture

### New Docker Service
MiroFish is cloned into `engines/mirofish/` and added to `docker-compose.yml` as a service named `mirofish`, running its FastAPI backend on port 5001. It connects to QuantOS's existing Redis instance.

### Backend Proxy
A new QuantOS service layer at `backend/app/services/mirofish/client.py` wraps all HTTP calls to MiroFish's API on port 5001. A new API router at `backend/app/api/v1/simulation.py` exposes these as `/api/v1/simulation/*` endpoints. The frontend only ever talks to the QuantOS backend — no direct calls to port 5001, no CORS issues, auth handled centrally via QuantOS JWT.

### Frontend
A new `Simulation` page is added to the QuantOS React frontend sidebar. It is the **only white-background page** in QuantOS (all other pages use the dark `#0a0a0a` theme), giving it a distinct "analysis workspace" feel that matches MiroFish's original aesthetic.

---

## Sidebar Entry

- Label: **Simulation**
- Icon: `ExperimentOutlined` or `ApartmentOutlined`
- Position: After Intelligence in the sidebar nav
- Route: `/simulation`

---

## The 4-Stage Simulation Flow

The Simulation page is a step-by-step wizard. Each stage is clearly indicated with a step indicator at the top.

### Stage 1 — Seed Upload
- Drag-and-drop or paste area for seed materials (PDF, plain text, news articles, reports)
- "Use Live Data" shortcut button that auto-pulls from QuantOS's existing News feed and OHLCV data as seed input
- File type support: `.txt`, `.pdf`, `.md`, plain text paste

### Stage 2 — Goal Input
- Free-text area: user describes prediction goal in natural language (e.g. "Will BTC break $100k in the next 30 days?")
- Quick-start template chips for common trading scenarios:
  - Price trajectory prediction
  - Sentiment shift analysis
  - Macro impact assessment
  - Regulatory event impact

### Stage 3 — Run Simulation
- Full-screen progress view showing MiroFish's 5 internal stages in real-time:
  1. Graph Building
  2. Environment Setup
  3. Simulation
  4. Report Generation
  5. Deep Interaction Ready
- Live system dashboard terminal (black terminal panel at bottom, matching MiroFish's UI)
- Progress via polling (`GET /api/v1/simulation/{id}/status`) every 2 seconds

### Stage 4 — Results
- **Knowledge graph panel** (left, ~60% width): Interactive force-directed graph showing entities, companies, people, organizations color-coded by type. Built using a React graph visualization library (react-force-graph or similar).
- **Agent panel** (right, ~40% width): Generated agent persona cards with name, role, interests, and behavioral tags
- **Simulation config summary**: Rounds, time scale, activity rates per hour (peak/work/free/off-peak)
- **Prediction report**: Rendered markdown report below the graph
- **Agent chat**: Chat interface to converse with any simulated agent
- **Past simulations list**: Left sidebar listing previous simulation runs for recall

---

## Data Flow

```
User uploads seed (PDF / text / paste / live QuantOS data)
        ↓
POST /api/v1/simulation/create
        ↓
QuantOS backend → MiroFish API POST /api/graph/build
        ↓
MiroFish builds GraphRAG → returns graph JSON + entity list
        ↓
QuantOS frontend renders interactive knowledge graph
        ↓
MiroFish generates agent personas + simulation config
        ↓
QuantOS renders agent cards + config panel
        ↓
POST /api/v1/simulation/{id}/run
        ↓
QuantOS polls GET /api/v1/simulation/{id}/status every 2s
        ↓
Live terminal dashboard updated in real-time
        ↓
On completion: GET /api/v1/simulation/{id}/report
        ↓
Rendered: report markdown + agent chat interface
```

---

## Environment Variables

The following are added to `.env` and `.env.example`:

```env
# MiroFish Simulation Engine
MIROFISH_ENABLED=true
MIROFISH_LLM_API_KEY=          # OpenAI-compatible LLM API key
MIROFISH_LLM_BASE_URL=         # e.g. https://dashscope.aliyuncs.com/compatible-mode/v1
MIROFISH_LLM_MODEL_NAME=       # e.g. qwen-plus
MIROFISH_ZEP_API_KEY=          # Optional: Zep Cloud for agent memory
```

---

## New Files

| Path | Purpose |
|------|---------|
| `engines/mirofish/` | MiroFish repo (git submodule or clone) |
| `backend/app/api/v1/simulation.py` | QuantOS API router proxying MiroFish |
| `backend/app/services/mirofish/client.py` | HTTP client for MiroFish API |
| `frontend/src/pages/Simulation/index.tsx` | Main Simulation page |
| `frontend/src/pages/Simulation/stages/SeedUpload.tsx` | Stage 1 |
| `frontend/src/pages/Simulation/stages/GoalInput.tsx` | Stage 2 |
| `frontend/src/pages/Simulation/stages/RunSimulation.tsx` | Stage 3 |
| `frontend/src/pages/Simulation/stages/Results.tsx` | Stage 4 |
| `frontend/src/pages/Simulation/components/KnowledgeGraph.tsx` | Force-directed graph |
| `frontend/src/pages/Simulation/components/AgentCard.tsx` | Agent persona card |
| `frontend/src/pages/Simulation/components/SimTerminal.tsx` | Live terminal dashboard |
| `frontend/src/pages/Simulation/components/AgentChat.tsx` | Agent chat interface |

---

## Modified Files

| Path | Change |
|------|--------|
| `docker-compose.yml` | Add `mirofish` service |
| `.env` / `.env.example` | Add MiroFish env vars |
| `backend/app/main.py` | Register simulation router |
| `backend/app/models/__init__.py` | Add SimulationRun model if needed |
| `frontend/src/App.tsx` | Add `/simulation` route and sidebar entry |

---

## Visual Design

- **Background**: White (`#ffffff`) — unique among QuantOS pages
- **Text**: Dark (`#1a1a1a`)
- **Accent**: QuantOS purple (`#7c3aed`) for buttons, active states, step indicators
- **Knowledge graph**: White canvas, colored nodes per entity type, red/grey edges (matching MiroFish's original aesthetic)
- **Terminal**: Black background (`#0a0a0a`), green/white monospace text
- **Agent cards**: White cards with light grey border, purple accent tags

---

## Out of Scope

- Scheduling/recurring simulations (future feature)
- MiroFish frontend (Vue app) — not used, QuantOS builds native React UI
- Multi-user simulation sharing
- Real-time collaborative editing of seed materials
