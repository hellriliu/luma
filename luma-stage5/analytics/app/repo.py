"""Доступ к Firestore (Admin SDK обходит Security Rules — поэтому все проверки прав
выполняются в API до обращения к данным). Преобразование документов в домен."""
from collections.abc import Iterable
from datetime import datetime, timezone
from typing import Any

from google.api_core.exceptions import NotFound
from google.cloud import firestore
from google.cloud.firestore_v1.base_query import FieldFilter

from app.domain import Listen, ProfileData, Track

BATCH_SIZE = 400  # лимит Firestore — 500 операций в пакете
IN_CHUNK = 100


# ---------- чтение значений ----------
def _num(value: Any, default: float = 0.0) -> float:
    return float(value) if isinstance(value, (int, float)) and not isinstance(value, bool) else default


def _str(value: Any, default: str = "") -> str:
    return value if isinstance(value, str) else default


def _str_list(value: Any) -> list[str]:
    return [v for v in value if isinstance(v, str)] if isinstance(value, list) else []


def track_from_doc(doc: firestore.DocumentSnapshot) -> Track:
    d = doc.to_dict() or {}
    return Track(
        id=doc.id,
        title=_str(d.get("title")),
        artist_id=_str(d.get("artistId")),
        artist_name=_str(d.get("artistName")),
        genre=_str(d.get("genre")),
        bpm=_num(d.get("bpm")),
        energy=_num(d.get("energy")),
        danceability=_num(d.get("danceability")),
        acousticness=_num(d.get("acousticness")),
        duration_sec=_num(d.get("durationSec")),
        plays_count=int(_num(d.get("playsCount"))),
    )


def listen_from_doc(doc: firestore.DocumentSnapshot) -> Listen | None:
    d = doc.to_dict() or {}
    started = d.get("startedAt")
    user_id, track_id = _str(d.get("userId")), _str(d.get("trackId"))
    if not isinstance(started, datetime) or not user_id or not track_id:
        return None  # повреждённая запись пропускается
    if started.tzinfo is None:
        started = started.replace(tzinfo=timezone.utc)
    return Listen(
        user_id=user_id,
        track_id=track_id,
        started_at=started,
        listened_sec=_num(d.get("listenedSec")),
        completion_percent=_num(d.get("completionPercent")),
        is_repeat=d.get("isRepeat") is True,
        skipped=d.get("skipped") is True,
    )


# ---------- чтение ----------
def load_user(db: firestore.Client, uid: str) -> dict[str, Any] | None:
    snapshot = db.collection("users").document(uid).get()
    return snapshot.to_dict() if snapshot.exists else None


def load_user_ids(db: firestore.Client) -> set[str]:
    return {d.id for d in db.collection("users").select([]).stream()}


def load_tracks(db: firestore.Client) -> list[Track]:
    return [track_from_doc(d) for d in db.collection("tracks").stream()]


def load_tracks_by_ids(db: firestore.Client, ids: Iterable[str]) -> dict[str, Track]:
    unique = sorted(set(ids))
    result: dict[str, Track] = {}
    for i in range(0, len(unique), IN_CHUNK):
        refs = [db.collection("tracks").document(track_id) for track_id in unique[i : i + IN_CHUNK]]
        for snapshot in db.get_all(refs):
            if snapshot.exists:
                result[snapshot.id] = track_from_doc(snapshot)
    return result


def load_listens(
    db: firestore.Client,
    uid: str,
    start: datetime | None = None,
    end: datetime | None = None,
    limit: int | None = None,
) -> list[Listen]:
    """Прослушивания пользователя, свежие первыми (индекс userId + startedAt)."""
    query = db.collection("listens").where(filter=FieldFilter("userId", "==", uid))
    if start is not None:
        query = query.where(filter=FieldFilter("startedAt", ">=", start))
    if end is not None:
        query = query.where(filter=FieldFilter("startedAt", "<", end))
    query = query.order_by("startedAt", direction=firestore.Query.DESCENDING)
    if limit is not None:
        query = query.limit(limit)
    return [item for item in (listen_from_doc(d) for d in query.stream()) if item is not None]


