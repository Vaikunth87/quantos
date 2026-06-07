import logging
from typing import Any
from fastapi import APIRouter, HTTPException, UploadFile, File
from pydantic import BaseModel

from app.services.mirofish import client as mf

logger = logging.getLogger(__name__)
router = APIRouter()


class BuildGraphRequest(BaseModel):
    text: str = ""
    project_id: str | None = None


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


class ReportStatusRequest(BaseModel):
    task_id: str


# ── Graph ──────────────────────────────────────────────────────

@router.post("/graph/build")
async def build_graph(req: BuildGraphRequest) -> Any:
    try:
        return await mf.build_graph(files_content=[{"text": req.text}], project_id=req.project_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB


@router.post("/graph/build/upload")
async def build_graph_upload(file: UploadFile = File(...)) -> Any:
    try:
        content = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(content) > MAX_UPLOAD_BYTES:
            raise HTTPException(status_code=413, detail="File too large (max 5 MB)")
        import os
        safe_filename = os.path.basename(file.filename or "upload.txt")
        text = content.decode("utf-8", errors="replace")
        return await mf.build_graph(files_content=[{"text": text, "filename": safe_filename}])
    except HTTPException:
        raise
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


@router.post("/interview")
async def interview_agent(req: InterviewRequest) -> Any:
    try:
        return await mf.interview_agent(req.simulation_id, req.agent_id, req.prompt)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/report/generate")
async def generate_report(req: SimulationIdRequest) -> Any:
    try:
        return await mf.generate_report(req.simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/report/generate/status")
async def get_report_status(req: ReportStatusRequest) -> Any:
    try:
        return await mf.get_report_status(req.task_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


@router.post("/report/chat")
async def chat_with_report(req: ReportChatRequest) -> Any:
    try:
        return await mf.chat_with_report(req.report_id, req.message)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


# These GET routes must come after specific POST routes to avoid path conflicts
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


@router.get("/{simulation_id}/run-status")
async def get_run_status(simulation_id: str) -> Any:
    try:
        return await mf.get_run_status(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))


# Catch-all GET must be last to avoid shadowing specific routes above
@router.get("/{simulation_id}")
async def get_simulation(simulation_id: str) -> Any:
    try:
        return await mf.get_simulation(simulation_id)
    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
