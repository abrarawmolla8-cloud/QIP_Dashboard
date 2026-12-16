
from sqlalchemy import (
    Column,
    Integer,
    Boolean,
    String,
    Text,
    Date,
    DateTime,
    ForeignKey,
)
from sqlalchemy.sql import func
from database import Base


class QIPProject(Base):
    __tablename__ = "qip_projects"

    id = Column(Integer, primary_key=True, index=True)

    project_title = Column(String(250), nullable=False)
    health_facility = Column(String(250), nullable=False)
    organization = Column(String(250), nullable=True)

    problem_statement = Column(Text, nullable=True)
    smart_aim = Column(Text, nullable=True)

    target_population = Column(String(250), nullable=True)
    project_lead = Column(String(200), nullable=True)

    start_date = Column(Date, nullable=True)
    end_date = Column(Date, nullable=True)

    status = Column(String(50), default="Planning")

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )


class ProblemAnalysis(Base):
    __tablename__ = "problem_analyses"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(
        Integer,
        ForeignKey("qip_projects.id"),
        nullable=False,
        unique=True
    )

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
    root_cause_records = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class SmartAim(Base):

    __tablename__ = "smart_aims"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer,
        ForeignKey("qip_projects.id"),
        nullable=False,
        unique=True
    )

    problem_statement = Column(Text, nullable=True)
    indicator = Column(String(250), nullable=True)
    population = Column(String(250), nullable=True)
    baseline = Column(String(50), nullable=True)
    target = Column(String(50), nullable=True)
    start = Column(String(100), nullable=True)
    end = Column(String(100), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class LiteratureBenchmark(Base):
    __tablename__ = "literature_benchmarks"

    id = Column(Integer, primary_key=True, index=True)
    project_id = Column(
        Integer,
        ForeignKey("qip_projects.id"),
        nullable=False
    )

    study = Column(String(500), nullable=True)
    setting = Column(String(250), nullable=True)
    rate = Column(String(100), nullable=True)
    barriers = Column(Text, nullable=True)
    relevance = Column(Text, nullable=True)
    problem_statement = Column(Text, nullable=True)

    # 5 Whys Analysis
    why_1 = Column(Text, nullable=True)
    why_2 = Column(Text, nullable=True)
    why_3 = Column(Text, nullable=True)
    why_4 = Column(Text, nullable=True)
    why_5 = Column(Text, nullable=True)

    # Fishbone Analysis
    people = Column(Text, nullable=True)
    process = Column(Text, nullable=True)
    equipment = Column(Text, nullable=True)
    materials = Column(Text, nullable=True)
    environment = Column(Text, nullable=True)
    measurement = Column(Text, nullable=True)

    # Analysis conclusions
    contributing_factors = Column(Text, nullable=True)
    root_causes = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

    updated_at = Column(
        DateTime(timezone=True),
        onupdate=func.now()
    )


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


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)

    username = Column(String(100), nullable=False, unique=True, index=True)
    password_hash = Column(String(255), nullable=False)

    role = Column(String(30), nullable=False, default="Viewer")
    is_active = Column(Boolean, nullable=False, default=True)

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now()
    )

