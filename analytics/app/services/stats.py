"""Статистика прослушиваний для графиков (pandas): жанры, исполнители, активность по дням и часам."""
from datetime import date

import pandas as pd

from app.domain import Listen, Track

COLUMNS = ["started_at", "listened_sec", "genre", "artist_id", "artist_name"]


def listens_frame(listens: list[Listen], tracks_by_id: dict[str, Track]) -> pd.DataFrame:
    """Таблица прослушиваний, обогащённая данными треков (удалённые из каталога пропускаются)."""
    rows = []
    for listen in listens:
        track = tracks_by_id.get(listen.track_id)
        if track is None:
            continue
        rows.append((listen.started_at, listen.listened_sec, track.genre, track.artist_id, track.artist_name))
    frame = pd.DataFrame(rows, columns=COLUMNS)
    if not frame.empty:
        frame["started_at"] = pd.to_datetime(frame["started_at"], utc=True)
    return frame


def genre_stats(frame: pd.DataFrame) -> list[dict[str, object]]:
    if frame.empty:
        return []
    grouped = frame.groupby("genre").agg(count=("genre", "size"), seconds=("listened_sec", "sum")).reset_index()
    total = int(grouped["count"].sum())
    grouped = grouped.sort_values(["count", "genre"], ascending=[False, True])
    return [
        {
            "genre": str(row.genre),
            "count": int(row.count),
            "minutes": round(float(row.seconds) / 60.0, 1),
            "share": round(int(row.count) / total, 4),
        }
        for row in grouped.itertuples()
    ]


def artist_stats(frame: pd.DataFrame, top: int = 10) -> list[dict[str, object]]:
    if frame.empty:
        return []
    grouped = (
        frame.groupby(["artist_id", "artist_name"])
        .agg(count=("artist_id", "size"), seconds=("listened_sec", "sum"))
        .reset_index()
        .sort_values(["count", "artist_name"], ascending=[False, True])
        .head(top)
    )
    return [
        {
            "artistId": str(row.artist_id),
            "artistName": str(row.artist_name),
            "count": int(row.count),
            "minutes": round(float(row.seconds) / 60.0, 1),
        }
        for row in grouped.itertuples()
    ]


def activity_stats(frame: pd.DataFrame, start: date, end: date, tz: str) -> dict[str, list[dict[str, object]]]:
    """Активность: по дням (без пропусков — нули тоже возвращаются) и «тепловая карта» день недели × час."""
    days = pd.date_range(start, end, freq="D")
    by_day = {d.date(): [0, 0.0] for d in days}
    heatmap: dict[tuple[int, int], int] = {}

    if not frame.empty:
        local = frame["started_at"].dt.tz_convert(tz)
        for moment, seconds in zip(local, frame["listened_sec"], strict=True):
            day = moment.date()
            if day not in by_day:
                continue  # вне запрошенного периода
            by_day[day][0] += 1
            by_day[day][1] += float(seconds)
            key = (int(moment.weekday()), int(moment.hour))
            heatmap[key] = heatmap.get(key, 0) + 1

    return {
        "byDay": [
            {"date": day.isoformat(), "listens": int(values[0]), "minutes": round(values[1] / 60.0, 1)}
            for day, values in by_day.items()
        ],
        "heatmap": [
            {"weekday": weekday, "hour": hour, "count": count}
            for (weekday, hour), count in sorted(heatmap.items())
        ],
    }
