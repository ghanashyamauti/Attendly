import os
import json
from typing import List, Optional
from datetime import timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Request
from fastapi.security import HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel, field_validator

from app.database import get_db, sanitize_schema_name
from app.auth import bearer_scheme, decode_token, create_access_token, hash_password
from app.tenant_models import Tenant, CustomPlanRequest, SupportTicket, Announcement, SuperAdminAuditLog, TenantBilling
from app.models import Student, Teacher, HOD, Admin, Attendance
from app.cache import global_cache

router = APIRouter(prefix="/saas-superadmin", tags=["super-admin"])

# Pydantic Schemas
class SuperAdminLoginRequest(BaseModel):
    username: str
    password: str

class PlanChangeRequest(BaseModel):
    plan_tier: str
    plan_duration: Optional[str] = None
    plan_start_date: Optional[str] = None
    plan_expires_at: Optional[str] = None

class StatusChangeRequest(BaseModel):
    status: str

class AdminPasswordResetRequest(BaseModel):
    new_password: str

# Super Admin Role Check Dependency
def require_super_admin(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)) -> dict:
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "super_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access forbidden: Super Admin role required"
        )
    return payload

def log_superadmin_action(db: Session, action: str, target: str, actor: str, request: Request = None):
    try:
        db.execute(text("SET search_path TO public"))
        ip_addr = request.client.host if request and request.client else None
        log = SuperAdminAuditLog(
            action=action,
            target=target,
            actor=actor,
            ip_address=ip_addr
        )
        db.add(log)
        db.commit()
    except Exception as e:
        print(f"[AUDIT LOG ERROR] Failed to write log: {e}")



@router.post("/login")
def super_admin_login(payload: SuperAdminLoginRequest):
    env_user = os.getenv("SUPER_ADMIN_USERNAME", "superadmin")
    env_pass = os.getenv("SUPER_ADMIN_PASSWORD", "SuperAdmin@123")

    if payload.username != env_user or payload.password != env_pass:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Super Admin credentials"
        )

    token_data = {
        "sub": payload.username,
        "role": "super_admin"
    }
    token = create_access_token(token_data, expires_delta=timedelta(hours=8))
    return {
        "access_token": token,
        "token_type": "bearer",
        "username": payload.username,
        "role": "super_admin"
    }