def load_all_listens(db: firestore.Client) -> list[Listen]:
    return [item for item in (listen_from_doc(d) for d in db.collection("listens").stream()) if item is not None]


def load_playlist_tracks(db: firestore.Client, uid: str) -> tuple[set[str], set[str]]:
    """(лайкнутые треки, треки в остальных плейлистах) пользователя."""
    liked: set[str] = set()
    playlisted: set[str] = set()
    query = db.collection("playlists").where(filter=FieldFilter("ownerId", "==", uid))
    for doc in query.stream():
        d = doc.to_dict() or {}
        (liked if d.get("isSystem") is True else playlisted).update(_str_list(d.get("trackIds")))
    return liked, playlisted


def load_playlists_by_owner(db: firestore.Client) -> dict[str, tuple[set[str], set[str]]]:
    result: dict[str, tuple[set[str], set[str]]] = {}
    for doc in db.collection("playlists").stream():
        d = doc.to_dict() or {}
        owner = _str(d.get("ownerId"))
        if not owner:
            continue
        liked, playlisted = result.setdefault(owner, (set(), set()))
        (liked if d.get("isSystem") is True else playlisted).update(_str_list(d.get("trackIds")))
    return result


# ---------- запись (клиентам запрещена Security Rules, пишет только бэкенд) ----------
def save_profile(db: firestore.Client, uid: str, profile: ProfileData | None) -> None:
    try:
        db.collection("users").document(uid).update({"profile": profile})
    except NotFound:
        pass  # пользователь удалён во время расчёта


def save_recommendations(db: firestore.Client, uid: str, track_ids: list[str]) -> None:
    db.collection("recommendations").document(uid).set(
        {"userId": uid, "trackIds": track_ids, "generatedAt": firestore.SERVER_TIMESTAMP}
    )


def _batched_update(db: firestore.Client, collection: str, field: str, values: dict[str, Any]) -> None:
    items = list(values.items())
    for i in range(0, len(items), BATCH_SIZE):
        batch = db.batch()
        for doc_id, value in items[i : i + BATCH_SIZE]:
            batch.update(db.collection(collection).document(doc_id), {field: value})
        batch.commit()


def save_user_clusters(db: firestore.Client, clusters: dict[str, int]) -> None:
    _batched_update(db, "users", "clusterId", clusters)


def save_track_clusters(db: firestore.Client, clusters: dict[str, int]) -> None:
    _batched_update(db, "tracks", "clusterId", clusters)


def save_plays_counts(db: firestore.Client, counts: dict[str, int]) -> None:
    _batched_update(db, "tracks", "playsCount", counts)


# ---------- удаление данных пользователя (152-ФЗ) ----------
def _delete_query(db: firestore.Client, query: firestore.Query) -> int:
    deleted = 0
    while True:
        docs = list(query.limit(BATCH_SIZE).stream())
        if not docs:
            return deleted
        batch = db.batch()
        for doc in docs:
            batch.delete(doc.reference)
        batch.commit()
        deleted += len(docs)


def delete_user_data(db: firestore.Client, uid: str) -> None:
    """Удаляет все данные пользователя: прослушивания, плейлисты, рекомендации, профиль."""
    _delete_query(db, db.collection("listens").where(filter=FieldFilter("userId", "==", uid)))
    _delete_query(db, db.collection("playlists").where(filter=FieldFilter("ownerId", "==", uid)))
    db.collection("recommendations").document(uid).delete()
    db.collection("users").document(uid).delete()


# ---------- счётчики для мониторинга ----------
def count_all(db: firestore.Client, collection: str) -> int:
    return int(db.collection(collection).count(alias="n").get()[0][0].value)


def count_since(db: firestore.Client, collection: str, field: str, since: datetime) -> int:
    query = db.collection(collection).where(filter=FieldFilter(field, ">=", since))
    return int(query.count(alias="n").get()[0][0].value)
