import os
from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from passlib.hash import pbkdf2_sha256
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal, sanitize_schema_name, get_db
from app.models import *  # ensure all models are registered
from app.tenant_models import *  # ensure Tenant is registered
from app.tenant_middleware import TenantMiddleware
from app.routers import admin, hod, teacher, student, auth, leave, super_admin
from app.schemas import TenantSignupRequest, TenantStatusResponse
from app.provisioning import provision_tenant

app = FastAPI(title="Attendly SaaS Attendance API", version="2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173", "http://127.0.0.1:5173",
        "http://localhost:5174", "http://127.0.0.1:5174",
        "http://localhost:5175", "http://127.0.0.1:5175",
        "http://localhost:5176", "http://127.0.0.1:5176"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register TenantMiddleware to resolve and bind the tenant search path
app.add_middleware(TenantMiddleware)

from app.cache import global_cache

@app.middleware("http")
async def cache_invalidation_middleware(request: Request, call_next):
    response = await call_next(request)
    if request.method not in ("GET", "HEAD", "OPTIONS") and response.status_code < 400:
        # Targeted invalidation based on what was mutated
        path = request.url.path
        if "/admin/" in path:
            global_cache.invalidate("admin:")
        if "/hod/" in path:
            global_cache.invalidate("hod:")
        if "/teacher/" in path:
            global_cache.invalidate("teacher:")
        if "/student/" in path:
            global_cache.invalidate("student:")
    return response

os.makedirs("uploads", exist_ok=True)
from fastapi.staticfiles import StaticFiles
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Creates public schema tables (like tenants)
Base.metadata.create_all(bind=engine)

@app.on_event("startup")
def startup_event():
    db = SessionLocal()
    try:
        db.execute(text("SET search_path TO public"))
        db.execute(text("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS session_token VARCHAR(255)"))
        db.execute(text("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS plan_tier VARCHAR(50) DEFAULT 'starter'"))
        db.execute(text("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS status VARCHAR(20) DEFAULT 'active'"))
        db.execute(text("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS plan_start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP"))
        db.execute(text("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMP WITH TIME ZONE"))
        db.execute(text("ALTER TABLE public.tenants ADD COLUMN IF NOT EXISTS plan_duration VARCHAR(50) DEFAULT 'monthly'"))
        db.execute(text("ALTER TABLE public.custom_plan_requests ADD COLUMN IF NOT EXISTS contact_number VARCHAR(50)"))
        db.commit()
    except Exception as e:
        print(f"[STARTUP MIGRATION ERROR] {e}")

    auto_seed = os.getenv("AUTO_SEED", "false").lower() in ("true", "1", "yes")
    if auto_seed:
        try:
            db.execute(text("SET search_path TO public"))
            demo_tenant = db.query(Tenant).filter(Tenant.slug == "demo").first()
            if not demo_tenant:
                admin_email = os.getenv("SEED_ADMIN_EMAIL", "admin@example.com")
                admin_name = os.getenv("SEED_ADMIN_NAME", "Admin")
                admin_password = os.getenv("SEED_ADMIN_PASSWORD", "admin123")
                provision_tenant(
                    name="Demo College",
                    slug="demo",
                    admin_email=admin_email,
                    admin_name=admin_name,
                    admin_password=admin_password
                )
                print(f"[AUTO-SEED] Tenant 'demo' created with Admin: {admin_email}")
            else:
                print("[AUTO-SEED] Tenant 'demo' already exists.")
        except Exception as e:
            print(f"[AUTO-SEED] Error seeding database: {e}")
        finally:
            db.close()

# ── SaaS API Endpoints ────────────────────────────────────────────────────────
class CustomPlanRequestPayload(BaseModel):
    name: str
    email: str
    contact_number: Optional[str] = None
    institution_name: str
    students_count: int
    requirements: Optional[str] = None

@app.post("/saas/custom-request")
def create_custom_plan_request(payload: CustomPlanRequestPayload, db: Session = Depends(get_db)):
    try:
        db.execute(text("SET search_path TO public"))
        new_req = CustomPlanRequest(
            name=payload.name,
            email=payload.email,
            contact_number=payload.contact_number,
            institution_name=payload.institution_name,
            students_count=payload.students_count,
            requirements=payload.requirements,
            status="pending"
        )
        db.add(new_req)
        db.commit()
        return {"status": "success", "message": "Your custom plan inquiry has been received!"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to submit request: {str(e)}")

class SupportTicketPayload(BaseModel):
    name: str
    email: str
    workspace_slug: Optional[str] = None
    subject: str
    message: str

@app.post("/saas/support-ticket")
def create_support_ticket(payload: SupportTicketPayload, db: Session = Depends(get_db)):
    try:
        db.execute(text("SET search_path TO public"))
        new_ticket = SupportTicket(
            name=payload.name,
            email=payload.email,
            workspace_slug=payload.workspace_slug,
            subject=payload.subject,
            message=payload.message,
            status="pending"
        )
        db.add(new_ticket)
        db.commit()
        return {"status": "success", "message": "Support ticket submitted successfully!"}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to submit ticket: {str(e)}")

@app.get("/saas/razorpay-key")
def get_razorpay_key():
    return {"key_id": os.getenv("RAZORPAY_KEY_ID", "rzp_test_T4IYLzuxUAl47F")}

@app.post("/saas/signup")
def saas_signup(payload: TenantSignupRequest, db: Session = Depends(get_db)):
    from datetime import datetime
    from app.payment import verify_and_capture_payment
    
    try:
        db.execute(text("SET search_path TO public"))
        existing = db.query(Tenant).filter(Tenant.slug == payload.slug).first()
        if existing:
            raise HTTPException(status_code=400, detail="Subpath/slug is already taken.")
        
        # Verify payment if plan is pro
        if payload.plan_tier == "pro":
            if not payload.razorpay_payment_id:
                raise HTTPException(status_code=400, detail="Payment is required for Pro plan registration.")
            amount_paise = 49900 if payload.plan_duration == "yearly" else 9900
            try:
                verify_and_capture_payment(payload.razorpay_payment_id, amount_paise)
            except ValueError as ve:
                raise HTTPException(status_code=400, detail=str(ve))

        provision_tenant(
            name=payload.name,
            slug=payload.slug,
            admin_email=payload.admin_email,
            admin_name=payload.admin_name,
            admin_password=payload.admin_password,
            plan_tier=payload.plan_tier or "starter"
        )

        # Update tenant plan timestamps and duration details in public schema
        from datetime import timedelta
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == payload.slug).first()
        if tenant:
            tenant.plan_duration = payload.plan_duration or "monthly"
            tenant.plan_start_date = datetime.now()
            if payload.plan_tier == "pro":
                days = 365 if payload.plan_duration == "yearly" else 30
                tenant.plan_expires_at = datetime.now() + timedelta(days=days)
            db.commit()

        # Create billing record if plan is pro
        if payload.plan_tier == "pro":
            db.execute(text("SET search_path TO public"))
            billing = TenantBilling(
                tenant_slug=payload.slug,
                amount=499 if payload.plan_duration == "yearly" else 99,
                status="paid",
                billing_period=datetime.now().strftime("%B %Y")
            )
            db.add(billing)
            db.commit()

        return {"status": "success", "message": f"Institute {payload.name} registered successfully."}
    except HTTPException:
        raise
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to register institute: {str(e)}")

@app.post("/saas/tenant/demo/create-session")
def create_demo_session(db: Session = Depends(get_db)):
    import uuid
    import re
    from app.provisioning import provision_tenant
    
    unique_id = uuid.uuid4().hex[:8]
    unique_slug = f"demo_{unique_id}"
    session_token = uuid.uuid4().hex
    
    try:
        # Switch to public to register tenant in tenants table
        db.execute(text("SET search_path TO public"))
        
        # Provision the new temporary tenant schema and default user/settings
        provision_tenant(
            name=f"Demo Workspace ({unique_id.upper()})",
            slug=unique_slug,
            admin_email="admin@example.com",
            admin_name="Demo Admin",
            admin_password="Admin@123",
            plan_tier="pro"
        )
        
        # Save session_token to the tenant record
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == unique_slug).first()
        if tenant:
            tenant.session_token = session_token
            db.commit()
            
        # Switch search path to the new schema to seed demo data
        schema_name = sanitize_schema_name(unique_slug)
        db.execute(text(f'SET search_path TO "{schema_name}", public'))
        
        # Re-seed other CSE Department, HOD, Teacher, Student, Subject, Assignments
        dept = Department(name="Computer Science & Engineering", code="CSE", description="CS and IT department")
        db.add(dept)
        db.flush()
        
        hod_pwd = pbkdf2_sha256.hash("Satish123")
        hod = HOD(name="Prof. Satish Patil", phone="9764996844", email="hod@example.com", department="Computer Science & Engineering", dept_id=dept.dept_id, password_hash=hod_pwd)
        db.add(hod)
        db.flush()
        
        cls = HodClass(hod_id=hod.hod_id, class_name="MCA-I", division="A", department="Computer Science & Engineering", dept_id=dept.dept_id, semester=2)
        db.add(cls)
        
        teacher_pwd = pbkdf2_sha256.hash("Teacher@123")
        teacher = Teacher(name="Prof. Jane Doe", phone="9876543210", email="teacher@example.com", password_hash=teacher_pwd, dept_id=dept.dept_id, must_change_password=False)
        db.add(teacher)
        db.flush()
        
        student_pwd = pbkdf2_sha256.hash("Test@123")
        student = Student(roll_no="24MCA1A02", prn="42456530002", name="Ghanashyam Auti", class_="MCA-I", semester=2, password_hash=student_pwd, must_change_password=False)
        db.add(student)
        db.flush()
        
        subject = Subject(name="Advanced Java", code="CS-201", department="Computer Science & Engineering", dept_id=dept.dept_id)
        db.add(subject)
        db.flush()
        
        student.subjects.append(subject)
        
        assignment = TeacherAssignment(teacher_id=teacher.teacher_id, subject="Advanced Java", class_="MCA-I")
        db.add(assignment)
        
        db.commit()
        return {"status": "success", "slug": unique_slug, "session_token": session_token}
    except Exception as e:
        db.rollback()
        try:
            db.execute(text("SET search_path TO public"))
            db.execute(text("DELETE FROM public.tenants WHERE slug = :slug"), {"slug": unique_slug})
            db.commit()
        except:
            pass
        raise HTTPException(status_code=500, detail=f"Failed to create demo session: {str(e)}")

