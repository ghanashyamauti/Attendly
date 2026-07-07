import time
from typing import Dict, Any, Optional

class MemoryCache:
    def __init__(self, default_ttl: int = 60):
        self._cache: Dict[str, dict] = {}
        self._default_ttl = default_ttl  # seconds
        
    def _get_tenant_prefix(self) -> str:
        try:
            from app.database import tenant_context
            slug = tenant_context.get()
            return f"{slug}:" if slug else ""
        except Exception:
            return ""
        
    def get(self, key: str) -> Optional[Any]:
        t_key = self._get_tenant_prefix() + key
        entry = self._cache.get(t_key)
        if entry is None:
            return None
        if time.monotonic() > entry["expires"]:
            self._cache.pop(t_key, None)
            return None
        return entry["data"]
        
    def set(self, key: str, data: Any, ttl: Optional[int] = None):
        t_key = self._get_tenant_prefix() + key
        self._cache[t_key] = {
            "data": data,
            "expires": time.monotonic() + (ttl if ttl is not None else self._default_ttl)
        }
        
    def invalidate(self, prefix: str):
        t_prefix = self._get_tenant_prefix() + prefix
        keys_to_del = [k for k in self._cache.keys() if k.startswith(t_prefix)]
        for k in keys_to_del:
            self._cache.pop(k, None)
            
    def clear(self):
        self._cache.clear()

# TTL of 120 seconds — data stays cached for 2 minutes even after mutations
global_cache = MemoryCache(default_ttl=120)

