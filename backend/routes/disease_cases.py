from fastapi import APIRouter, HTTPException, Request, Query
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime, timezone
from bson import ObjectId
from database import db
from auth import get_current_user
import math

router = APIRouter(prefix="/api/disease-cases", tags=["disease-cases"])

class DiseaseCaseCreate(BaseModel):
    animal_id: Optional[str] = None
    group_id: Optional[str] = None
    site_id: Optional[str] = None
    farm_id: Optional[str] = None
    disease: Optional[str] = None
    symptoms: List[str] = []
    severity: str = "medium"  # low, medium, high
    status: str = "suspected"  # suspected, confirmed, closed
    date_detected: str = ""
    comment: Optional[str] = None

class DiseaseCaseUpdate(BaseModel):
    disease: Optional[str] = None
    symptoms: Optional[List[str]] = None
    severity: Optional[str] = None
    status: Optional[str] = None
    comment: Optional[str] = None
    resolution: Optional[str] = None

def serialize_case(c):
    c["id"] = str(c.pop("_id"))
    return c

@router.get("")
async def list_disease_cases(
    request: Request,
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = None,
    severity: Optional[str] = None,
    site_id: Optional[str] = None,
    search: Optional[str] = None
):
    user = await get_current_user(request)
    query = {}
    if user.get("farm_id"):
        query["farm_id"] = user["farm_id"]
    if status:
        query["status"] = status
    if severity:
        query["severity"] = severity
    if site_id:
        query["site_id"] = site_id
    if search:
        query["$or"] = [
            {"disease": {"$regex": search, "$options": "i"}},
            {"animal_number": {"$regex": search, "$options": "i"}},
            {"comment": {"$regex": search, "$options": "i"}}
        ]
    
    total = await db.disease_cases.count_documents(query)
    skip = (page - 1) * limit
    cases = []
    async for c in db.disease_cases.find(query).sort("date_detected", -1).skip(skip).limit(limit):
        cases.append(serialize_case(c))
    
    return {
        "items": cases,
        "total": total,
        "page": page,
        "pages": math.ceil(total / limit) if total > 0 else 1
    }

@router.get("/{case_id}")
async def get_disease_case(case_id: str, request: Request):
    user = await get_current_user(request)
    case = await db.disease_cases.find_one({"_id": ObjectId(case_id)})
    if not case:
        raise HTTPException(status_code=404, detail="Случай не найден")
    
    # Get related events
    events = []
    if case.get("animal_id"):
        async for e in db.events.find({"animal_id": case["animal_id"], "type": {"$in": ["treatment", "inspection"]}}).sort("date", -1).limit(10):
            e["id"] = str(e.pop("_id"))
            events.append(e)
    
    result = serialize_case(case)
    result["related_events"] = events
    return result

@router.post("")
async def create_disease_case(data: DiseaseCaseCreate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet", "vet_specialist"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    doc = data.model_dump()
    doc["farm_id"] = data.farm_id or user.get("farm_id", "")
    doc["created_by"] = user["_id"]
    doc["created_by_name"] = user.get("name", "")
    doc["created_at"] = datetime.now(timezone.utc).isoformat()
    
    if data.animal_id:
        animal = await db.animals.find_one({"_id": ObjectId(data.animal_id)})
        if animal:
            doc["animal_number"] = animal.get("number", "")
            doc["animal_tag"] = animal.get("tag", "")
            # Update animal status if severe
            if data.severity in ("medium", "high"):
                await db.animals.update_one(
                    {"_id": ObjectId(data.animal_id)},
                    {"$set": {"status": "sick"}}
                )
    
    result = await db.disease_cases.insert_one(doc)
    doc["id"] = str(result.inserted_id)
    doc.pop("_id", None)
    
    # Create alert for high severity
    if data.severity == "high":
        await db.alerts.insert_one({
            "type": "disease_high_severity",
            "level": "high",
            "message": f"Обнаружен случай высокой тяжести: {data.disease or 'не указано'}",
            "reason": "Высокая тяжесть заболевания",
            "object_type": "disease_case",
            "object_id": doc["id"],
            "farm_id": doc["farm_id"],
            "acknowledged": False,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    return doc

@router.put("/{case_id}")
async def update_disease_case(case_id: str, data: DiseaseCaseUpdate, request: Request):
    user = await get_current_user(request)
    if user["role"] not in ("admin", "chief_vet"):
        raise HTTPException(status_code=403, detail="Недостаточно прав")
    
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="Нет данных для обновления")
    
    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()
    
    # If closing case, update animal status
    if data.status == "closed":
        case = await db.disease_cases.find_one({"_id": ObjectId(case_id)})
        if case and case.get("animal_id"):
            other_open = await db.disease_cases.count_documents({
                "animal_id": case["animal_id"],
                "status": {"$ne": "closed"},
                "_id": {"$ne": ObjectId(case_id)}
            })
            if other_open == 0:
                await db.animals.update_one(
                    {"_id": ObjectId(case["animal_id"])},
                    {"$set": {"status": "active"}}
                )
    
    result = await db.disease_cases.update_one({"_id": ObjectId(case_id)}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Случай не найден")
    
    case = await db.disease_cases.find_one({"_id": ObjectId(case_id)})
    return serialize_case(case)
