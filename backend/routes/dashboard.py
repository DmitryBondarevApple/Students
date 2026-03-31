from fastapi import APIRouter, Request
from datetime import datetime, timezone, timedelta
from database import db
from auth import get_current_user

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])

@router.get("")
async def get_dashboard(request: Request):
    user = await get_current_user(request)
    farm_id = user.get("farm_id", "")
    farm_q = {"farm_id": farm_id} if farm_id else {}
    
    now = datetime.now(timezone.utc)
    week_ago = (now - timedelta(days=7)).isoformat()
    month_ago = (now - timedelta(days=30)).isoformat()
    
    # KPIs
    total_animals = await db.animals.count_documents({**farm_q, "status": {"$ne": "archived"}})
    sick_animals = await db.animals.count_documents({**farm_q, "status": "sick"})
    
    vaccinations_month = await db.events.count_documents({
        **farm_q, "type": "vaccination", "date": {"$gte": month_ago}
    })
    treatments_month = await db.events.count_documents({
        **farm_q, "type": "treatment", "date": {"$gte": month_ago}
    })
    mortality_month = await db.events.count_documents({
        **farm_q, "type": "mortality", "date": {"$gte": month_ago}
    })
    
    open_cases = await db.disease_cases.count_documents({
        **farm_q, "status": {"$in": ["suspected", "confirmed"]}
    })
    high_risk_cases = await db.disease_cases.count_documents({
        **farm_q, "status": {"$in": ["suspected", "confirmed"]}, "severity": "high"
    })
    
    # Alerts
    alerts = []
    async for a in db.alerts.find({**farm_q, "acknowledged": False}).sort("created_at", -1).limit(10):
        a["id"] = str(a.pop("_id"))
        alerts.append(a)
    
    # Recent events
    recent_events = []
    async for e in db.events.find(farm_q).sort("date", -1).limit(5):
        e["id"] = str(e.pop("_id"))
        recent_events.append(e)
    
    # Sites summary
    sites_summary = []
    async for s in db.sites.find(farm_q):
        s_id = str(s["_id"])
        site_animals = await db.animals.count_documents({"site_id": s_id, "status": {"$ne": "archived"}})
        site_sick = await db.animals.count_documents({"site_id": s_id, "status": "sick"})
        site_cases = await db.disease_cases.count_documents({"site_id": s_id, "status": {"$in": ["suspected", "confirmed"]}})
        sites_summary.append({
            "id": s_id,
            "name": s.get("name", ""),
            "total_animals": site_animals,
            "sick_animals": site_sick,
            "open_cases": site_cases
        })
    
    return {
        "kpi": {
            "total_animals": total_animals,
            "sick_animals": sick_animals,
            "vaccinations_month": vaccinations_month,
            "treatments_month": treatments_month,
            "mortality_month": mortality_month,
            "open_cases": open_cases,
            "high_risk_cases": high_risk_cases
        },
        "alerts": alerts,
        "recent_events": recent_events,
        "sites_summary": sites_summary
    }

@router.get("/analytics")
async def get_analytics(request: Request):
    user = await get_current_user(request)
    farm_id = user.get("farm_id", "")
    farm_q = {"farm_id": farm_id} if farm_id else {}
    
    now = datetime.now(timezone.utc)
    weeks_data = []
    for i in range(8):
        week_start = (now - timedelta(weeks=i+1)).isoformat()
        week_end = (now - timedelta(weeks=i)).isoformat()
        
        vacc = await db.events.count_documents({
            **farm_q, "type": "vaccination",
            "date": {"$gte": week_start, "$lt": week_end}
        })
        treat = await db.events.count_documents({
            **farm_q, "type": "treatment",
            "date": {"$gte": week_start, "$lt": week_end}
        })
        cases = await db.disease_cases.count_documents({
            **farm_q,
            "date_detected": {"$gte": week_start, "$lt": week_end}
        })
        mort = await db.events.count_documents({
            **farm_q, "type": "mortality",
            "date": {"$gte": week_start, "$lt": week_end}
        })
        
        weeks_data.append({
            "week": f"Нед. {8-i}",
            "vaccinations": vacc,
            "treatments": treat,
            "disease_cases": cases,
            "mortality": mort
        })
    
    weeks_data.reverse()
    
    return {
        "weekly_trends": weeks_data
    }