@app.post("/saas/tenant/{slug}/delete")
def delete_tenant_schema(slug: str, db: Session = Depends(get_db)):
    if not slug.startswith("demo_"):
        raise HTTPException(status_code=400, detail="Only temporary demo workspaces can be deleted.")
    try:
        db.execute(text("SET search_path TO public"))
        schema_name = sanitize_schema_name(slug)
        db.execute(text(f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE'))
        db.execute(text("DELETE FROM public.tenants WHERE slug = :slug"), {"slug": slug})
        db.commit()
        global_cache.clear()
        return {"status": "success", "message": "Demo session deleted."}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, detail=f"Failed to delete demo schema: {str(e)}")

@app.get("/saas/tenant/{slug}/status", response_model=TenantStatusResponse)
def saas_tenant_status(slug: str, request: Request, db: Session = Depends(get_db)):
    db.execute(text("SET search_path TO public"))
    tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
    if not tenant:
        raise HTTPException(status_code=404, detail="Institute not found.")
    
    if tenant.status == "suspended":
        raise HTTPException(
            status_code=403,
            detail="Access denied: This college workspace has been suspended by the platform administrator."
        )

    # Query active announcements
    active_announcements = db.query(Announcement).filter(Announcement.is_active == True).all()
    announcements_data = [{"id": a.id, "title": a.title, "message": a.message} for a in active_announcements]

    # If it is a temporary demo session, enforce session token verification
    if slug.startswith("demo_"):
        client_token = request.headers.get("X-Tenant-Session-Token") or request.query_params.get("session_token")
        if not tenant.session_token or tenant.session_token != client_token:
            raise HTTPException(status_code=403, detail="Access denied to this private demo workspace.")
    
    schema_name = sanitize_schema_name(slug)
    try:
        db.execute(text(f'SET search_path TO "{schema_name}", public'))
        settings = db.query(CollegeSettings).first()
        college_name = settings.college_name if settings else tenant.name
        logo_url = settings.logo_url if settings else None
        bg_url = settings.bg_url if settings else None
        threshold = settings.attendance_threshold if settings else 75
    except Exception:
        college_name = tenant.name
        logo_url = None
        bg_url = None
        threshold = 75
        
    return TenantStatusResponse(
        name=tenant.name,
        slug=tenant.slug,
        logo_url=logo_url,
        bg_url=bg_url,
        college_name=college_name,
        attendance_threshold=threshold,
        plan_tier=tenant.plan_tier or "starter",
        plan_duration=tenant.plan_duration or "monthly",
        plan_expires_at=tenant.plan_expires_at,
        announcements=announcements_data
    )

@app.post("/saas/tenant/demo/reset")
def reset_demo_tenant(db: Session = Depends(get_db)):
    try:
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == "demo").first()
        if not tenant:
            raise HTTPException(status_code=404, detail="Demo tenant not found.")
            
        # Switch search path to the demo tenant schema
        db.execute(text('SET search_path TO tenant_demo, public'))
        
        # Truncate tables in dependency order
        db.execute(text("TRUNCATE TABLE student_subjects CASCADE"))
        db.execute(text("TRUNCATE TABLE teacher_assignments CASCADE"))
        db.execute(text("TRUNCATE TABLE attendance CASCADE"))
        db.execute(text("TRUNCATE TABLE staff_attendance CASCADE"))
        db.execute(text("TRUNCATE TABLE staff_leaves CASCADE"))
        db.execute(text("TRUNCATE TABLE students CASCADE"))
        db.execute(text("TRUNCATE TABLE teachers CASCADE"))
        db.execute(text("TRUNCATE TABLE hod_classes CASCADE"))
        db.execute(text("TRUNCATE TABLE hods CASCADE"))
        db.execute(text("TRUNCATE TABLE subjects CASCADE"))
        db.execute(text("TRUNCATE TABLE departments CASCADE"))
        db.execute(text("TRUNCATE TABLE admins CASCADE"))
        db.execute(text("TRUNCATE TABLE college_settings CASCADE"))
        db.execute(text("TRUNCATE TABLE staff_face_data CASCADE"))
        db.execute(text("TRUNCATE TABLE holidays CASCADE"))
        db.execute(text("TRUNCATE TABLE notifications CASCADE"))
        db.execute(text("TRUNCATE TABLE activity_logs CASCADE"))

        # Re-seed CollegeSettings
        s = CollegeSettings(
            college_name="Demo College",
            college_short_name="DEMO",
            college_address="Pune, India",
            logo_url=None,
            bg_url=None,
            attendance_threshold=75,
            academic_year="2024-25"
        )
        db.add(s)
        db.flush()
        
        # Re-seed Admin
        admin_pwd = pbkdf2_sha256.hash("Admin@123")
        admin = Admin(name="Demo Admin", email="admin@example.com", password_hash=admin_pwd)
        db.add(admin)
        
        # Re-seed Department
        dept = Department(name="Computer Science & Engineering", code="CSE", description="CS and IT department")
        db.add(dept)
        db.flush()
        
        # Re-seed HOD (Manager)
        hod_pwd = pbkdf2_sha256.hash("Satish123")
        hod = HOD(name="Prof. Satish Patil", phone="9764996844", email="hod@example.com", department="Computer Science & Engineering", dept_id=dept.dept_id, password_hash=hod_pwd)
        db.add(hod)
        db.flush()
        
        # Re-seed Class
        cls = HodClass(hod_id=hod.hod_id, class_name="MCA-I", division="A", department="Computer Science & Engineering", dept_id=dept.dept_id, semester=2)
        db.add(cls)
        
        # Re-seed Teacher
        teacher_pwd = pbkdf2_sha256.hash("Teacher@123")
        teacher = Teacher(name="Prof. Jane Doe", phone="9876543210", email="teacher@example.com", password_hash=teacher_pwd, dept_id=dept.dept_id, must_change_password=False)
        db.add(teacher)
        db.flush()
        
        # Re-seed Student
        student_pwd = pbkdf2_sha256.hash("Test@123")
        student = Student(roll_no="24MCA1A02", prn="42456530002", name="Ghanashyam Auti", class_="MCA-I", semester=2, password_hash=student_pwd, must_change_password=False)
        db.add(student)
        db.flush()
        
        # Re-seed Subject
        subject = Subject(name="Advanced Java", code="CS-201", department="Computer Science & Engineering", dept_id=dept.dept_id)
        db.add(subject)
        db.flush()
        
        # Bind Student to Subject
        student.subjects.append(subject)
        
        # Re-seed Teacher Assignment
        assignment = TeacherAssignment(teacher_id=teacher.teacher_id, subject="Advanced Java", class_="MCA-I")
        db.add(assignment)
        
        db.commit()
        global_cache.clear()
        return {"status": "success", "message": "Demo data reset successfully."}
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to reset demo: {str(e)}")


