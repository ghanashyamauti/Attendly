from app.database import SessionLocal
from sqlalchemy import text
db = SessionLocal()
try:
    db.execute(text("SET search_path TO public"))
    rows = db.execute(text("SELECT id, name, slug, session_token, created_at FROM public.tenants")).all()
    print("Tenants in database:")
    for r in rows:
        print(f"ID: {r[0]} | Name: {r[1]} | Slug: {r[2]} | Session Token: {r[3]} | Created At: {r[4]}")
except Exception as e:
    print("Error:", e)
finally:
    db.close()

