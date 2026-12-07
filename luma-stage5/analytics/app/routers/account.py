from fastapi import APIRouter, Depends, Response, status
from firebase_admin import auth as firebase_auth
from google.cloud import firestore

from app import repo
from app.auth import CurrentUser, get_current_user
from app.firebase import get_db
from app.schemas import ErrorResponse

router = APIRouter(prefix="/api", tags=["account"])


@router.delete(
    "/account",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={401: {"model": ErrorResponse}, 403: {"model": ErrorResponse}},
    summary="Удалить аккаунт и все данные пользователя (152-ФЗ)",
)
def delete_account(
    user: CurrentUser = Depends(get_current_user),
    db: firestore.Client = Depends(get_db),
) -> Response:
    """Данные удаляются раньше учётной записи: если что-то пойдёт не так,
    пользователь сможет повторить запрос (его вход ещё действует)."""
    repo.delete_user_data(db, user.uid)
    try:
        firebase_auth.delete_user(user.uid)
    except firebase_auth.UserNotFoundError:
        pass
    return Response(status_code=status.HTTP_204_NO_CONTENT)