app.include_router(auth.router)
app.include_router(admin.router)
app.include_router(hod.router)
app.include_router(teacher.router)
app.include_router(student.router)
app.include_router(leave.router)
app.include_router(super_admin.router)

# ── Startup cache warmup ──────────────────────────────────────────────────────
import threading
import time as _time

def _warmup_cache():
    """Pre-populate expensive caches in a background thread so first request is instant."""
    _time.sleep(1.5)  # let the server finish starting and seeding demo tenant
    try:
        db = SessionLocal()
        # Set search path to demo tenant schema for warmup
        try:
            db.execute(text("SET search_path TO tenant_demo, public"))
        except Exception:
            pass
            
        from app.routers.admin import admin_overview, public_settings, public_stats, list_departments
        fake_user = {"sub": "warmup", "role": "admin", "name": "Warmup"}
        
        print("[WARMUP] Pre-populating caches...")
        t0 = _time.monotonic()
        
        # Warmup public endpoints (called on every page load)
        try:
            public_settings(db=db)
            print(f"[WARMUP] public-settings cached in {(_time.monotonic() - t0) * 1000:.0f}ms")
            
            t1 = _time.monotonic()
            public_stats(db=db)
            print(f"[WARMUP] public-stats cached in {(_time.monotonic() - t1) * 1000:.0f}ms")
            
            # Warmup admin overview (the heaviest endpoint)
            t2 = _time.monotonic()
            admin_overview(user=fake_user, db=db)
            print(f"[WARMUP] admin overview cached in {(_time.monotonic() - t2) * 1000:.0f}ms")
            
            # Warmup departments (called on many pages)
            t3 = _time.monotonic()
            list_departments(user=fake_user, db=db)
            print(f"[WARMUP] departments cached in {(_time.monotonic() - t3) * 1000:.0f}ms")
            
            total = (_time.monotonic() - t0) * 1000
            print(f"[WARMUP] All caches populated in {total:.0f}ms total")
        except Exception as e:
            print(f"[WARMUP] Skipped some warming because: {e}")
        db.close()
    except Exception as e:
        import traceback
        print(f"[WARMUP] Error: {e}")
        traceback.print_exc()

