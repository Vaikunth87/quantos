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
    payload = {"files": files_content}
    if project_id:
        payload["project_id"] = project_id
    return await _post("/api/graph/build", json=payload)


async def get_graph_task(task_id: str) -> dict:
    return await _get(f"/api/graph/task/{task_id}")


async def get_graph_data(graph_id: str) -> dict:
    return await _get(f"/api/graph/data/{graph_id}")


async def list_projects() -> dict:
    return await _get("/api/graph/project/list")


async def delete_project(project_id: str) -> dict:
    return await _delete(f"/api/graph/project/{project_id}")


# ── Simulation ─────────────────────────────────────────────────

async def create_simulation(graph_id: str, goal: str) -> dict:
    return await _post("/api/simulation/create", json={"graph_id": graph_id, "goal": goal})


async def prepare_simulation(simulation_id: str) -> dict:
    return await _post("/api/simulation/prepare", json={"simulation_id": simulation_id})


async def get_prepare_status(simulation_id: str) -> dict:
    return await _post("/api/simulation/prepare/status", json={"simulation_id": simulation_id})


async def get_simulation(simulation_id: str) -> dict:
    return await _get(f"/api/simulation/{simulation_id}")


async def list_simulations() -> dict:
    return await _get("/api/simulation/list")


async def get_profiles(simulation_id: str) -> dict:
    return await _get(f"/api/simulation/{simulation_id}/profiles")


async def get_simulation_config(simulation_id: str) -> dict:
    return await _get(f"/api/simulation/{simulation_id}/config")


async def start_simulation(simulation_id: str) -> dict:
    return await _post("/api/simulation/start", json={"simulation_id": simulation_id})


async def stop_simulation(simulation_id: str) -> dict:
    return await _post("/api/simulation/stop", json={"simulation_id": simulation_id})


async def get_run_status(simulation_id: str) -> dict:
    return await _get(f"/api/simulation/{simulation_id}/run-status")


async def interview_agent(simulation_id: str, agent_id: str, prompt: str) -> dict:
    return await _post("/api/simulation/interview", json={
        "simulation_id": simulation_id,
        "agent_id": agent_id,
        "prompt": prompt,
    })


# ── Report ─────────────────────────────────────────────────────

async def generate_report(simulation_id: str) -> dict:
    return await _post("/api/report/generate", json={"simulation_id": simulation_id})


async def get_report_status(task_id: str) -> dict:
    return await _post("/api/report/generate/status", json={"task_id": task_id})


async def get_report(report_id: str) -> dict:
    return await _get(f"/api/report/{report_id}")


async def get_report_by_simulation(simulation_id: str) -> dict:
    return await _get(f"/api/report/by-simulation/{simulation_id}")


async def chat_with_report(report_id: str, message: str) -> dict:
    return await _post("/api/report/chat", json={"report_id": report_id, "message": message})
