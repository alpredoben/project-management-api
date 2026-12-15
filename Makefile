.DEFAULT_GOAL := help

.PHONY: dev-network dev-check-env dev-check-sysctl dev-up dev-up-no-cache \
	dev-rebuild-app dev-build-no-cache dev-restart dev-restart-app dev-restart-queue \
	dev-logs dev-log-app dev-log-opensearch dev-diagnose-opensearch \
	dev-down dev-down-all dev-status \
	dev-compose-migrate dev-compose-migrate-revert dev-compose-seed dev-local-migrate \
	dev-redis-healthcheck dev-fresh-run \
	clean-images help


# SERVICE NAME
SERVICE_DEV_NAME = pm-api-dev

# Environment files
ENV_DEV = .env.dev
ENV_PROD = .env.prod

# Project names
PROJECT_DEV = pm-project-dev
PROJECT_PROD = pm-project-prod

# Compose files
COMPOSE_DEV = docker-compose.dev.yml
COMPOSE_PROD = docker-compose.prod.yml

# Network Names
NETWORK_DEV = pm-network-dev
NETWORK_PROD = pm-network-prod

# Container Name Development
CONTAINER_API_DEV = pm-api-dev

# Container Name Production
CONTAINER_API_PROD = pm-api-prod

# Global variables
# Waktu tunggu (detik) sampai semua service sehat saat `make dev-up`.
# Start pertama OpenSearch pada volume baru bisa lambat, jadi nilainya dibuat longgar.
HEALTHCHECK_TIMEOUT = 240

# Perintah compose development yang dipakai berulang
COMPOSE_DEV_CMD = docker compose -p $(PROJECT_DEV) --env-file $(ENV_DEV) -f $(COMPOSE_DEV)

# Check and create network if not exists
dev-network:
	docker network inspect $(NETWORK_DEV) >/dev/null 2>&1 || \
		docker network create $(NETWORK_DEV)

# Check environment variables
dev-check-env:
	@test -f $(ENV_DEV) || (echo "!! File $(ENV_DEV) untuk infrastruktur tidak ditemukan" && exit 1)

# Cek vm.max_map_count (wajib >= 262144 untuk OpenSearch).
# Dijalankan manual di Linux native. Di Docker Desktop/WSL2 nilainya ada di VM Docker,
# jalankan: wsl -d docker-desktop sysctl vm.max_map_count
dev-check-sysctl:
	@test "$$(sysctl -n vm.max_map_count)" -ge 262144 || \
		(echo "!! vm.max_map_count < 262144. Jalankan: sudo sysctl -w vm.max_map_count=262144" && exit 1)
	@echo ">> vm.max_map_count OK"

# Start development infrastructure (menunggu semua service sehat)
dev-up: dev-check-env dev-network
	$(COMPOSE_DEV_CMD) up -d --force-recreate --remove-orphans --renew-anon-volumes --wait --wait-timeout $(HEALTHCHECK_TIMEOUT)

dev-rebuild-app:
	$(COMPOSE_DEV_CMD) up -d --build $(CONTAINER_API_DEV)

# Build development image without cache
dev-build-no-cache: dev-check-env dev-network
	$(COMPOSE_DEV_CMD) build --no-cache

# Build and start development infrastructure without cache
dev-up-no-cache: dev-check-env dev-network
	$(COMPOSE_DEV_CMD) build --no-cache
	$(COMPOSE_DEV_CMD) up -d --force-recreate --remove-orphans --wait --wait-timeout $(HEALTHCHECK_TIMEOUT)

dev-restart: dev-check-env
	$(COMPOSE_DEV_CMD) up -d --force-recreate --remove-orphans

dev-logs:
	$(COMPOSE_DEV_CMD) logs -f

dev-log-app:
	$(COMPOSE_DEV_CMD) logs -f $(CONTAINER_API_DEV)

dev-down:
	$(COMPOSE_DEV_CMD) down

dev-down-all:
	$(COMPOSE_DEV_CMD) down -v

dev-status:
	@echo ">> Infrastruktur Development:"
	@$(COMPOSE_DEV_CMD) ps

dev-compose-migrate:
	$(COMPOSE_DEV_CMD) exec $(SERVICE_DEV_NAME) npm run migration:run

# Revert last database migration via Docker Compose
dev-compose-migrate-revert:
	$(COMPOSE_DEV_CMD) exec $(SERVICE_DEV_NAME) npm run migration:revert

dev-restart-app:
	$(COMPOSE_DEV_CMD) restart $(CONTAINER_API_DEV)

# Run Seeder
dev-compose-seed:
	$(COMPOSE_DEV_CMD) exec $(SERVICE_DEV_NAME) npm run seed

# Rollback
dev-compose-migrate-rollback:
	$(COMPOSE_DEV_CMD) exec $(SERVICE_DEV_NAME) npm run migration:rollback

dev-local-migrate:
	npm run migration:run

dev-fresh-run: dev-down-all dev-up dev-compose-migrate dev-compose-seed dev-log-app

clean-images:
	docker image prune -f

help:
	@echo "Infrastruktur Development:"
	@echo "  make dev-network               - Buat jaringan $(NETWORK_DEV) jika belum ada"
	@echo "  make dev-check-env             - Cek ketersediaan file $(ENV_DEV)"
	@echo "  make dev-check-sysctl          - Cek vm.max_map_count untuk OpenSearch (Linux native)"
	@echo "  make dev-up                    - Jalankan seluruh infrastruktur dan tunggu sampai sehat"
	@echo "  make dev-build-no-cache        - Build ulang image docker tanpa cache"
	@echo "  make dev-up-no-cache           - Build tanpa cache lalu jalankan ulang infrastruktur"
	@echo "  make dev-rebuild-app           - Build ulang dan jalankan hanya service API"
	@echo "  make dev-restart               - Recreate container infrastruktur"
	@echo "  make dev-restart-app           - Restart container API"
	@echo "  make dev-logs                  - Log seluruh infrastruktur"
	@echo "  make dev-log-app               - Log container API"
	@echo "  make dev-log-opensearch        - Log container OpenSearch"
	@echo "  make dev-diagnose-opensearch   - Diagnosis cepat jika OpenSearch gagal start"
	@echo "  make dev-down                  - Matikan infrastruktur"
	@echo "  make dev-down-all              - Matikan dan hapus seluruh volume"
	@echo "  make dev-status                - Tampilkan status container"
	@echo "  make dev-compose-migrate       - Jalankan migration di container API"
	@echo "  make dev-compose-migrate-revert- Revert migration terakhir di container API"
	@echo "  make dev-compose-seed          - Jalankan seeder di container API"
	@echo "  make dev-local-migrate         - Jalankan migration dari host (tanpa Docker)"
	@echo "  make dev-fresh-run             - Reset total: hapus volume, up, migrate, seed, lalu tampilkan log API"
	@echo "  make clean-images              - Hapus image docker lama yang menumpuk"