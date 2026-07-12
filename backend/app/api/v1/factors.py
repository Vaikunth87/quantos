from fastapi import APIRouter, Depends
from app.core.dependencies import get_current_user
router = APIRouter()
@router.get('/')
async def list(current_user=Depends(get_current_user)):
    return {'items': []}
