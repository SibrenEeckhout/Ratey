# ratey Helm chart

Deploys Ratey 2.0: Next.js frontend, NestJS API, and optionally a bundled PostgreSQL and
RustFS (S3-compatible) instance. Everything is served from one host so the HttpOnly auth
cookie stays first-party:

| Path                | Service           |
|---------------------|-------------------|
| `/`                 | frontend          |
| `/api/`             | backend           |
| `/<bucket>/`        | storage (bundled) |

## Images

Images are published by `.github/workflows/docker.yml` to
`ghcr.io/sibreneeckhout/ratey-backend` and `ghcr.io/sibreneeckhout/ratey-frontend`.

**Important:** the frontend inlines `NEXT_PUBLIC_STORAGE_PUBLIC_URL` at build time. Set the
repository variable `STORAGE_PUBLIC_URL` to the same value the chart resolves for
`storage.publicUrl` (for the bundled storage: `https://<ingress.host>/<storage.bucket>`).
`helm install` prints the expected value in its notes.

## Quick start (bundled Postgres + storage)

```bash
helm upgrade --install ratey deploy/helm/ratey \
  --namespace ratey --create-namespace \
  --set ingress.host=ratey.example.com \
  --set secrets.jwtSecret="$(openssl rand -base64 48)"
```

Database password and storage keys are generated on first install and preserved across
upgrades (the chart looks up the existing Secret).

## External database and object storage

```bash
helm upgrade --install ratey deploy/helm/ratey -n ratey --create-namespace \
  --set ingress.host=ratey.example.com \
  --set secrets.jwtSecret="..." \
  --set postgresql.enabled=false \
  --set secrets.databaseUrl="postgresql://user:pass@host:5432/ratey?sslmode=require" \
  --set storage.internal.enabled=false \
  --set storage.external.endpoint="https://<account>.r2.cloudflarestorage.com" \
  --set storage.publicUrl="https://img.example.com" \
  --set storage.region=auto \
  --set secrets.storageAccessKey="..." \
  --set secrets.storageSecretKey="..."
```

For external storage you must configure the bucket yourself: public-read policy and a CORS
rule allowing `PUT` from `https://<ingress.host>`.

## Bring your own Secret

Set `secrets.existingSecret` to a Secret containing the keys
`jwtSecret`, `databaseUrl`, `postgresPassword`, `storageAccessKey`, `storageSecretKey`.

## Migrations

`backend.runMigrations=true` (default) runs `prisma migrate deploy` in an init container on
every backend pod start. Prisma uses an advisory lock, so multiple replicas are safe.

## Values

See [values.yaml](./values.yaml) for all options (replicas, resources, autoscaling,
persistence sizes/storage classes, node selectors, tolerations, TLS, annotations).
