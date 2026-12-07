"""Получить Firebase ID-токен для ручной проверки API (curl / Swagger).

Использование:
    python scripts/get_id_token.py <API_KEY> <email> <пароль>

API_KEY — значение NEXT_PUBLIC_FIREBASE_API_KEY. Токен действует около часа.
Для эмулятора Auth: FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099.
"""
import json
import os
import sys
import urllib.request


def main() -> None:
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    api_key, email, password = sys.argv[1:4]
    emulator = os.environ.get("FIREBASE_AUTH_EMULATOR_HOST")
    base = f"http://{emulator}/identitytoolkit.googleapis.com" if emulator else "https://identitytoolkit.googleapis.com"
    request = urllib.request.Request(
        f"{base}/v1/accounts:signInWithPassword?key={api_key}",
        data=json.dumps({"email": email, "password": password, "returnSecureToken": True}).encode(),
        headers={"Content-Type": "application/json"},
    )
    with urllib.request.urlopen(request) as response:  # noqa: S310 — адрес фиксирован выше
        print(json.load(response)["idToken"])


if __name__ == "__main__":
    main()
