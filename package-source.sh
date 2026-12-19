#!/bin/sh
set -eu
cd "$(dirname "$0")"
test -f web/dist/index.html
tar --exclude='*.tsbuildinfo' --exclude='*.log' --exclude='node_modules' --exclude='.env*' \
  --exclude='_reports' --exclude='_extras' \
  -czf web/dist/studio-source.tar.gz LICENSE BUILD.md NOTICE THIRD-PARTY-LICENSES.md \
  go.mod go.sum VERSION main.go Dockerfile package-source.sh \
  common constant controller dto i18n logger middleware model oauth pkg pluginkit \
  plugins relay relaykit router service setting tokenkit types \
  web/src web/public web/scripts web/package.json web/bun.lock web/index.html \
  web/rsbuild.config.ts web/components.json web/vitest.config.ts web/.node-version \
  web/tsconfig*.json web/.oxfmtrc.json web/.oxlintrc.json
