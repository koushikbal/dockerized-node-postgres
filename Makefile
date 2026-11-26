.PHONY: up dev down logs test integration clean

up:            ## build and start the stack
	docker compose up --build -d

dev:           ## start with live reload
	docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

down:          ## stop the stack
	docker compose down

logs:
	docker compose logs -f api

test:          ## unit tests (no Docker needed)
	npm test

integration:   ## end-to-end test against the running stack
	./scripts/integration-test.sh

clean:         ## stop and delete the database volume
	docker compose down -v
