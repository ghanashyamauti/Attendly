from sqlalchemy.orm import Session
from sqlalchemy import text
from fastapi import HTTPException
from app.database import tenant_context, sanitize_schema_name
from app.tenant_models import Tenant
from app.models import Student, Teacher, HOD

def get_active_plan(db: Session) -> str:
    slug = tenant_context.get()
    if not slug:
        return "starter"
        
    try:
        # Switch search path to public to query tenants table
        db.execute(text("SET search_path TO public"))
        tenant = db.query(Tenant).filter(Tenant.slug == slug).first()
        
        # Restore connection search path back to the tenant schema
        schema_name = sanitize_schema_name(slug)
        db.execute(text(f'SET search_path TO "{schema_name}", public'))
        
        if tenant and tenant.plan_tier:
            return tenant.plan_tier
    except Exception as e:
        print(f"[PRICING LIMITS ERROR] Failed to fetch active plan: {e}")
        try:
            schema_name = sanitize_schema_name(slug)
            db.execute(text(f'SET search_path TO "{schema_name}", public'))
        except:
            pass
            
    return "starter"

def check_pricing_limit(db: Session, resource_type: str, count_to_add: int = 1):
    slug = tenant_context.get()
    if not slug:
        return # Skip checks if not in a tenant context (e.g. public endpoints)
        
    plan = get_active_plan(db)
    if plan != "starter":
        return # Pro and Enterprise have unlimited resources
        
    if resource_type == "students":
        current_count = db.query(Student).count()
        if current_count + count_to_add > 100:
            raise HTTPException(
                status_code=403,
                detail=f"Starter plan limit exceeded. Maximum of 100 students allowed. Currently have {current_count}. Please upgrade to Pro."
            )
            
    elif resource_type == "teachers":
        current_count = db.query(Teacher).count()
        if current_count + count_to_add > 5:
            raise HTTPException(
                status_code=403,
                detail=f"Starter plan limit exceeded. Maximum of 5 teachers allowed. Currently have {current_count}. Please upgrade to Pro."
            )
            
    elif resource_type == "hods":
        current_count = db.query(HOD).count()
        if current_count + count_to_add > 1:
            raise HTTPException(
                status_code=403,
                detail=f"Starter plan limit exceeded. Maximum of 1 Manager (HOD) allowed. Currently have {current_count}. Please upgrade to Pro."
            )
            
    elif resource_type == "branding":
        raise HTTPException(
            status_code=403,
            detail="Branding customization (logo / background covers) is only available on Pro and Enterprise plans. Please upgrade to Pro."
        )
