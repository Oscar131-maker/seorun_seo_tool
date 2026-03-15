"""Authentication Endpoints"""
from datetime import datetime, timedelta, timezone
import secrets

from fastapi import APIRouter, HTTPException, status, Depends
from fastapi.security import OAuth2PasswordBearer
import jwt

from app.config import settings
from app.schemas import LoginRequest, TokenOut

router = APIRouter(tags=["Auth"])

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

def create_access_token(data: dict, expires_delta: timedelta | None = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    return encoded_jwt

@router.post("/auth/login", response_model=TokenOut)
async def login(credentials: LoginRequest):
    """Authenticate user with credentials set in .env securely."""
    # Compare strings safely to prevent timing attacks
    is_valid_email = secrets.compare_digest(credentials.email, settings.admin_email)
    is_valid_password = secrets.compare_digest(credentials.password, settings.admin_password)

    if not (is_valid_email and is_valid_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Credenciales inválidas",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # valid auth
    access_token_expires = timedelta(minutes=settings.jwt_access_token_expire_minutes)
    access_token = create_access_token(
        data={"sub": credentials.email}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer"}

async def get_current_user(token: str = Depends(oauth2_scheme)):
    """Dependency to check if user has a valid access token."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])
        email: str = payload.get("sub")
        if email is None or not secrets.compare_digest(email, settings.admin_email):
            raise credentials_exception
    except jwt.InvalidTokenError:
        raise credentials_exception
    return email
