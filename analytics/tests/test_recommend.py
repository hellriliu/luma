from app.services.profile import build_profile
from app.services.recommend import (
    STRATEGY_COLD_START, STRATEGY_PERSONALIZED, cosine_similarity, recommend,
)
import numpy as np

from tests.factories import catalog, make_listen


def test_cosine_basic_and_zero_vector():
    matrix = np.array([[1.0, 0.0], [0.0, 1.0], [0.0, 0.0]])
    sims = cosine_similarity(np.array([1.0, 0.0]), matrix)
    assert list(np.round(sims, 3)) == [1.0, 0.0, 0.0]
    assert list(cosine_similarity(np.zeros(2), matrix)) == [0.0, 0.0, 0.0]


def test_personalized_prefers_similar_genre_and_excludes_listened():
    tracks = catalog()
    by_id = {t.id: t for t in tracks}
    listens = [make_listen("t4"), make_listen("t5")]  # любит pop
    profile = build_profile(listens, by_id, set(), set())
    rec = recommend(profile, tracks, {"t4", "t5"}, listen_count=10, favorite_genre=None, min_listens=10, size=3)
    assert rec.strategy == STRATEGY_PERSONALIZED
    assert "t4" not in rec.track_ids and "t5" not in rec.track_ids
    assert rec.track_ids[0] == "t6"  # единственный непрослушанный pop — самый похожий


def test_personalized_ranks_whole_world_before_others():
    tracks = catalog()
    by_id = {t.id: t for t in tracks}
    profile = build_profile([make_listen("t1"), make_listen("t2")], by_id, set(), set())  # ambient
    rec = recommend(profile, tracks, {"t1", "t2"}, 20, None, 10, 5)
    assert rec.track_ids[0] == "t3"
    assert len(rec.track_ids) == 5


def test_cold_start_uses_favorite_genre_then_popular():
    tracks = catalog()
    rec = recommend(None, tracks, set(), listen_count=0, favorite_genre="rock", min_listens=10, size=5)
    assert rec.strategy == STRATEGY_COLD_START
    # сначала rock по популярности (t7=7, t9=4, t8=3), затем остальные по популярности (t5=30, t4=20)
    assert rec.track_ids == ["t7", "t9", "t8", "t5", "t4"]


def test_cold_start_without_genre_is_global_popular():
    rec = recommend(None, catalog(), set(), 0, None, 10, 3)
    assert rec.track_ids == ["t5", "t4", "t6"]


def test_few_listens_triggers_cold_start_even_with_profile():
    tracks = catalog()
    by_id = {t.id: t for t in tracks}
    profile = build_profile([make_listen("t1")], by_id, set(), set())
    rec = recommend(profile, tracks, {"t1"}, listen_count=1, favorite_genre="pop", min_listens=10, size=2)
    assert rec.strategy == STRATEGY_COLD_START
    assert "t1" not in rec.track_ids and rec.track_ids[0] == "t5"


def test_cold_start_excludes_listened():
    rec = recommend(None, catalog(), {"t5"}, 0, "pop", 10, 3)
    assert "t5" not in rec.track_ids and rec.track_ids[0] == "t4"
