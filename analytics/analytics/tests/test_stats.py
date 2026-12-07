from datetime import date, datetime, timezone

from app.services.stats import activity_stats, artist_stats, genre_stats, listens_frame
from tests.factories import catalog, make_listen, make_track


def frame_for(listens):
    return listens_frame(listens, {t.id: t for t in catalog()})


def test_empty_frame():
    frame = frame_for([])
    assert genre_stats(frame) == [] and artist_stats(frame) == []
    result = activity_stats(frame, date(2026, 11, 1), date(2026, 11, 3), "UTC")
    assert [d["listens"] for d in result["byDay"]] == [0, 0, 0] and result["heatmap"] == []


def test_genre_shares():
    frame = frame_for([make_listen("t4"), make_listen("t5"), make_listen("t1")])
    stats = genre_stats(frame)
    assert stats[0]["genre"] == "pop" and stats[0]["count"] == 2
    assert abs(sum(s["share"] for s in stats) - 1.0) < 1e-3
    assert stats[0]["minutes"] == round(2 * 200 / 60, 1)


def test_unknown_tracks_skipped():
    assert genre_stats(frame_for([make_listen("ghost")])) == []


def test_top_artists_ordering_and_limit():
    tracks = {
        "x1": make_track(1, "pop", 100, .5, .5, .5, artist="a1"),
        "x2": make_track(2, "pop", 100, .5, .5, .5, artist="a2"),
    }
    tracks = {"x1": tracks["x1"].__class__(**{**tracks["x1"].__dict__, "id": "x1"}),
              "x2": tracks["x2"].__class__(**{**tracks["x2"].__dict__, "id": "x2"})}
    listens = [make_listen("x2"), make_listen("x2"), make_listen("x1")]
    frame = listens_frame(listens, tracks)
    top = artist_stats(frame, top=1)
    assert len(top) == 1 and top[0]["artistId"] == "a2" and top[0]["count"] == 2


def test_activity_timezone_shifts_day_and_hour():
    # 23:30 UTC 20 ноября = 01:30 21 ноября в Риге (UTC+2)
    when = datetime(2026, 11, 20, 23, 30, tzinfo=timezone.utc)
    frame = frame_for([make_listen("t1", when=when)])
    utc = activity_stats(frame, date(2026, 11, 19), date(2026, 11, 22), "UTC")
    riga = activity_stats(frame, date(2026, 11, 19), date(2026, 11, 22), "Europe/Riga")
    assert {d["date"]: d["listens"] for d in utc["byDay"]}["2026-11-20"] == 1
    assert {d["date"]: d["listens"] for d in riga["byDay"]}["2026-11-21"] == 1
    assert riga["heatmap"] == [{"weekday": 5, "hour": 1, "count": 1}]   # суббота, 01:xx


def test_activity_fills_missing_days_and_ignores_outside_period():
    frame = frame_for([make_listen("t1", when=datetime(2026, 12, 25, 10, 0, tzinfo=timezone.utc))])
    result = activity_stats(frame, date(2026, 11, 1), date(2026, 11, 30), "UTC")
    assert len(result["byDay"]) == 30 and sum(d["listens"] for d in result["byDay"]) == 0
