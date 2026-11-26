# Dockerized Node.js API with Postgres

[![CI](https://github.com/koushikbal/dockerized-node-postgres/actions/workflows/ci.yml/badge.svg)](https://github.com/koushikbal/dockerized-node-postgres/actions/workflows/ci.yml)

A small notes API (Node.js + Express + Postgres) packaged the way I'd want any app packaged before it goes near production. One command brings up the whole stack, the image is small and runs as a non-root user, and CI tests the real containers, not just the code.

## Quick start

```bash
cp .env.example .env
docker compose up --build -d
curl localhost:3000/health
```

```bash
curl -X POST localhost:3000/notes -H 'Content-Type: application/json' \
  -d '{"title":"first note","body":"hello"}'
curl localhost:3000/notes
```

For development with live reload:

```bash
make dev
```

## What's in the Docker setup

**Dockerfile**
- Multi-stage build. Only production dependencies end up in the final image.
- `node:22-alpine` base for a small image
- Runs as the built-in `node` user, not root
- `tini` as PID 1 so `docker stop` sends SIGTERM to Node properly
- npm, npx and corepack removed from the final image. They aren't needed to run the app and they carry their own dependencies.
- `HEALTHCHECK` written in Node, so the image doesn't need curl
- `.dockerignore` keeps tests, docs, git history and `.env` files out of the image

**docker-compose.yml**
- API and Postgres 16, with the API waiting until Postgres is actually healthy (not just started)
- Database schema loaded on first start from `db/init.sql`
- Data kept in a named volume, so it survives restarts
- API container runs with a read-only filesystem and `no-new-privileges`
- Credentials come from `.env`, never hard-coded in the image

**The app**
- Shuts down cleanly on SIGTERM: stops taking requests, finishes in-flight ones, closes the DB pool
- `/health` checks the database too, so a load balancer won't send traffic to a container that can't reach Postgres

## CI pipeline

Every push and pull request runs:

1. **Lint and unit tests:** ESLint and Node's built-in test runner, using an in-memory store (no Docker needed)
2. **Dockerfile lint** with hadolint
3. **Integration tests:** starts the full stack with `docker compose`, then creates, reads and deletes a note against real Postgres
4. **Graceful shutdown check:** stops the API container and fails if it takes long enough to suggest SIGTERM was ignored
5. **Trivy scan:** fails on fixable HIGH or CRITICAL vulnerabilities
6. **Publish:** on merge to `main`, pushes the image to GitHub Container Registry, tagged with the commit SHA and `latest`

## Commands

| Command | What it does |
|---|---|
| `make up` | Build and start the stack |
| `make dev` | Start with live reload |
| `make test` | Unit tests |
| `make integration` | End-to-end tests against the running stack |
| `make logs` | Follow API logs |
| `make clean` | Stop and delete the database volume |

## API

| Method | Path | Description |
|---|---|---|
| GET | `/health` | App and database status |
| GET | `/notes` | List notes |
| POST | `/notes` | Create a note (`title` required) |
| GET | `/notes/:id` | Get one note |
| DELETE | `/notes/:id` | Delete a note |

## Running it on AWS

The same image runs on ECS Fargate with RDS Postgres in place of the `db` container. See [cicd-github-actions-ecs](https://github.com/koushikbal/cicd-github-actions-ecs) for the deploy pipeline and [terraform-aws-secure-baseline](https://github.com/koushikbal/terraform-aws-secure-baseline) for the network and IAM setup.
