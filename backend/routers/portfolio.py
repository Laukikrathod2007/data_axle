from fastapi import APIRouter
from typing import Dict, Any
from backend.services.portfolio_service import assemble_portfolio
from backend.sample_data import SAMPLE_PROFILE

router = APIRouter(prefix="/api/portfolio", tags=["Portfolio"])

@router.get("/{username}")
async def get_portfolio(username: str) -> Dict[str, Any]:
    # In a real app we'd fetch profile based on username, here we use sample
    return assemble_portfolio(SAMPLE_PROFILE)

@router.get("/qr/{username}")
async def get_portfolio_qr(username: str):
    # Dummy endpoint for QR code string
    return {"qr_url": f"https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://talent-iq.com/portfolio/{username}"}
