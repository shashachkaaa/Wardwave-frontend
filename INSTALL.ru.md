# Интерфейс Wardwave

[Установка панели](https://github.com/shashachkaaa/Wardwave/blob/main/docs/install/wardwave.md) · [Миграция панели с Remnawave](https://github.com/shashachkaaa/Wardwave/blob/main/docs/migrate/remnawave.md)

## Новая установка

В стандартной установке [Dockerfile панели](https://github.com/shashachkaaa/WardwaveBackend/blob/main/Dockerfile) собирает интерфейс и включает его в образ backend. На новом Linux-сервере с Docker Compose v2, curl и OpenSSL замените домен и проверьте скрипт перед запуском.

```bash
curl -fsSL https://raw.githubusercontent.com/shashachkaaa/WardwaveBackend/main/install.sh -o install.sh
cat install.sh
```

```bash
bash install.sh panel.example.com
cd /opt/wardwave
docker compose ps
```

Настройте HTTPS на прокси с адресом панели `127.0.0.1:3000` по инструкции выше. Откройте домен, создайте первого администратора и проверьте повторный вход.

## Миграция с Remnawave

1. Сохраните локальные изменения оформления, настройки прокси и каталог старой статики, если он подключён отдельно. Перенесите панель по инструкции выше с сохранением базы, домена и секретов. При стандартной установке интерфейс обновится вместе с ней.
2. Если прокси ранее отдавал отдельную сборку, направьте запросы интерфейса и API на обновлённую панель. Уберите переопределение встроенной статики только после резервирования. Сбросьте кеш HTML на прокси и проверьте панель в приватном окне.
3. Войдите прежней учётной записью, откройте пользователей, ноды и редактор профилей. Если видите первичную регистрацию, проверьте адрес API и базу. При откате восстановите прокси и старую статику вместе с прежней версией панели и её БД по инструкции миграции.

## Проверка собственной сборки

В корне этого репозитория с Node.js 24 выполните команды из сборки backend.

```bash
npm ci --no-audit --no-fund
npm run start:build
test -s dist/index.html
```

Для своего образа запустите в корне WardwaveBackend `docker build --build-arg FRONTEND_REF=main -t wardwave-local:frontend .`. Вместо `main` можно указать опубликованный коммит Wardwave-frontend. Локальные изменения из соседнего каталога в образ не попадут.
