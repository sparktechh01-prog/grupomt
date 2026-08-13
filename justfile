# Comandos de desenvolvimento local.

default:
	@just --list

bootstrap-api:
	cd api && pnpm run bootstrap

# Compose mínimo (serviço `noop` apenas para garantir arquivo válido).
compose-demo:
	docker compose -f compose.dev.yml --profile minimal up -d noop

dev-api port="3000":
	cd api && PORT={{port}} pnpm run start:dev

dev-web port="3010":
	cd web && pnpm dev -- -p {{port}}

# Exemplo quando API corre em localhost:3000 e token igual ao .env.example.
curl-health-demo:
	curl -sS -H "Authorization: Bearer change-me-demo-only-32chars-min" http://localhost:3000/api/health/so

# ── Produção: imagens Docker e migrações ───────────────────────────────────

build-api-image tag="greenbush-api:local":
	docker build -t {{tag}} ./api

build-web-image tag="greenbush-web:local" api_origin="http://localhost:3000":
	docker build --build-arg NEXT_PUBLIC_API_ORIGIN={{api_origin}} -t {{tag}} ./web

# Aplica `prisma migrate deploy` usando a MESMA imagem da API, contra a
# DATABASE_URL do env-file indicado — nunca corre automaticamente no
# arranque do container (ver comentário no topo de api/Dockerfile).
migrate-deploy image="greenbush-api:local" env_file="api/.env":
	docker run --rm --env-file {{env_file}} {{image}} pnpm exec prisma migrate deploy
