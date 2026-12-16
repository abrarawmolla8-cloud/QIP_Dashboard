import os
import json

from fastapi import FastAPI, Depends, HTTPException, Body
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session

import models
import schemas
import auth
from database import engine, get_db

# Create database tables
models.Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="QIP Dashboard API",
    description="Backend API for Quality Improvement Projects",
    version="1.0.0"
)

app.include_router(auth.router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173"
        ).split(",")
        if origin.strip()
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to QIP Dashboard API",
        "application": "QIP Dashboard",
        "version": "1.0.0",
        "status": "running"
    }


@app.get("/api/health")
def health_check():
    return {
        "status": "healthy",
        "service": "QIP Dashboard Backend"
    }


# CREATE a QIP project
@app.post("/api/qip/projects", response_model=schemas.QIPProjectResponse, dependencies=[Depends(auth.require_roles("Administrator", "Editor"))])
def create_project(
    project: schemas.QIPProjectCreate,
    db: Session = Depends(get_db)
):
    new_project = models.QIPProject(**project.model_dump())

    db.add(new_project)
    db.commit()
    db.refresh(new_project)

    return new_project


# READ all QIP projects
@app.get("/api/qip/projects", response_model=list[schemas.QIPProjectResponse], dependencies=[Depends(auth.get_current_user)])
def get_projects(db: Session = Depends(get_db)):
    projects = db.query(models.QIPProject).order_by(
        models.QIPProject.id.desc()
    ).all()

    return projects


# READ one QIP project
@app.get("/api/qip/projects/{project_id}", response_model=schemas.QIPProjectResponse, dependencies=[Depends(auth.get_current_user)])
def get_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    return project


# UPDATE a QIP project
@app.put("/api/qip/projects/{project_id}", response_model=schemas.QIPProjectResponse, dependencies=[Depends(auth.require_roles("Administrator", "Editor"))])
def update_project(
    project_id: int,
    updated_data: schemas.QIPProjectCreate,
    db: Session = Depends(get_db)
):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    for key, value in updated_data.model_dump().items():
        setattr(project, key, value)

    db.commit()
    db.refresh(project)

    return project


# GET Problem Analysis for a QIP project
@app.get(
    "/api/qip/projects/{project_id}/problem-analysis",
    response_model=schemas.ProblemAnalysisResponse,
    dependencies=[Depends(auth.get_current_user)]
)
def get_problem_analysis(
    project_id: int,
    db: Session = Depends(get_db)
):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    analysis = db.query(models.ProblemAnalysis).filter(
        models.ProblemAnalysis.project_id == project_id
    ).first()

    if analysis is None:
        raise HTTPException(
            status_code=404,
            detail="Problem Analysis has not been created for this project"
        )

    return analysis


# CREATE or UPDATE Problem Analysis
@app.put(
    "/api/qip/projects/{project_id}/problem-analysis",
    response_model=schemas.ProblemAnalysisResponse,
    dependencies=[Depends(auth.require_roles("Administrator", "Editor"))]
)
def save_problem_analysis(
    project_id: int,
    analysis_data: schemas.ProblemAnalysisCreate,
    db: Session = Depends(get_db)
):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    analysis = db.query(models.ProblemAnalysis).filter(
        models.ProblemAnalysis.project_id == project_id
    ).first()

    if analysis is None:
        analysis = models.ProblemAnalysis(
            project_id=project_id,
            **analysis_data.model_dump()
        )
        db.add(analysis)
    else:
        for key, value in analysis_data.model_dump().items():
            setattr(analysis, key, value)

    db.commit()
    db.refresh(analysis)

    return analysis

# DELETE a QIP project
@app.delete("/api/qip/projects/{project_id}", dependencies=[Depends(auth.require_roles("Administrator"))])
def delete_project(project_id: int, db: Session = Depends(get_db)):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    # Delete associated Problem Analysis
    db.query(models.ProblemAnalysis).filter(
        models.ProblemAnalysis.project_id == project_id
    ).delete(synchronize_session=False)

    # Delete associated SMART Aim
    db.query(models.SmartAim).filter(
        models.SmartAim.project_id == project_id
    ).delete(synchronize_session=False)

    # Delete associated Literature Benchmarks
    db.query(models.LiteratureBenchmark).filter(
        models.LiteratureBenchmark.project_id == project_id
    ).delete(synchronize_session=False)

    db.query(models.QIPModuleRecord).filter(
        models.QIPModuleRecord.project_id == project_id
    ).delete(synchronize_session=False)

    db.delete(project)
    db.commit()

    return {
        "message": "QIP project deleted successfully",
        "project_id": project_id
    }

# GET SMART Aim and Literature Benchmarks
@app.get("/api/qip/projects/{project_id}/smart-aim", dependencies=[Depends(auth.get_current_user)])
def get_smart_aim(project_id: int, db: Session = Depends(get_db)):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    aim = db.query(models.SmartAim).filter(
        models.SmartAim.project_id == project_id
    ).first()

    literature = db.query(models.LiteratureBenchmark).filter(
        models.LiteratureBenchmark.project_id == project_id
    ).all()

    return {
        "project_id": project_id,
        "problem_statement": aim.problem_statement if aim else "",
        "indicator": aim.indicator if aim else "",
        "population": aim.population if aim else "",
        "baseline": aim.baseline if aim else "",
        "target": aim.target if aim else "",
        "start": aim.start if aim else "",
        "end": aim.end if aim else "",
        "literature": [
            {
                "id": item.id,
                "study": item.study,
                "setting": item.setting,
                "rate": item.rate,
                "barriers": item.barriers,
                "relevance": item.relevance
            }
            for item in literature
        ]
    }


