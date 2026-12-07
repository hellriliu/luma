import numpy as np

from app.services.clustering import cluster
from app.services.features import genre_list, track_matrix
from tests.factories import catalog


def test_too_few_objects():
    assert cluster(np.array([[1.0, 2.0], [2.0, 3.0]]), 2, 8) is None


def test_catalog_splits_into_three_worlds():
    tracks = catalog()
    matrix = track_matrix(tracks, genre_list(tracks))
    result = cluster(matrix, 2, 6)
    assert result is not None
    assert result.k == 3                      # ambient / pop / rock
    assert result.silhouette > 0.5
    labels = {t.id: label for t, label in zip(tracks, result.labels)}
    assert labels["t1"] == labels["t2"] == labels["t3"]
    assert labels["t4"] == labels["t5"] == labels["t6"]
    assert labels["t7"] == labels["t8"] == labels["t9"]
    assert len({labels["t1"], labels["t4"], labels["t7"]}) == 3


def test_deterministic():
    tracks = catalog()
    matrix = track_matrix(tracks, genre_list(tracks))
    assert cluster(matrix, 2, 6).labels == cluster(matrix, 2, 6).labels


def test_k_is_limited_by_sample_size():
    matrix = np.array([[0.0, 0.0], [0.1, 0.0], [5.0, 5.0], [5.1, 5.0]])
    result = cluster(matrix, 2, 8)
    assert result is not None and 2 <= result.k <= 3


def test_identical_points_return_none():
    assert cluster(np.ones((5, 3)), 2, 4) is None
