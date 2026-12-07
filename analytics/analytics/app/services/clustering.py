"""Кластеризация K-Means: StandardScaler, число кластеров k выбирается по silhouette score."""
import warnings
from dataclasses import dataclass

import numpy as np
from sklearn.cluster import KMeans
from sklearn.exceptions import ConvergenceWarning
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler


@dataclass(frozen=True)
class ClusterResult:
    labels: list[int]
    k: int
    silhouette: float


def cluster(matrix: np.ndarray, k_min: int, k_max: int, random_state: int = 42) -> ClusterResult | None:
    """None — если объектов слишком мало (нужно ≥ 3) или разделить их на кластеры не удаётся."""
    n = matrix.shape[0]
    if n < 3:
        return None

    scaled = StandardScaler().fit_transform(matrix)
    best: ClusterResult | None = None

    # silhouette определён при 2 ≤ k ≤ n − 1
    for k in range(max(2, k_min), min(k_max, n - 1) + 1):
        with warnings.catch_warnings():
            # одинаковые точки — штатная ситуация для малых данных, обрабатывается ниже
            warnings.simplefilter("ignore", ConvergenceWarning)
            model = KMeans(n_clusters=k, n_init=10, random_state=random_state).fit(scaled)
        labels = model.labels_
        if len(set(labels.tolist())) < 2:
            continue
        score = float(silhouette_score(scaled, labels))
        if best is None or score > best.silhouette:
            best = ClusterResult([int(x) for x in labels], k, score)
    return best