# CREATE or UPDATE SMART Aim and Literature Benchmarks
@app.put("/api/qip/projects/{project_id}/smart-aim", dependencies=[Depends(auth.require_roles("Administrator", "Editor"))])
def save_smart_aim(
    project_id: int,
    aim_data: schemas.SmartAimCreate,
    db: Session = Depends(get_db)
):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()

    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    aim_fields = aim_data.model_dump(exclude={"literature"})

    aim = db.query(models.SmartAim).filter(
        models.SmartAim.project_id == project_id
    ).first()

    if aim is None:
        aim = models.SmartAim(
            project_id=project_id,
            **aim_fields
        )
        db.add(aim)
    else:
        for key, value in aim_fields.items():
            setattr(aim, key, value)

    # Replace existing literature rows with submitted rows
    db.query(models.LiteratureBenchmark).filter(
        models.LiteratureBenchmark.project_id == project_id
    ).delete(synchronize_session=False)

    for item in aim_data.literature:
        db.add(
            models.LiteratureBenchmark(
                project_id=project_id,
                **item.model_dump()
            )
        )

    try:
        db.commit()
        db.refresh(aim)
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save SMART Aim"
        )

    return {
        "message": "SMART Aim saved successfully",
        "project_id": project_id
    }



# QIP MODULE RECORD API
QIP_MODULE_KEYS = {
    "driver-diagram", "change-ideas", "measures", "pdsa-cycles",
    "run-charts", "action-tracker", "reports", "settings",
    "project-context", "team", "problem-prioritization",
    "literature", "root-causes", "operational-definitions"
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


@app.post("/api/qip/projects/{project_id}/imports/csv", dependencies=[Depends(auth.require_roles("Administrator", "Editor"))])
def import_csv_batch(
    project_id: int,
    payload: dict = Body(...),
    db: Session = Depends(get_db)
):
    project = db.query(models.QIPProject).filter(
        models.QIPProject.id == project_id
    ).first()
    if project is None:
        raise HTTPException(status_code=404, detail="Project not found")

    import_id = str(payload.get("import_id") or "").strip()
    items = payload.get("items")

    if not import_id or len(import_id) > 200:
        raise HTTPException(status_code=400, detail="A valid import_id is required")
    if not isinstance(items, list) or not items:
        raise HTTPException(status_code=400, detail="No CSV records supplied")
    if len(items) > 2000:
        raise HTTPException(status_code=400, detail="Import is limited to 2000 records")

    existing = db.query(models.QIPModuleRecord).filter(
        models.QIPModuleRecord.project_id == project_id
    ).all()

    for saved in existing:
        try:
            saved_content = json.loads(saved.content_json or "{}")
        except (TypeError, ValueError):
            continue
        marker_data = saved_content.get("_csv_import", {})
        if marker_data.get("import_id") == import_id:
            return {
                "message": "This CSV has already been imported into this project.",
                "duplicate": True,
                "imported": 0,
                "project_id": project_id
            }

    prepared = []
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            raise HTTPException(status_code=400, detail=f"Invalid record at row {index + 1}")

        module_key = str(item.get("module_key") or "")
        validate_module(module_key)

        content = item.get("content")
        if not isinstance(content, dict):
            raise HTTPException(status_code=400, detail=f"Invalid content at row {index + 1}")

        content = dict(content)
        content["_csv_import"] = {
            "import_id": import_id,
            "source_section": str(item.get("source_section") or ""),
            "source_item": str(item.get("source_item") or "")
        }

        prepared.append(models.QIPModuleRecord(
            project_id=project_id,
            module_key=module_key,
            title=str(item.get("title") or "Imported CSV record")[:300],
            content_json=json.dumps(content, ensure_ascii=False),
            status="Imported",
            owner=None,
            due_date=None
        ))

    try:
        db.add_all(prepared)
        db.commit()
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="CSV import failed; no records were saved")

    counts = {}
    for record in prepared:
        counts[record.module_key] = counts.get(record.module_key, 0) + 1

    return {
        "message": "CSV data imported successfully",
        "duplicate": False,
        "project_id": project_id,
        "imported": len(prepared),
        "counts_by_module": counts
    }

@app.get("/api/qip/projects/{project_id}/modules/{module_key}", dependencies=[Depends(auth.get_current_user)])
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

@app.post("/api/qip/projects/{project_id}/modules/{module_key}", dependencies=[Depends(auth.require_roles("Administrator", "Editor"))])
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

@app.put("/api/qip/projects/{project_id}/modules/{module_key}/{record_id}", dependencies=[Depends(auth.require_roles("Administrator", "Editor"))])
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

@app.delete("/api/qip/projects/{project_id}/modules/{module_key}/{record_id}", dependencies=[Depends(auth.require_roles("Administrator"))])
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


