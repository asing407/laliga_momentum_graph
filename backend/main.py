from fastapi import FastAPI

from routers import league
from routers import matches
from routers import momentum
from routers import teams
from routers import match_momentum
from fastapi.middleware.cors import CORSMiddleware
from routers import match_statistics
from routers import event_timeline
import os

app = FastAPI(
    title="Football Analytics API",
    version="1.0",
    description="StatsBomb Medallion Architecture Backend"
)



allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(league.router)
app.include_router(teams.router)
app.include_router(matches.router)
app.include_router(momentum.router)
app.include_router(match_momentum.router)
app.include_router(match_statistics.router)
app.include_router(event_timeline.router)


@app.get("/")
def home():
    return {
        "message": "Football Analytics API",
        "status": "running"
    }