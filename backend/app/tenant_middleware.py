from starlette.middleware.base import BaseHTTPMiddleware
from fastapi import Request
from app.database import tenant_context
from jose import jwt
import os

SECRET_KEY = os.getenv("SECRET_KEY", "change-this-secret-key")
ALGORITHM = "HS256"

class TenantMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        tenant_id = ""

        # 1. Try to extract tenant from Authorization Bearer token first
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header.split(" ")[1]
            try:
                payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
                tenant_id = payload.get("tenant", "")
            except Exception:
                pass

        # 2. Fallback to X-Tenant-ID header
        if not tenant_id:
            tenant_id = request.headers.get("X-Tenant-ID", "")
            
        # 3. Fallback to query parameter (useful for PDFs, assets, or local testing)
        if not tenant_id:
            tenant_id = request.query_params.get("tenant", "")
            
        # Bind the tenant to the context
        token = tenant_context.set(tenant_id)
        try:
            response = await call_next(request)
            return response
        finally:
            tenant_context.reset(token)

