# gateway

Проект «API-шлюз»: единственная точка входа для фронтенда. Порт **3000**.

- `/api/auth/register`, `/api/auth/login` — оркестрация auth-service и core-service (с откатом регистрации).
- Остальные `/api/*` — проверка токена в auth-service и проксирование в core-service с заголовками личности.
- Ограничение частоты попыток входа (429), агрегированный `/health`, необязательная раздача собранного фронтенда (`STATIC_DIR`).
- Образ: `gateway/Dockerfile`. Переменные: `PORT`, `AUTH_URL`, `CORE_URL`, `INTERNAL_KEY`, `STATIC_DIR`.
