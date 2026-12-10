FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /srv

COPY requirements.txt .
# pytest и httpx нужны только для тестов — в образ не ставим
RUN grep -v -E '^(pytest|httpx)' requirements.txt > requirements.prod.txt \
    && pip install -r requirements.prod.txt

COPY app ./app

# Запуск без root
RUN useradd --create-home appuser
USER appuser

# Cloud Run передаёт порт в переменной PORT
ENV PORT=8080
EXPOSE 8080
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT} --proxy-headers --forwarded-allow-ips='*'"]
