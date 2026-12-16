from pathlib import Path
from datetime import datetime
import shutil

root = Path.cwd()
models_path = root / "backend" / "models.py"
main_path = root / "backend" / "main.py"

models = models_path.read_text(encoding="utf-8-sig")
main = main_path.read_text(encoding="utf-8-sig")

if "class QIPModuleRecord(Base):" in models or "QIP MODULE RECORD API" in main:
    raise SystemExit("Module update already appears to exist. No files changed.")

model_insert = '''
    problem_statement = Column(Text, nullable=True)
    why_1 = Column(Text, nullable=True)
    why_2 = Column(Text, nullable=True)
    why_3 = Column(Text, nullable=True)
    why_4 = Column(Text, nullable=True)
    why_5 = Column(Text, nullable=True)
    people = Column(Text, nullable=True)
    process = Column(Text, nullable=True)
    equipment = Column(Text, nullable=True)
    materials = Column(Text, nullable=True)
    environment = Column(Text, nullable=True)
    measurement = Column(Text, nullable=True)
    contributing_factors = Column(Text, nullable=True)
    root_causes = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class SmartAim(Base):
'''

if "\nclass SmartAim(Base):" not in models:
    raise SystemExit("Could not locate SmartAim in models.py. No files changed.")

models_updated = models.replace("\nclass SmartAim(Base):", "\n" + model_insert, 1)

module_model = '''

class QIPModuleRecord(Base):
    __tablename__ = "qip_module_records"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(Integer, ForeignKey("qip_projects.id"), nullable=False, index=True)
    module_key = Column(String(80), nullable=False, index=True)
    title = Column(String(300), nullable=False)
    content_json = Column(Text, nullable=False, default="{}")
    status = Column(String(80), nullable=True)
    owner = Column(String(200), nullable=True)
    due_date = Column(String(40), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
'''

models_updated = models_updated.rstrip() + "\n" + module_model

if "from fastapi import FastAPI, Depends, HTTPException" not in main:
    raise SystemExit("Could not locate FastAPI imports. No files changed.")

main_updated = main.replace(
    "from fastapi import FastAPI, Depends, HTTPException",
    "from fastapi import FastAPI, Depends, HTTPException, Body",
    1
)
main_updated = "import json\n" + main_updated

delete_marker = "    db.delete(project)"
if delete_marker not in main_updated:
    raise SystemExit("Could not locate project deletion code. No files changed.")

main_updated = main_updated.replace(
    delete_marker,
    '''    db.query(models.QIPModuleRecord).filter(
        models.QIPModuleRecord.project_id == project_id
    ).delete(synchronize_session=False)

    db.delete(project)''',
    1
)

routes = '''

# QIP MODULE RECORD API
QIP_MODULE_KEYS = {
    "driver-diagram", "change-ideas", "measures", "pdsa-cycles",
    "run-charts", "action-tracker", "reports", "settings"
}

def validate_module(module_key):
    if module_key not in QIP_MODULE_KEYS:
        raise HTTPException(status_code=404, detail="Unknown QIP module")

def module_record_dict(record):
    return {
        "id": record.id,
        "project_id": record.project_id,
        "module_key": record.module_key,
        "title": record.title,
        "content": json.loads(record.content_json or "{}"),
        "status": record.status,
        "owner": record.owner,
        "due_date": record.due_date,
        "created_at": record.created_at,
        "updated_at": record.updated_at
    }

@app.get("/api/qip/projects/{project_id}/modules/{module_key}")
def get_module_records(project_id: int, module_key: str, db: Session = Depends(get_db)):
    validate_module(module_key)
    project = db.query(models.QIPProject).filter(models.QIPProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    records = db.query(models.QIPModuleRecord).filter(
        models.QIPModuleRecord.project_id == project_id,
        models.QIPModuleRecord.module_key == module_key
    ).order_by(models.QIPModuleRecord.id.desc()).all()
    return [module_record_dict(item) for item in records]

@app.post("/api/qip/projects/{project_id}/modules/{module_key}")
def create_module_record(
    project_id: int,
    module_key: str,
    payload: dict = Body(...),
    db: Session = Depends(get_db)
):
    validate_module(module_key)
    project = db.query(models.QIPProject).filter(models.QIPProject.id == project_id).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")
    record = models.QIPModuleRecord(
        project_id=project_id,
        module_key=module_key,
        title=str(payload.get("title") or "Untitled record")[:300],
        content_json=json.dumps(payload.get("content", {}), ensure_ascii=False),
        status=payload.get("status"),
        owner=payload.get("owner"),
        due_date=payload.get("due_date")
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return module_record_dict(record)

@app.put("/api/qip/projects/{project_id}/modules/{module_key}/{record_id}")
def update_module_record(
    project_id: int,
    module_key: str,
    record_id: int,
    payload: dict = Body(...),
    db: Session = Depends(get_db)
):
    validate_module(module_key)
    record = db.query(models.QIPModuleRecord).filter(
        models.QIPModuleRecord.id == record_id,
        models.QIPModuleRecord.project_id == project_id,
        models.QIPModuleRecord.module_key == module_key
    ).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found")
    record.title = str(payload.get("title") or record.title)[:300]
    record.content_json = json.dumps(payload.get("content", {}), ensure_ascii=False)
    record.status = payload.get("status")
    record.owner = payload.get("owner")
    record.due_date = payload.get("due_date")
    db.commit()
    db.refresh(record)
    return module_record_dict(record)

@app.delete("/api/qip/projects/{project_id}/modules/{module_key}/{record_id}")
def delete_module_record(
    project_id: int,
    module_key: str,
    record_id: int,
    db: Session = Depends(get_db)
):
    validate_module(module_key)
    record = db.query(models.QIPModuleRecord).filter(
        models.QIPModuleRecord.id == record_id,
        models.QIPModuleRecord.project_id == project_id,
        models.QIPModuleRecord.module_key == module_key
    ).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Record not found")
    db.delete(record)
    db.commit()
    return {"message": "Record deleted", "id": record_id}
'''

main_updated = main_updated.rstrip() + "\n\n" + routes

stamp = datetime.now().strftime("%Y%m%d_%H%M%S")
shutil.copy2(models_path, models_path.with_name(f"models.py.before_modules_{stamp}.bak"))
shutil.copy2(main_path, main_path.with_name(f"main.py.before_modules_{stamp}.bak"))

models_path.write_text(models_updated, encoding="utf-8")
main_path.write_text(main_updated, encoding="utf-8")

print("Backend files updated. Backups created.")
