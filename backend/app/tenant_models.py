from sqlalchemy import Column, Integer, String, DateTime, Boolean
from sqlalchemy.sql import func
from app.database import Base

class Tenant(Base):
    __tablename__ = "tenants"
    __table_args__ = {"schema": "public"}  # Explicitly put in public schema

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    slug = Column(String, nullable=False, unique=True)
    admin_email = Column(String, nullable=False)
    status = Column(String, nullable=False, default="active")  # active, suspended
    session_token = Column(String, nullable=True)
    plan_tier = Column(String, nullable=False, default="starter")  # starter, pro, enterprise
    plan_start_date = Column(DateTime(timezone=True), server_default=func.now(), nullable=True)
    plan_expires_at = Column(DateTime(timezone=True), nullable=True)
    plan_duration = Column(String, nullable=True, default="monthly")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CustomPlanRequest(Base):
    __tablename__ = "custom_plan_requests"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    contact_number = Column(String, nullable=True)
    institution_name = Column(String, nullable=False)
    students_count = Column(Integer, nullable=False)
    requirements = Column(String, nullable=True)
    status = Column(String, nullable=False, default="pending")  # pending, reviewed
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SupportTicket(Base):
    __tablename__ = "support_tickets"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    email = Column(String, nullable=False)
    workspace_slug = Column(String, nullable=True)
    subject = Column(String, nullable=False)
    message = Column(String, nullable=False)
    status = Column(String, nullable=False, default="pending")  # pending, resolved
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Announcement(Base):
    __tablename__ = "announcements"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    title = Column(String, nullable=False)
    message = Column(String, nullable=False)
    is_active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class SuperAdminAuditLog(Base):
    __tablename__ = "superadmin_audit_logs"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    action = Column(String, nullable=False)
    target = Column(String, nullable=False)
    actor = Column(String, nullable=False, default="superadmin")
    ip_address = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class TenantBilling(Base):
    __tablename__ = "tenant_billings"
    __table_args__ = {"schema": "public"}

    id = Column(Integer, primary_key=True, autoincrement=True)
    tenant_slug = Column(String, nullable=False)
    amount = Column(Integer, nullable=False)  # in USD
    status = Column(String, nullable=False, default="unpaid")  # unpaid, paid, overdue
    billing_period = Column(String, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())



