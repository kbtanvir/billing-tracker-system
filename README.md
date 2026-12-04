# Pay-as-you-go billing API

Records metered usage per customer, prices the overage against their plan, and produces downloadable usage reports.

![Live API response showing usage, included units, overage and amount due](docs/screenshot.png)

## Architecture

```mermaid
flowchart LR
    C[API client] -->|REST| A[NestJS API]
    A -->|usage events, summaries,<br/>plans, billing periods| P[(Postgres)]
    A -->|enqueue report job| R[(Redis / Bull queue)]
    R -->|consume| W[Report processor<br/>same Node process]
    W -->|read events, write status| P
    W -->|upload CSV, JSON or PDF| M[(MinIO, S3 API)]
    C -->|download by URL| M
```

## Quick start

You need Docker with Compose v2, and `make`.

```sh
git clone https://github.com/kbtanvir/billing-tracker-system.git
cd billing-tracker-system
make up
```

`make up` creates the env files from the examples, starts the containers, pushes the database schema and seeds three plans and three users.

> **Note:** the compose file uses `minio/minio:latest` and `minio/mc:latest`. If Docker Hub refuses to serve them, you need local copies or a replacement image.

| Service | URL |
| --- | --- |
| Swagger UI | http://localhost:8081/docs |
| Health check | http://localhost:8081/api/v1/healthcheck |
| MinIO console | http://localhost:9111 |

Stop with `make down`. Use `make down.v` to also delete the data.

## Try it

```sh
API=http://localhost:8081/api/v1/usage

# pick a seeded user id
curl $API/users

# record usage
curl -X POST $API -H 'content-type: application/json' \
  -d '{"userId":"<USER_ID>","eventType":"API_CALL","units":25}'

# current usage, overage and amount due
curl $API/<USER_ID>

# request a report, then poll it with the returned id
curl -X POST $API/reports/<USER_ID> -H 'content-type: application/json' \
  -d '{"format":"CSV","startDate":"<ISO_DATE>","endDate":"<ISO_DATE>"}'
curl $API/reports/status/<REPORT_ID>
```

## How metering works

- Each usage event is stored in `usage_events`.
- A per-user row in `user_usage_summaries` holds the running total for the period.
- Amount due is `base fee + max(0, total units - included units) * overage rate`.
- Closing a period writes a `billing_periods` record and resets the running total.

## Design decisions

- **Running total next to the event log.** Reading the bill does not scan events. The increment happens in SQL, so concurrent increments do not overwrite each other. The cost: the event insert and the increment are not yet in one transaction, so the two can drift after a partial failure.
- **Reports run through a queue.** The request returns at once with a report id. Failed jobs retry with exponential backoff, and the report row records status and error. The processor runs inside the API process, which keeps deployment small but means they scale together.
- **Report files go to S3-compatible storage.** The API talks the S3 protocol, with MinIO for self-hosting. Clients download from storage, not through the API. Report objects are readable by anyone who has the URL, which is simple but not suitable for sensitive data.
- **Redis favours durability.** The append-only file is synced on every write, so queued jobs survive a restart at the price of write throughput.
- **One compose file for the whole stack.** The API waits for Postgres, Redis and MinIO health checks. Each service has CPU and memory limits. This targets a single host, not a cluster.

## Current limits

- There is no authentication. The admin check on the billing endpoint looks at the role of the user id in the URL, not of the caller. Do not expose this API publicly.
- Period close is calculated during the request. The billing queue consumer is a placeholder.
- No payment provider is connected.

## Tests

Unit tests for the usage service, with the database, queue and storage mocked. With the stack running:

```sh
docker exec billing_system_server pnpm test
```

## Stack

NestJS, TypeScript, Drizzle ORM, PostgreSQL, Redis, Bull, MinIO, Docker Compose.
