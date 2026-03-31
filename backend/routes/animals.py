from fastapi import APIRouter, HTTPException, Request, Query
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
from database import db
from auth import get_current_user
import math

router = APIRouter(prefix="/api/animals", tags=["animals"])

class AnimalCreate(BaseModel):
    number: str
    tag: Optional[str] = None
    birth_date: Optional[str] = None
    sex: str = "female"
    breed: Optional[str] = None
    status: str = "active"
    site_id: Optional[str] = None
    group_id: Optional[str] = None
    farm_id: Optional[str] = None

class AnimalUpdate(BaseModel):
    number: Optional[str] = None
    tag: Optional[str] = None
    birth_date: Optional[str] = None
    sex: Optional[str] = None
    breed: Optional[str] = None
    status: Optional[str] = None
    site_id: Optional[str] = None
    group_id: Optional[str] = None

def serialize_animal(a):
    a["id"] = str(a.pop("_id"))
    return a

@router.get("")
async def list_animals(
    request: Request,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    search: Optional[str] = None,
    status: Optional[str] = None,
    site_id: Optional[str] = None,
    group_id: Optional[str] = None,
    sex: Optional[str] = None,
    breed: Optional[str] = None
):
    user = await get_current_user(request)
    query = {}
    if user.get("farm_id"):
        query["farm_id"] = user["farm_id"]
    if search:
        query["$or"] = [
            {"number": {"$regex": search, "$options": "i"}},
            {"tag": {"$regex": search, "$options": "i"}},
            {"breed": {"$regex": search, "$options": "i"}}
        ]
    if status:
        query["status"] = status
    if site_id:
        query["site_id"] = site_id
    if group_id:
        query["group_id"] = group_id
    if sex:
        query["sex"] = sex
    if breed:
        query["breed"] = breed
    
    total = await db.animals.count_documents(query)
    skip = (page - 1) * limit
    cursor = db.animals.find(query).sort("number", 1).skip(skip).limit(limit)
    animals = []
    async for a in cursor:
        animals.append(serialize_animal(a))
    
    return {
        "items": animals,
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total > 0 else 1
    }

@router.get("/{animal_id}")
async def get_animal(animal_id: str, request: Request):
    user = await get_current_user(request)
    animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
    if not animal:
        raise HTTPException(status_code=404, detail="Животное не найдено")
    return serialize_animal(animal)

@router.get("/{animal_id}/events")
async def get_animal_events(animal_id: str, request: Request):
    user = await get_current_user(request)
    events = []
    async for e in db.events.find({"animal_id": animal_id}).sort("date", -1):
        e["id"] = str(e.pop("_id"))
        events.append(e)
    return events

@router.get("/{animal_id}/disease-cases")
async def get_animal_disease_cases(animal_id: str, request: Request):
    user = await get_current_user(request)
    cases = []
    async for c in db.disease_cases.find({"animal_id": animal_id}).sort("date_detected", -1):
        c["id"] = str(c.pop("_id"))
        cases.append(c)
    return cases

@router.post("")
async def create_animal(data: AnimalCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet", "vet_specialist"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    doc = data.model_dump()
    doc["farm_id"] = data.farm_id or user.get("farm_id", "")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    doc["created_by"] = user["_id"]
    
    result = await db.animals.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.put("/{animal_id}")
async def update_animal(animal_id: str, data: AnimalUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet", "vet_specialist"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Нет данных для обновления")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.animals.update_one({"_id": ObjectId(animal_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Животное не найдено")
    
    animal = await db.animals.find_one({"_id": ObjectId(animal_id)})
    return serialize_animal(animal)

@router.delete("/{animal_id}")
async def archive_animal(animal_id: str, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    result = await db.animals.update_one(
        {"_id": ObjectId(animal_id)},
        {"$set": {"status": "archived", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Животное не найдено")
    return {"message": "Животное архивировано"}