@router.get("/stats")
def get_global_stats(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tenants = db.query(Tenant).all()
        
        total_tenants = len(tenants)
        total_students = 0
        total_teachers = 0
        total_attendance = 0

        for t in tenants:
            schema_name = sanitize_schema_name(t.slug)
            try:
                # Switch to tenant schema to read totals
                db.execute(text(f'SET search_path TO "{schema_name}", public'))
                total_students += db.query(Student).count()
                total_teachers += db.query(Teacher).count()
                total_attendance += db.query(Attendance).count()
            except Exception:
                pass # schema might not exist yet

        # Restore public path
        db.execute(text("SET search_path TO public"))

        return {
            "total_workspaces": total_tenants,
            "total_students": total_students,
            "total_teachers": total_teachers,
            "total_attendance_records": total_attendance
        }
    except Exception as e:
        raise HTTPException(500, f"Failed to compute SaaS stats: {str(e)}")


@router.get("/tenants")
def get_tenants_list(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tenants = db.query(Tenant).order_by(Tenant.created_at.desc()).all()
        result = []

        for t in tenants:
            schema_name = sanitize_schema_name(t.slug)
            student_count = 0
            teacher_count = 0
            hod_count = 0
            resolved_admin_email = t.admin_email
            resolved_admin_name = "College Admin"

            try:
                # Switch schema to fetch info
                db.execute(text(f'SET search_path TO "{schema_name}", public'))
                student_count = db.query(Student).count()
                teacher_count = db.query(Teacher).count()
                hod_count = db.query(HOD).count()
                
                # Fetch original admin info inside schema
                admin_row = db.query(Admin).first()
                if admin_row:
                    resolved_admin_name = admin_row.name
                    resolved_admin_email = admin_row.email
            except Exception:
                pass # schema missing

            result.append({
                "id": t.id,
                "name": t.name,
                "slug": t.slug,
                "admin_email": resolved_admin_email,
                "admin_name": resolved_admin_name,
                "plan_tier": t.plan_tier,
                "plan_duration": t.plan_duration or "monthly",
                "plan_start_date": t.plan_start_date,
                "plan_expires_at": t.plan_expires_at,
                "status": t.status,
                "created_at": t.created_at,
                "students_count": student_count,
                "teachers_count": teacher_count,
                "hods_count": hod_count
            })

        # Restore search path to public
        db.execute(text("SET search_path TO public"))
        return result
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch tenants: {str(e)}")


@router.post("/tenants/{slug}/change-plan")
def change_tenant_plan(
    slug: str,
    payload: PlanChangeRequest,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    from datetime import datetime
    try:
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
        if not tenant:
            raise HTTPException(404, "Tenant not found")
        
        tenant.plan_tier = payload.plan_tier
        if payload.plan_duration is not None:
            tenant.plan_duration = payload.plan_duration
            
        if payload.plan_start_date:
            try:
                clean_start = payload.plan_start_date.replace("Z", "+00:00")
                tenant.plan_start_date = datetime.fromisoformat(clean_start)
            except ValueError:
                raise HTTPException(400, "Invalid plan_start_date format. Must be ISO-8601.")
                
        if payload.plan_expires_at:
            try:
                clean_expiry = payload.plan_expires_at.replace("Z", "+00:00")
                tenant.plan_expires_at = datetime.fromisoformat(clean_expiry)
            except ValueError:
                raise HTTPException(400, "Invalid plan_expires_at format. Must be ISO-8601.")
        elif payload.plan_expires_at == "":
            tenant.plan_expires_at = None
            
        db.commit()
        
        log_superadmin_action(db, "change_workspace_plan", f"slug: {slug}, plan: {payload.plan_tier}, duration: {payload.plan_duration}", user.get("sub", "superadmin"), request)
        
        # Clear global caches to force reload status checks
        global_cache.clear()
        return {"status": "success", "message": f"Plan updated to {payload.plan_tier}"}
    except HTTPException:
        db.rollback()
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


@router.post("/tenants/{slug}/change-status")
def change_tenant_status(
    slug: str,
    payload: StatusChangeRequest,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
        if not tenant:
            raise HTTPException(404, "Tenant not found")
        
        tenant.status = payload.status
        db.commit()
        
        log_superadmin_action(db, "change_workspace_status", f"slug: {slug}, status: {payload.status}", user.get("sub", "superadmin"), request)
        
        global_cache.clear()
        return {"status": "success", "message": f"Workspace status updated to {payload.status}"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


@router.post("/tenants/{slug}/change-password")
def change_tenant_admin_password(
    slug: str,
    payload: AdminPasswordResetRequest,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
        if not tenant:
            raise HTTPException(404, "Tenant not found")
        
        schema_name = sanitize_schema_name(slug)
        db.execute(text(f'SET search_path TO "{schema_name}", public'))
        
        # Reset password of the first admin account or matching email
        admin_row = db.query(Admin).filter(Admin.email == tenant.admin_email).first()
        if not admin_row:
            admin_row = db.query(Admin).first()
            
        if not admin_row:
            raise HTTPException(404, "No admin accounts found in this workspace schema")
            
        admin_row.password_hash = hash_password(payload.new_password)
        if tenant.admin_email and admin_row.email != tenant.admin_email:
            admin_row.email = tenant.admin_email
            
        db.commit()
        
        log_superadmin_action(db, "reset_workspace_admin_password", f"slug: {slug}", user.get("sub", "superadmin"), request)
        global_cache.clear()
        
        # Restore public path
        db.execute(text("SET search_path TO public"))
        return {"status": "success", "message": "Admin password updated successfully"}
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        try:
            db.execute(text("SET search_path TO public"))
        except:
            pass
        raise HTTPException(500, str(e))


@router.delete("/tenants/{slug}")
def delete_tenant(
    slug: str,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
        if not tenant:
            raise HTTPException(404, "Tenant not found")
        
        # 1. Cascade Drop Schema
        schema_name = sanitize_schema_name(slug)
        db.execute(text(f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE'))
        
        # 2. Delete tenant row from tenants table
        db.delete(tenant)
        db.commit()
        
        log_superadmin_action(db, "delete_workspace", f"slug: {slug}", user.get("sub", "superadmin"), request)
        
        global_cache.clear()
        return {"status": "success", "message": f"Workspace {slug} cascade deleted successfully."}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, f"Cascade deletion failed: {str(e)}")


# ── College Schema Drill-down Details ──
@router.get("/tenants/{slug}/details")
def get_tenant_details(
    slug: str,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
        if not tenant:
            raise HTTPException(404, "Tenant not found")
        
        schema_name = sanitize_schema_name(slug)
        db.execute(text(f'SET search_path TO "{schema_name}", public'))

        # Fetch Admins
        admins = db.query(Admin).order_by(Admin.admin_id).all()
        admins_data = [{
            "id": a.admin_id,
            "name": a.name,
            "email": a.email,
            "phone_no": getattr(a, "phone_no", None),
            "created_at": getattr(a, "created_at", None)
        } for a in admins]

        # Fetch HODs
        hods = db.query(HOD).order_by(HOD.hod_id).all()
        hods_data = [{
            "id": h.hod_id,
            "name": h.name,
            "email": h.email,
            "phone_no": getattr(h, "phone", None),
            "department": h.dept_obj.name if h.dept_obj else h.department,
            "created_at": getattr(h, "created_at", None)
        } for h in hods]

        # Fetch Teachers
        teachers = db.query(Teacher).order_by(Teacher.teacher_id).all()
        teachers_data = [{
            "id": t.teacher_id,
            "name": t.name,
            "email": t.email,
            "teacher_code": getattr(t, "teacher_code", None),
            "department": t.dept_obj.name if t.dept_obj else getattr(t, "department", None),
            "created_at": getattr(t, "created_at", None)
        } for t in teachers]

        # Fetch Students
        students = db.query(Student).order_by(Student.student_id).all()
        students_data = [{
            "id": s.student_id,
            "name": s.name,
            "email": getattr(s, "email", None),
            "roll_no": s.roll_no,
            "department": getattr(s, "department", None),
            "created_at": getattr(s, "created_at", None)
        } for s in students]

        # Restore public path
        db.execute(text("SET search_path TO public"))

        return {
            "admins": admins_data,
            "hods": hods_data,
            "teachers": teachers_data,
            "students": students_data
        }
    except Exception as e:
        try:
            db.execute(text("SET search_path TO public"))
        except:
            pass
        raise HTTPException(500, f"Failed to retrieve tenant details: {str(e)}")


# ── Custom Plan Requests / Leads Monitoring ──
class CustomRequestStatusUpdate(BaseModel):
    status: str

@router.get("/custom-requests")
def get_custom_plan_requests(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        requests = db.query(CustomPlanRequest).order_by(CustomPlanRequest.created_at.desc()).all()
        return requests
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch requests: {str(e)}")

@router.post("/custom-requests/{id}/status")
def update_custom_plan_request_status(
    id: int,
    payload: CustomRequestStatusUpdate,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        req = db.query(CustomPlanRequest).filter(CustomPlanRequest.id == id).first()
        if not req:
            raise HTTPException(404, "Request not found")
        req.status = payload.status
        db.commit()
        
        log_superadmin_action(db, "update_lead_status", f"id: {id}, status: {payload.status}", user.get("sub", "superadmin"), request)
        
        return {"status": "success", "message": f"Request status updated to {payload.status}"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

@router.delete("/custom-requests/{id}")
def delete_custom_plan_request(
    id: int,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        req = db.query(CustomPlanRequest).filter(CustomPlanRequest.id == id).first()
        if not req:
            raise HTTPException(404, "Request not found")
        db.delete(req)
        db.commit()
        
        log_superadmin_action(db, "delete_lead_inquiry", f"id: {id}", user.get("sub", "superadmin"), request)
        
        return {"status": "success", "message": "Request deleted successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


# ── Support Tickets Monitoring ──
class SupportTicketStatusUpdate(BaseModel):
    status: str

@router.get("/support-tickets")
def get_support_tickets(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        tickets = db.query(SupportTicket).order_by(SupportTicket.created_at.desc()).all()
        return tickets
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch support tickets: {str(e)}")

@router.post("/support-tickets/{id}/status")
def update_support_ticket_status(
    id: int,
    payload: SupportTicketStatusUpdate,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        ticket = db.query(SupportTicket).filter(SupportTicket.id == id).first()
        if not ticket:
            raise HTTPException(404, "Ticket not found")
        ticket.status = payload.status
        db.commit()
        
        log_superadmin_action(db, "update_ticket_status", f"id: {id}, status: {payload.status}", user.get("sub", "superadmin"), request)
        
        return {"status": "success", "message": f"Ticket status updated to {payload.status}"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

@router.delete("/support-tickets/{id}")
def delete_support_ticket(
    id: int,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        ticket = db.query(SupportTicket).filter(SupportTicket.id == id).first()
        if not ticket:
            raise HTTPException(404, "Ticket not found")
        db.delete(ticket)
        db.commit()
        
        log_superadmin_action(db, "delete_support_ticket", f"id: {id}", user.get("sub", "superadmin"), request)
        
        return {"status": "success", "message": "Ticket deleted successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


# ── Announcements Schemas & Endpoints ──
class AnnouncementPayload(BaseModel):
    title: str
    message: str

    @field_validator("title")
    @classmethod
    def validate_title(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Announcement title must be at least 3 characters")
        return v

    @field_validator("message")
    @classmethod
    def validate_message(cls, v):
        if len(v.strip()) < 10:
            raise ValueError("Announcement message must be at least 10 characters")
        return v

@router.get("/announcements")
def get_announcements(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        alerts = db.query(Announcement).order_by(Announcement.created_at.desc()).all()
        return alerts
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch announcements: {str(e)}")

@router.post("/announcements")
def create_announcement(
    payload: AnnouncementPayload,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        new_alert = Announcement(
            title=payload.title,
            message=payload.message,
            is_active=True
        )
        db.add(new_alert)
        db.commit()
        log_superadmin_action(db, "create_announcement", f"title: {payload.title}", user.get("sub", "superadmin"), request)
        return {"status": "success", "message": "Announcement created successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

@router.post("/announcements/{id}/toggle")
def toggle_announcement(
    id: int,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        alert = db.query(Announcement).filter(Announcement.id == id).first()
        if not alert:
            raise HTTPException(404, "Announcement not found")
        alert.is_active = not alert.is_active
        db.commit()
        log_superadmin_action(db, "toggle_announcement", f"id: {id}, is_active: {alert.is_active}", user.get("sub", "superadmin"), request)
        return {"status": "success", "message": f"Announcement status toggled"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))

@router.delete("/announcements/{id}")
def delete_announcement(
    id: int,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        alert = db.query(Announcement).filter(Announcement.id == id).first()
        if not alert:
            raise HTTPException(404, "Announcement not found")
        db.delete(alert)
        db.commit()
        log_superadmin_action(db, "delete_announcement", f"id: {id}", user.get("sub", "superadmin"), request)
        return {"status": "success", "message": "Announcement deleted successfully"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


# ── Security Audit Logs Endpoints ──
@router.get("/audit-logs")
def get_audit_logs(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        logs = db.query(SuperAdminAuditLog).order_by(SuperAdminAuditLog.created_at.desc()).all()
        return logs
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch audit logs: {str(e)}")


# ── Billing Invoices Schemas & Endpoints ──
class BillingStatusUpdate(BaseModel):
    status: str

@router.get("/billing")
def get_billing_invoices(
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        # Seed simulated invoices if table is empty
        count = db.query(TenantBilling).count()
        if count == 0:
            tenants = db.query(Tenant).filter(Tenant.plan_tier != "starter").all()
            for t in tenants:
                bill1 = TenantBilling(
                    tenant_slug=t.slug,
                    amount=99 if t.plan_tier == "pro" else 499,
                    status="paid",
                    billing_period="May 2026"
                )
                bill2 = TenantBilling(
                    tenant_slug=t.slug,
                    amount=99 if t.plan_tier == "pro" else 499,
                    status="unpaid",
                    billing_period="June 2026"
                )
                db.add(bill1)
                db.add(bill2)
            db.commit()
            
        invoices = db.query(TenantBilling).order_by(TenantBilling.created_at.desc()).all()
        return invoices
    except Exception as e:
        raise HTTPException(500, f"Failed to fetch billing invoices: {str(e)}")

@router.post("/billing/{id}/status")
def update_billing_invoice_status(
    id: int,
    payload: BillingStatusUpdate,
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        db.execute(text("SET search_path TO public"))
        invoice = db.query(TenantBilling).filter(TenantBilling.id == id).first()
        if not invoice:
            raise HTTPException(404, "Invoice not found")
        invoice.status = payload.status
        db.commit()
        log_superadmin_action(db, "update_invoice_status", f"id: {id}, status: {payload.status}", user.get("sub", "superadmin"), request)
        return {"status": "success", "message": f"Invoice status set to {payload.status}"}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


# ── System Maintenance Endpoints ──
@router.post("/maintenance/purge-demos")
def purge_old_demo_workspaces(
    request: Request,
    user: dict = Depends(require_super_admin),
    db: Session = Depends(get_db)
):
    try:
        from datetime import datetime, timezone, timedelta
        db.execute(text("SET search_path TO public"))
        cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
        old_demos = db.query(Tenant).filter(Tenant.slug.like("demo_%")).filter(Tenant.created_at < cutoff).all()
        
        purged_count = 0
        for d in old_demos:
            schema_name = sanitize_schema_name(d.slug)
            db.execute(text(f'DROP SCHEMA IF EXISTS "{schema_name}" CASCADE'))
            db.delete(d)
            purged_count += 1
            
        db.commit()
        global_cache.clear()
        
        log_superadmin_action(db, "purge_old_demos", f"Purged {purged_count} demo workspaces", user.get("sub", "superadmin"), request)
        
        return {"status": "success", "message": f"Successfully purged {purged_count} demo workspaces older than 24 hours."}
    except Exception as e:
        db.rollback()
        raise HTTPException(500, str(e))