def cleanup_temp_demo_schemas():
    """Periodically delete temporary demo schemas older than 2 hours."""
    import time as _time_mod
    from datetime import datetime, timezone
    while True:
        try:
            db = SessionLocal()
            try:
                db.execute(text("SET search_path TO public"))
                res = db.execute(text("SELECT slug, created_at FROM public.tenants WHERE slug LIKE 'demo_%'")).all()
                now = datetime.now(timezone.utc)
                for row in res:
                    tenant_slug = row[0]
                    created_at = row[1]
                    if created_at:
                        if created_at.tzinfo is None:
                            created_at = created_at.replace(tzinfo=timezone.utc)
                        delta = (now - created_at).total_seconds()
                        if delta > 7200: # 2 hours
                            schema_name = sanitize_schema_name(tenant_slug)
                            print(f"[CLEANUP] Deleting expired demo tenant: {tenant_slug} ({schema_name})")
                            db.execute(text(f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE'))
                            db.execute(text("DELETE FROM public.tenants WHERE slug = :slug"), {"slug": tenant_slug})
                            db.commit()
            except Exception as e:
                print(f"[CLEANUP ERROR] {e}")
            finally:
                db.close()
        except Exception:
            pass
        _time_mod.sleep(1800) # Run every 30 minutes

@app.on_event("startup")
def start_background_threads():
    threading.Thread(target=_warmup_cache, daemon=True).start()
    threading.Thread(target=cleanup_temp_demo_schemas, daemon=True).start()

# ── Request timing middleware ─────────────────────────────────────────────────
import time as time_mod

@app.middleware("http")
async def timing_middleware(request: Request, call_next):
    start = time_mod.monotonic()
    response = await call_next(request)
    elapsed = (time_mod.monotonic() - start) * 1000
    if elapsed > 100:  # Log slow requests (>100ms)
        print(f"[SLOW] {request.method} {request.url.path} took {elapsed:.0f}ms")
    return response

@app.get("/")
def root():
    return {"message": "Attendly Multi-Tenant SaaS Attendance API v2.0"}
