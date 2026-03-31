from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from database import db

from routes.auth_routes import router as auth_router
from routes.animals import router as animals_router
from routes.events import router as events_router
from routes.disease_cases import router as disease_cases_router
from routes.references import router as references_router
from routes.dashboard import router as dashboard_router
from routes.farms_sites_users import router as farms_router
from seed import seed_demo_data

app = FastAPI(title="VetControl API", version="1.0.0")

# CORS
frontend_url = os.environ.get("FRONTEND_URL", "http://localhost:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://localhost:3000", "https://dev-project-56.preview.emergentagent.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth_router)
app.include_router(animals_router)
app.include_router(events_router)
app.include_router(disease_cases_router)
app.include_router(references_router)
app.include_router(dashboard_router)
app.include_router(farms_router)

@app.get("/api")
async def root():
    return {"message": "VetControl API v1.0"}

@app.on_event("startup")
async def startup():
    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.animals.create_index([("number", 1)])
    await db.animals.create_index([("tag", 1)])
    await db.animals.create_index([("farm_id", 1), ("status", 1)])
    await db.events.create_index([("animal_id", 1), ("date", -1)])
    await db.events.create_index([("farm_id", 1), ("type", 1), ("date", -1)])
    await db.disease_cases.create_index([("farm_id", 1), ("status", 1)])
    await db.alerts.create_index([("farm_id", 1), ("acknowledged", 1)])
    await db.login_attempts.create_index("identifier")
    
    # Seed demo data
    await seed_demo_data()

@app.on_event("shutdown")
async def shutdown():
    from database import client
    client.close()

# Logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
