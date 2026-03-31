from datetime import datetime, timezone, timedelta
from bson import ObjectId
from database import db
from auth import hash_password
import random
import os

async def seed_demo_data():
    """Seed demo data for VetControl MVP"""
    
    # Check if already seeded
    farm_count = await db.farms.count_documents({})
    if farm_count > 0:
        return
    
    # === ADMIN USER ===
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@vetcontrol.ru")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing_admin = await db.users.find_one({"email": admin_email})
    if not existing_admin:
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "name": "Администратор",
            "role": "admin",
            "farm_id": "",
            "sites": [],
            "active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    # === FARM ===
    farm_id = ObjectId()
    await db.farms.insert_one({
        "_id": farm_id,
        "name": "АО Степное",
        "address": "Краснодарский край, Кореновский район",
        "description": "Молочно-товарная ферма, 450 голов КРС",
        "status": "active",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    farm_id_str = str(farm_id)
    
    # === SITES ===
    sites = []
    site_names = [
        ("Ферма 1 — Молочное стадо", "farm"),
        ("Ферма 2 — Молодняк", "farm"),
        ("Корпус А", "building"),
        ("Корпус Б", "building"),
        ("Родильное отделение", "section"),
        ("Карантин", "section")
    ]
    for name, stype in site_names:
        sid = ObjectId()
        await db.sites.insert_one({
            "_id": sid,
            "farm_id": farm_id_str,
            "name": name,
            "type": stype,
            "status": "active",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        sites.append({"id": str(sid), "name": name})
    
    # === ANIMAL GROUPS ===
    groups = []
    group_names = ["Дойное стадо", "Нетели", "Телята 0-3 мес", "Телята 3-6 мес", "Бычки на откорме"]
    for gname in group_names:
        gid = ObjectId()
        await db.animal_groups.insert_one({
            "_id": gid,
            "farm_id": farm_id_str,
            "site_id": sites[0]["id"],
            "name": gname,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        groups.append({"id": str(gid), "name": gname})
    
    # === REFERENCES ===
    refs_data = {
        "disease": ["Мастит", "Эндометрит", "Кетоз", "Лейкоз", "Бруцеллёз", "Туберкулёз", "Пневмония", "Диарея телят", "Копытная гниль", "Тимпания"],
        "symptom": ["Повышенная температура", "Снижение аппетита", "Хромота", "Вялость", "Кашель", "Диарея", "Отёк вымени", "Выделения из носа", "Снижение удоя", "Потеря массы"],
        "vaccine": ["Вакцина против сибирской язвы", "Вакцина против бруцеллёза", "Вакцина против лептоспироза", "Вакцина против пастереллёза", "Вакцина против ящура", "КОМБОВАК"],
        "drug": ["Амоксициллин", "Энрофлоксацин", "Цефтиофур", "Кетопрофен", "Окситетрациклин", "Ивермектин", "Мастиет Форте", "Нитокс 200"],
        "breed": ["Голштинская", "Симментальская", "Чёрно-пёстрая", "Красная степная", "Айрширская", "Джерсейская", "Абердин-ангусская", "Герефордская"]
    }
    
    ref_map = {}
    for ref_type, names in refs_data.items():
        ref_map[ref_type] = []
        for name in names:
            rid = ObjectId()
            await db.references.insert_one({
                "_id": rid,
                "type": ref_type,
                "name": name,
                "active": True,
                "farm_id": farm_id_str,
                "created_at": datetime.now(timezone.utc).isoformat()
            })
            ref_map[ref_type].append({"id": str(rid), "name": name})
    
    # === USERS ===
    users_data = [
        ("vet@vetcontrol.ru", "vet123", "Иванова Мария Петровна", "chief_vet"),
        ("spec@vetcontrol.ru", "spec123", "Козлов Андрей Сергеевич", "vet_specialist"),
        ("manager@vetcontrol.ru", "manager123", "Петров Николай Иванович", "manager")
    ]
    user_ids = {}
    for email, pwd, name, role in users_data:
        uid = ObjectId()
        await db.users.insert_one({
            "_id": uid,
            "email": email,
            "password_hash": hash_password(pwd),
            "name": name,
            "role": role,
            "farm_id": farm_id_str,
            "sites": [s["id"] for s in sites[:3]],
            "active": True,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        user_ids[role] = str(uid)
    
    # Update admin farm_id
    await db.users.update_one({"email": admin_email}, {"$set": {"farm_id": farm_id_str}})
    
    # === ANIMALS ===
    breeds = [r["name"] for r in ref_map["breed"]]
    animals = []
    now = datetime.now(timezone.utc)
    
    animal_data = []
    for i in range(30):
        aid = ObjectId()
        birth = now - timedelta(days=random.randint(180, 2500))
        sex = random.choice(["female", "female", "female", "male"])
        status = random.choices(["active", "sick", "active", "active"], weights=[6, 2, 1, 1])[0]
        site = random.choice(sites)
        group = random.choice(groups)
        breed = random.choice(breeds)
        
        animal_doc = {
            "_id": aid,
            "number": f"RU-{100 + i:04d}",
            "tag": f"KR-{random.randint(1000, 9999)}",
            "birth_date": birth.strftime("%Y-%m-%d"),
            "sex": sex,
            "breed": breed,
            "status": status,
            "site_id": site["id"],
            "site_name": site["name"],
            "group_id": group["id"],
            "group_name": group["name"],
            "farm_id": farm_id_str,
            "created_at": datetime.now(timezone.utc).isoformat(),
            "created_by": user_ids.get("chief_vet", "")
        }
        animal_data.append(animal_doc)
        animals.append({"id": str(aid), "number": animal_doc["number"], "tag": animal_doc["tag"], "site_id": site["id"]})
    
    if animal_data:
        await db.animals.insert_many(animal_data)
    
    # === EVENTS ===
    event_types = ["vaccination", "treatment", "inspection", "prevention", "mortality"]
    events_data = []
    
    for i in range(60):
        etype = random.choices(event_types, weights=[30, 20, 25, 15, 10])[0]
        animal = random.choice(animals)
        event_date = (now - timedelta(days=random.randint(0, 90))).isoformat()
        site = random.choice(sites)
        
        details = {}
        if etype == "vaccination":
            vaccine = random.choice(ref_map["vaccine"])
            details = {"vaccine": vaccine["name"], "planned": random.choice([True, False])}
        elif etype == "treatment":
            drug = random.choice(ref_map["drug"])
            disease = random.choice(ref_map["disease"])
            details = {"drug": drug["name"], "diagnosis": disease["name"], "course": f"{random.randint(3, 10)} дней"}
        elif etype == "inspection":
            details = {"result": random.choice(["норма", "отклонения", "требует наблюдения"])}
        elif etype == "mortality":
            details = {"cause": random.choice(["заболевание", "травма", "осложнение при родах"])}
        
        events_data.append({
            "type": etype,
            "animal_id": animal["id"],
            "animal_number": animal["number"],
            "animal_tag": animal["tag"],
            "site_id": site["id"],
            "farm_id": farm_id_str,
            "date": event_date,
            "performer_id": user_ids.get("vet_specialist", ""),
            "performer_name": "Козлов А.С.",
            "comment": "",
            "status": "completed",
            "details": details,
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    if events_data:
        await db.events.insert_many(events_data)
    
    # === DISEASE CASES ===
    diseases = [r["name"] for r in ref_map["disease"]]
    symptoms_list = [r["name"] for r in ref_map["symptom"]]
    cases_data = []
    
    for i in range(12):
        animal = random.choice(animals)
        severity = random.choice(["low", "medium", "high"])
        status = random.choices(["suspected", "confirmed", "closed"], weights=[3, 4, 3])[0]
        detected = (now - timedelta(days=random.randint(0, 60))).isoformat()
        
        cases_data.append({
            "animal_id": animal["id"],
            "animal_number": animal["number"],
            "animal_tag": animal["tag"],
            "site_id": animal["site_id"],
            "farm_id": farm_id_str,
            "disease": random.choice(diseases),
            "symptoms": random.sample(symptoms_list, k=random.randint(1, 4)),
            "severity": severity,
            "status": status,
            "date_detected": detected,
            "comment": "",
            "created_by": user_ids.get("chief_vet", ""),
            "created_by_name": "Иванова М.П.",
            "created_at": datetime.now(timezone.utc).isoformat()
        })
    
    if cases_data:
        await db.disease_cases.insert_many(cases_data)
    
    # === ALERTS ===
    alerts_data = [
        {
            "type": "overdue_vaccination",
            "level": "high",
            "message": "Просрочена вакцинация против бруцеллёза — 5 голов, Ферма 1",
            "reason": "Истёк срок плановой вакцинации",
            "object_type": "site",
            "object_id": sites[0]["id"],
            "farm_id": farm_id_str,
            "acknowledged": False,
            "created_at": (now - timedelta(days=2)).isoformat()
        },
        {
            "type": "disease_growth",
            "level": "high",
            "message": "Рост случаев мастита на площадке Корпус А — 3 случая за неделю",
            "reason": "Рост заболеваемости выше порога",
            "object_type": "site",
            "object_id": sites[2]["id"],
            "farm_id": farm_id_str,
            "acknowledged": False,
            "created_at": (now - timedelta(days=1)).isoformat()
        },
        {
            "type": "mortality_threshold",
            "level": "medium",
            "message": "Падёж за неделю: 2 головы (порог: 1)",
            "reason": "Превышен порог падежа",
            "object_type": "farm",
            "object_id": farm_id_str,
            "farm_id": farm_id_str,
            "acknowledged": False,
            "created_at": now.isoformat()
        },
        {
            "type": "incomplete_treatment",
            "level": "medium",
            "message": "Незавершённый курс лечения: RU-0105 — Энрофлоксацин",
            "reason": "Курс лечения не завершён",
            "object_type": "animal",
            "object_id": animals[5]["id"] if len(animals) > 5 else "",
            "farm_id": farm_id_str,
            "acknowledged": False,
            "created_at": (now - timedelta(hours=6)).isoformat()
        },
        {
            "type": "repeated_symptoms",
            "level": "low",
            "message": "Повторяющиеся симптомы диареи в группе Телята 0-3 мес",
            "reason": "Повторные симптомы в одной группе",
            "object_type": "group",
            "object_id": groups[2]["id"] if len(groups) > 2 else "",
            "farm_id": farm_id_str,
            "acknowledged": False,
            "created_at": (now - timedelta(hours=12)).isoformat()
        }
    ]
    
    await db.alerts.insert_many(alerts_data)
    
    # Write test credentials
    creds_path = "/app/memory/test_credentials.md"
    os.makedirs("/app/memory", exist_ok=True)
    with open(creds_path, "w") as f:
        f.write("# VetControl Test Credentials\n\n")
        f.write("## Users\n\n")
        f.write(f"| Role | Email | Password |\n")
        f.write(f"|------|-------|----------|\n")
        f.write(f"| Admin | {admin_email} | {admin_password} |\n")
        f.write(f"| Chief Vet | vet@vetcontrol.ru | vet123 |\n")
        f.write(f"| Vet Specialist | spec@vetcontrol.ru | spec123 |\n")
        f.write(f"| Manager | manager@vetcontrol.ru | manager123 |\n")
        f.write(f"\n## Auth Endpoints\n")
        f.write(f"- POST /api/auth/login\n")
        f.write(f"- GET /api/auth/me\n")
        f.write(f"- POST /api/auth/logout\n")
        f.write(f"- POST /api/auth/refresh\n")
    
    print("Demo data seeded successfully!")
