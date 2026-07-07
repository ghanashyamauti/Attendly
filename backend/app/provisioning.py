from sqlalchemy import text
from sqlalchemy.orm import Session
from app.database import engine, Base, SessionLocal, sanitize_schema_name
from app.tenant_models import Tenant
from app.models import Admin, CollegeSettings
from app.auth import hash_password
import re

def check_tenant_exists(db: Session, slug: str) -> bool:
    return db.query(Tenant).filter(Tenant.slug == slug).first() is not None

def provision_tenant(name: str, slug: str, admin_email: str, admin_name: str, admin_password: str, plan_tier: str = "starter"):
    # 1. Clean the slug
    slug = re.sub(r'[^a-zA-Z0-9_]', '_', slug).lower()
    schema_name = sanitize_schema_name(slug)

    # 2. Check if tenant already exists in public table
    public_db = SessionLocal()
    try:
        public_db.execute(text("SET search_path TO public"))
        existing = public_db.query(Tenant).filter(Tenant.slug == slug).first()
        if existing:
            raise ValueError(f"Tenant with slug '{slug}' already exists.")

        # Create tenant record in public table
        tenant = Tenant(name=name, slug=slug, admin_email=admin_email, plan_tier=plan_tier)
        public_db.add(tenant)
        public_db.commit()
    except Exception as e:
        public_db.rollback()
        public_db.close()
        raise e

    # 3. Create schema and build tables
    try:
        with engine.begin() as conn:
            # Create schema
            conn.execute(text(f'CREATE SCHEMA IF NOT EXISTS "{schema_name}"'))
            # Set search path to ensure metadata is created in the new schema
            conn.execute(text(f'SET search_path TO "{schema_name}"'))
            # Create all tables (except those with explicit schema=public like Tenant)
            Base.metadata.create_all(bind=conn)

        # 4. Seed Admin and College Settings within the tenant schema
        tenant_db = SessionLocal()
        try:
            tenant_db.execute(text(f'SET search_path TO "{schema_name}", public'))
            
            # Create default admin
            admin_user = Admin(
                name=admin_name,
                email=admin_email,
                password_hash=hash_password(admin_password)
            )
            tenant_db.add(admin_user)

            # Create default college settings
            settings = CollegeSettings(
                college_name=name,
                college_short_name=slug.upper(),
                attendance_threshold=75,
                academic_year="2026-27"
            )
            tenant_db.add(settings)

            tenant_db.commit()
            print(f"[PROVISION] Tenant '{slug}' successfully provisioned with schema '{schema_name}'")
        except Exception as e:
            tenant_db.rollback()
            raise e
        finally:
            tenant_db.close()

    except Exception as e:
        # Rollback tenant creation in public if schema creation fails
        public_db = SessionLocal()
        try:
            public_db.execute(text("SET search_path TO public"))
            tenant = public_db.query(Tenant).filter(Tenant.slug == slug).first()
            if tenant:
                public_db.delete(tenant)
                public_db.commit()
        except:
            pass
        finally:
            public_db.close()
        raise e
