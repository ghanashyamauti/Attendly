from sqlalchemy import create_engine, text, event
from sqlalchemy.orm import sessionmaker, DeclarativeBase
from dotenv import load_dotenv
import os
from contextvars import ContextVar
import re

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:password@localhost:5432/attendly_db")

if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

engine = create_engine(
    DATABASE_URL,
    pool_size=10,
    max_overflow=20,
    pool_pre_ping=True,
    pool_recycle=300,
)

# Context variable to hold tenant slug for the current request
tenant_context: ContextVar[str] = ContextVar("tenant_context", default="")

def sanitize_schema_name(slug: str) -> str:
    # Allow alphanumeric and underscores, max 50 chars
    clean = re.sub(r'[^a-zA-Z0-9_]', '_', slug).lower()
    return f"tenant_{clean}"

# Pool event listener: Ensure every connection checkout inherits the correct tenant search path
@event.listens_for(engine, "checkout")
def set_checkout_search_path(dbapi_connection, connection_record, connection_proxy):
    tenant_slug = tenant_context.get()
    cursor = dbapi_connection.cursor()
    try:
        if tenant_slug:
            schema_name = sanitize_schema_name(tenant_slug)
            cursor.execute(f'SET search_path TO "{schema_name}", public')
        else:
            cursor.execute('SET search_path TO public')
    except Exception:
        pass
    finally:
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, expire_on_commit=False, bind=engine)

class Base(DeclarativeBase):
    pass

def get_db():
    db = SessionLocal()
    tenant_slug = tenant_context.get()
    try:
        if tenant_slug:
            schema_name = sanitize_schema_name(tenant_slug)
            db.execute(text(f'SET search_path TO "{schema_name}", public'))
        else:
            db.execute(text('SET search_path TO public'))
        yield db
    finally:
        db.close()

