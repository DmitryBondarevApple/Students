from fastapi import APIRouter, HTTPException, Request, Query
from pydantic import BaseModel
from typing import Optional, List, Dict, Any
from datetime import datetime, timezone
from bson import ObjectId
from database import db
from auth import get_current_user
import math

router = APIRouter(prefix="/api/events", tags=["events"])

class EventCreate(BaseModel):
    type: str  # vaccination, treatment, inspection, prevention, mortality
    animal_id: Optional[str] = None
    group_id: Optional[str] = None
    site_id: Optional[str] = None
    farm_id: Optional[str] = None
    date: str
    comment: Optional[str] = None
    status: str = "completed"
    details: Optional[Dict[str, Any]] = None

class EventUpdate(BaseModel):
    type: Optional[str] = None
    date: Optional[str] = None
    comment: Optional[str] = None
    status: Optional[str] = None
    details: Optional[Dict[str, Any]] = None

def serialize_event(e):
    e["id"] = str(e.pop("_id"))
    return e

@router.get("")
async def list_events(
    request: Request,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    type: Optional[str] = None,
    site_id: Optional[str] = None,
    animal_id: Optional[str] = None,
    status: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    search: Optional[str] = None
):
    user = await get_current_user(request)
    query = {}
    if user.get("farm_id"):
        query["farm_id"] = user["farm_id"]
    if type:
        query["type"] = type
    if site_id:
        query["site_id"] = site_id
    if animal_id:
        query["animal_id"] = animal_id
    if status:
        query["status"] = status
    if date_from:
        query.setdefault("date", {})["$gte"] = date_from
    if date_to:
        query.setdefault("date", {})["$lte"] = date_to
    if search:
        query["$or"] = [
            {"comment": {"$regex": search, "$options": "i"}},
            {"animal_number": {"$regex": search, "$options": "i"}}
        ]
    
    total = await db.events.count_documents(query)
    skip = (page - 1) * limit
    events = []
    async for e in db.events.find(query).sort("date", -1).skip(skip).limit(limit):
        events.append(serialize_event(e))
    
    return {
        "items": events,
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total > 0 else 1
    }

@router.get("/{event_id}")
async def get_event(event_id: str, request: Request):
    user = await get_current_user(request)
    event = await db.events.find_one({"_id": ObjectId(event_id)})
    if not event:
        raise HTTPException(status_code=404, detail="Событие не найдено")
    return serialize_event(event)

@router.post("")
async def create_event(data: EventCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet", "vet_specialist"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    doc = data.model_dump()
    doc["farm_id"] = data.farm_id or user.get("farm_id", "")
    doc["performer_id"] = user["_id"]
    doc["performer_name"] = user.get("name", "")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    
    # Enrich with animal info
    if data.animal_id:
        animal = await db.animals.find_one({"_id": ObjectId(data.animal_id)})
        if animal:
            doc["animal_number"] = animal.get("number", "")
            doc["animal_tag"] = animal.get("tag", "")
    
    result = await db.events.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    
    # Log to audit
    await db.audit_log.insert_one({
        "user_id": user["_id"],
        "user_name": user.get("name", ""),
        "action": "create_event",
        "entity_type": "event",
        "entity_id": doc["id"],
        "details": {"type": data.type},
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return doc

@router.put("/{event_id}")
async def update_event(event_id: str, data: EventUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet", "vet_specialist"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Нет данных для обновления")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.events.update_one({"_id": ObjectId(event_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Событие не найдено")
    
    event = await db.events.find_one({"_id": ObjectId(event_id)})
    return serialize_event(event)

@router.delete("/{event_id}")
async def delete_event(event_id: str, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    result = await db.events.update_one(
        {"_id": ObjectId(event_id)},
        {"$set": {"status": "deleted", "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Событие не найдено")
    return {"message": "Событие удалено"}
