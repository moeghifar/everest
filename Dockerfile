# Hardened image for the site (apps/site). Build: docker build -t site .
# Base images are pinned by digest; bump them deliberately.
FROM cgr.dev/chainguard/node:latest-dev@sha256:f8dbf15b171ea2c0f61644c96c88495a2156d8a99f3934c6e74354ede6822733 AS builder

WORKDIR /workdir

# The context is an allowlist (.dockerignore): manifests, lockfile, apps and packages only.
COPY --chown=65532:65532 . .
# pnpm at the version package.json pins in `packageManager`, then only what the site needs.
RUN PNPM="$(node -p 'require("./package.json").packageManager')" \
    && npx --yes "$PNPM" install --frozen-lockfile --filter "@repo/site..." \
    && npx --yes "$PNPM" --filter @repo/site build

# --- Runtime: nginx and the static files, no shell, no package manager, no Node ---
FROM cgr.dev/chainguard/nginx:latest@sha256:4eecd83c56300f8b54b9a19b1e045eb27d9b31d3ebe08c4b2072212207142844

COPY --from=builder /workdir/apps/site/dist /usr/share/nginx/html

# Numeric so Kubernetes runAsNonRoot can verify it.
USER 65532:65532

# The image's default server block listens on 8080 and serves /usr/share/nginx/html.
EXPOSE 8080

# No shell or curl here to run a probe; probe from the orchestrator.
HEALTHCHECK NONE
