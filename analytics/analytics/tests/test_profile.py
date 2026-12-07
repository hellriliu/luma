from app.services.profile import LIKE_WEIGHT, PLAYLIST_WEIGHT, build_profile, track_weights
from tests.factories import catalog, make_listen


def by_id():
    return {t.id: t for t in catalog()}


def test_profile_none_without_data():
    assert build_profile([], by_id(), set(), set()) is None


def test_profile_ignores_unknown_tracks():
    assert build_profile([make_listen("ghost")], by_id(), set(), set()) is None


def test_full_listens_give_pure_genre():
    profile = build_profile([make_listen("t1"), make_listen("t2")], by_id(), set(), set())
    assert profile is not None
    assert profile["genres"] == {"ambient": 1.0}
    assert abs(profile["avgBpm"] - 67.0) < 0.01  # (70 + 64) / 2


def test_completion_weights_genres():
    # pop дослушан полностью, rock — на 25%: вес 1.0 против 0.25
    profile = build_profile([make_listen("t4", 100), make_listen("t7", 25)], by_id(), set(), set())
    assert profile is not None
    assert profile["genres"]["pop"] == round(1.0 / 1.25, 4)
    assert profile["genres"]["rock"] == round(0.25 / 1.25, 4)
    assert abs(sum(profile["genres"].values()) - 1.0) < 1e-3


def test_like_outweighs_listen():
    weights = track_weights([make_listen("t1", 100)], {"t1"}, set())
    assert weights["t1"] == 1.0 + LIKE_WEIGHT


def test_playlist_only_counts_less_and_like_not_double_counted():
    weights = track_weights([], {"t1"}, {"t1", "t2"})
    assert weights["t1"] == LIKE_WEIGHT          # лайк + плейлист = только лайк
    assert weights["t2"] == PLAYLIST_WEIGHT


def test_repeat_listens_accumulate():
    weights = track_weights([make_listen("t1"), make_listen("t1"), make_listen("t1", 50)], set(), set())
    assert weights["t1"] == 2.5


def test_likes_alone_build_profile():
    profile = build_profile([], by_id(), {"t5"}, set())
    assert profile is not None and profile["genres"] == {"pop": 1.0}
