from fastapi import APIRouter
import httpx

router = APIRouter(prefix="/location", tags=["location"])

@router.get("/search")
async def search_location(q: str):
    async with httpx.AsyncClient() as client:
        res = await client.get(
            "https://nominatim.openstreetmap.org/search",
            params={"q": q, "format": "json", "limit": 5},
            headers={"User-Agent": "ComplaintApp/1.0"}
        )
    return res.json()