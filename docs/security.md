# Security

Security is non-negotiable in a financial platform. This doc covers every layer.

---

## Authentication

### JWT (JSON Web Tokens)

- Algorithm: `HS256`
- Access token expiry: **60 minutes**
- Refresh token expiry: **7 days** (stored in `httpOnly` cookie)
- Token signed with a 256-bit random `SECRET_KEY` from environment

```python
# app/core/security.py
from jose import jwt
from datetime import datetime, timedelta

def create_access_token(user_id: str) -> str:
    expire = datetime.utcnow() + timedelta(minutes=60)
    return jwt.encode(
        {"sub": user_id, "exp": expire},
        settings.SECRET_KEY,
        algorithm="HS256"
    )
```

### Password Hashing

```python
from passlib.context import CryptContext
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)
```

**Never store plain text passwords. Never log passwords.**

---

## Rate Limiting

Prevent abuse and brute-force attacks.

| Endpoint | Limit |
|----------|-------|
| `POST /auth/login` | 5 requests / minute / IP |
| `POST /auth/register` | 3 requests / minute / IP |
| `POST /ai/chat` | 20 requests / minute / user |
| General API | 100 requests / minute / user |

Implementation using `slowapi`:

```python
from slowapi import Limiter
from slowapi.util import get_remote_address

limiter = Limiter(key_func=get_remote_address)

@router.post("/auth/login")
@limiter.limit("5/minute")
async def login(request: Request, ...):
    ...
```

---

## Input Validation

All inputs validated by Pydantic v2 before reaching business logic.

```python
# schemas/alert.py
from pydantic import BaseModel, field_validator
import re

VALID_SYMBOL = re.compile(r'^[A-Z0-9\-]{1,20}$')

class AlertCreate(BaseModel):
    symbol: str
    condition: str
    params: dict

    @field_validator('symbol')
    @classmethod
    def validate_symbol(cls, v):
        if not VALID_SYMBOL.match(v):
            raise ValueError('Invalid stock symbol format')
        return v.upper()
```

---

## Secure WebSockets

- All WebSocket connections require a valid JWT passed as a query param:
  `ws://host/ws/{user_id}?token=eyJ...`
- Server validates token before upgrading connection
- Connections are tracked per user; a user can only see their own data

```python
@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str, token: str):
    user = verify_token(token)
    if not user or user.id != user_id:
        await websocket.close(code=4401)
        return
    ...
```

---

## RBAC (Role-Based Access Control)

| Role | Permissions |
|------|------------|
| `user` | Own data only — watchlists, alerts, portfolio |
| `admin` | Read all users, manage symbols, view system metrics |

```python
# app/core/dependencies.py
def require_role(role: str):
    def _checker(current_user: User = Depends(get_current_user)):
        if current_user.role != role:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return current_user
    return _checker

# Usage in route
@router.get("/admin/users", dependencies=[Depends(require_role("admin"))])
async def list_users(): ...
```

---

## CORS Policy

```python
# app/main.py
from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://tradepulse.ai", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
```

Never use `allow_origins=["*"]` in production.

---

## Security Checklist

- [ ] All secrets in environment variables, never in code
- [ ] `.env` in `.gitignore`
- [ ] HTTPS enforced in production (Nginx + Let's Encrypt)
- [ ] SQL injection prevented by SQLAlchemy ORM (no raw string queries)
- [ ] XSS prevented by React's default escaping
- [ ] Rate limiting on auth endpoints
- [ ] Passwords hashed with bcrypt
- [ ] JWT expiry enforced
- [ ] WebSocket connections authenticated
- [ ] Admin routes protected by RBAC
- [ ] Dependency audit: `pip-audit` (backend), `pnpm audit` (frontend)
