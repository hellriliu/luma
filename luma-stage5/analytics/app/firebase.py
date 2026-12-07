"""Инициализация Firebase Admin SDK. Учётные данные берутся из окружения:
GOOGLE_APPLICATION_CREDENTIALS (локально) или Workload Identity (Cloud Run).
Для эмуляторов SDK сам читает FIRESTORE_EMULATOR_HOST и FIREBASE_AUTH_EMULATOR_HOST."""
from functools import lru_cache

import firebase_admin
from google.cloud import firestore

from app.config import get_settings


@lru_cache
def init_firebase() -> None:
    if firebase_admin._apps:  # noqa: SLF001 — публичного способа проверки в SDK нет
        return
    project_id = get_settings().firebase_project_id
    firebase_admin.initialize_app(options={"projectId": project_id} if project_id else None)


@lru_cache
def get_db() -> firestore.Client:
    from firebase_admin import firestore as admin_firestore

    init_firebase()
    return admin_firestore.client()
