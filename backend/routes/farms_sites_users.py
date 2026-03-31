from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
from database import db
from auth import get_current_user, hash_password

router = APIRouter(prefix="/api", tags=["farms-sites-users"])

# === FARMS ===
class FarmCreate(BaseModel):
    name: str
    address: Optional[str] = None
    description: Optional[str] = None

class FarmUpdate(BaseModel):
    name: Optional[str] = None
    address: Optional[str] = None
    description: Optional[str] = None

@router.get("/farms")
async def list_farms(request: Request):
    user = await get_current_user(request)
    farms = []
    async for f in db.farms.find().sort("name", 1):
        f["id"] = str(f.pop("_id"))
        farms.append(f)
    return farms

@router.post("/farms")
async def create_farm(data: FarmCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    doc = data.model_dump()
    doc["status"] = "active"
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.farms.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.put("/farms/{farm_id}")
async def update_farm(farm_id: str, data: FarmUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.farms.update_one({"_id": ObjectId(farm_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Хозяйство не найдено")
    farm = await db.farms.find_one({"_id": ObjectId(farm_id)})
    farm["id"] = str(farm.pop("_id"))
    return farm

# === SITES ===
class SiteCreate(BaseModel):
    farm_id: str
    name: str
    type: str = "site"  # site, farm, building, section
    parent_id: Optional[str] = None
    description: Optional[str] = None

class SiteUpdate(BaseModel):
    name: Optional[str] = None
    type: Optional[str] = None
    description: Optional[str] = None

@router.get("/sites")
async def list_sites(request: Request, farm_id: Optional[str] = None):
    user = await get_current_user(request)
    query = {}
    if farm_id:
        query["farm_id"] = farm_id
    elif user.get("farm_id"):
        query["farm_id"] = user["farm_id"]
    
    sites = []
    async for s in db.sites.find(query).sort("name", 1):
        s["id"] = str(s.pop("_id"))
        sites.append(s)
    return sites

@router.post("/sites")
async def create_site(data: SiteCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    doc = data.model_dump()
    doc["status"] = "active"
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.sites.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.put("/sites/{site_id}")
async def update_site(site_id: str, data: SiteUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.sites.update_one({"_id": ObjectId(site_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Площадка не найдена")
    site = await db.sites.find_one({"_id": ObjectId(site_id)})
    site["id"] = str(site.pop("_id"))
    return site

# === ANIMAL GROUPS ===
class GroupCreate(BaseModel):
    farm_id: str
    site_id: Optional[str] = None
    name: str
    description: Optional[str] = None

@router.get("/animal-groups")
async def list_groups(request: Request, farm_id: Optional[str] = None, site_id: Optional[str] = None):
    user = await get_current_user(request)
    query = {}
    if farm_id:
        query["farm_id"] = farm_id
    if site_id:
        query["site_id"] = site_id
    
    groups = []
    async for g in db.animal_groups.find(query).sort("name", 1):
        g["id"] = str(g.pop("_id"))
        groups.append(g)
    return groups

@router.post("/animal-groups")
async def create_group(data: GroupCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    doc = data.model_dump()
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.animal_groups.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

# === USERS ===
class UserCreate(BaseModel):
    email: str
    password: str
    name: str
    role: str = "vet_specialist"
    farm_id: Optional[str] = None
    sites: List[str] = []

class UserUpdate(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    farm_id: Optional[str] = None
    sites: Optional[List[str]] = None
    active: Optional[bool] = None

@router.get("/users")
async def list_users(request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin",):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    users = []
    async for u in db.users.find({}, {"password_hash": 0}):
        u["id"] = str(u.pop("_id"))
        users.append(u)
    return users

@router.post("/users")
async def create_user(data: UserCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    existing = await db.users.find_one({"email": data.email.lower()})
    if existing:
        raise HTTPException(status_code=400, detail="Пользователь с таким email уже существует")
    
    doc = {
        "email": data.email.lower(),
        "password_hash": hash_password(data.password),
        "name": data.name,
        "role": data.role,
        "farm_id": data.farm_id or "",
        "sites": data.sites,
        "active": True,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    result = await db.users.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return doc

@router.put("/users/{user_id}")
async def update_user(user_id: str, data: UserUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Нет данных")
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.users.update_one({"_id": ObjectId(user_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Пользователь не найден")
    
    u = await db.users.find_one({"_id": ObjectId(user_id)}, {"password_hash": 0})
    u["id"] = str(u.pop("_id"))
    return u

# === ALERTS ===
@router.get("/alerts")
async def list_alerts(request: Request, acknowledged: Optional[bool] = None):
    user = await get_current_user(request)
    query = {}
    if user.get("farm_id"):
        query["farm_id"] = user["farm_id"]
    if acknowledged is not None:
        query["acknowledged"] = acknowledged
    
    alerts = []
    async for a in db.alerts.find(query).sort("created_at", -1).limit(50):
        a["id"] = str(a.pop("_id"))
        alerts.append(a)
    return alerts

@router.put("/alerts/{alert_id}/acknowledge")
async def acknowledge_alert(alert_id: str, request: Request):
    user = await get_current_user(request)
    result = await db.alerts.update_one(
        {"_id": ObjectId(alert_id)},
        {"$set": {"acknowledged": True, "acknowledged_by": user["_id"], "acknowledged_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Предупреждение не найдено")
    return {"message": "Подтверждено"}
