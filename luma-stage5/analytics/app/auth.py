"""Проверка Firebase ID-токена и ролей. Роль и блокировка берутся из Firestore (users/{uid}),
а не из токена: администратор может заблокировать пользователя, и токен перестаёт действовать сразу."""
from dataclasses import dataclass

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from firebase_admin import auth as firebase_auth

from app import repo
from app.firebase import get_db, init_firebase

_bearer = HTTPBearer(auto_error=False)


@dataclass(frozen=True)
class CurrentUser:
    uid: str
    role: str

    @property
    def is_admin(self) -> bool:
        return self.role == "admin"


def get_current_user(credentials: HTTPAuthorizationCredentials | None = Depends(_bearer)) -> CurrentUser:
    if credentials is None:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Требуется авторизация")

    init_firebase()
    try:
        decoded = firebase_auth.verify_id_token(credentials.credentials)
    except firebase_auth.CertificateFetchError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, "Сервис проверки токенов недоступен") from error
    except (ValueError, firebase_auth.InvalidIdTokenError) as error:  # просрочен, отозван, подделан
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Недействительный токен") from error

    uid = decoded.get("uid")
    if not isinstance(uid, str) or not uid:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Недействительный токен")

    profile = repo.load_user(get_db(), uid)
    if profile is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Профиль пользователя не найден")
    if profile.get("isBlocked") is True:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Аккаунт заблокирован")

    role = profile.get("role")
    return CurrentUser(uid=uid, role=role if isinstance(role, str) else "user")


def require_admin(user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    if not user.is_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Недостаточно прав")
    return user
