from fastapi import APIRouter, HTTPException, Request, Query
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
from database import db
from auth import get_current_user

router = APIRouter(prefix="/api/references", tags=["references"])

class ReferenceCreate(BaseModel):
    type: str  # disease, symptom, vaccine, drug, event_type, exit_reason, breed
    name: str
    description: Optional[str] = None
    farm_id: Optional[str] = None

class ReferenceUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    active: Optional[bool] = None

def serialize_ref(r):
    r["id"] = str(r.pop("_id"))
    return r

@router.get("")
async def list_references(
    request: Request,
    type: Optional[str] = None,
    active: Optional[bool] = None,
    search: Optional[str] = None
):
    user = await get_current_user(request)
    query = {}
    if type:
        query["type"] = type
    if active is not None:
        query["active"] = active
    if search:
        query["name"] = {"$regex": search, "$options": "i"}
    
    refs = []
    async for r in db.references.find(query).sort("name", 1):
        refs.append(serialize_ref(r))
    return refs

@router.post("")
async def create_reference(data: ReferenceCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    doc = data.model_dump()
    doc["active"] = True
    doc["farm_id"] = data.farm_id or user.get("farm_id", "")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    
    result = await db.references.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    return doc

@router.put("/{ref_id}")
async def update_reference(ref_id: str, data: ReferenceUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    try:
        oid = ObjectId(ref_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Нет данных")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    result = await db.references.update_one({"_id": oid}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    
    ref = await db.references.find_one({"_id": oid})
    return serialize_ref(ref)

@router.delete("/{ref_id}")
async def delete_reference(ref_id: str, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    try:
        oid = ObjectId(ref_id)
    except Exception:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    
    result = await db.references.delete_one({"_id": oid})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    return {"message": "Запись удалена"}
