from fastapi import APIRouter
from .users import router as users_router
from .meals import router as meals_router
from .manifest import router as manifest_router
from .stats import router as stats_router

api_router = APIRouter()

api_router.include_router(users_router, prefix="/users", tags=["users"])
api_router.include_router(meals_router, prefix="/meals", tags=["meals"])
api_router.include_router(manifest_router, prefix="/manifest", tags=["manifest"])
api_router.include_router(stats_router, prefix="/stats", tags=["stats"])
