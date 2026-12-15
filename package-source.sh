#!/bin/sh
set -eu
cd "$(dirname "$0")"
test -f web/dist/index.html
tar --exclude='*.tsbuildinfo' --exclude='*.log' --exclude='node_modules' --exclude='.env*' \
  -czf web/dist/studio-source.tar.gz LICENSE BUILD.md pkg/billingexpr/testdata/frontend_simulation.json \
  web/src web/public web/scripts web/package.json web/bun.lock web/index.html \
  web/rsbuild.config.ts web/components.json web/vitest.config.ts web/.node-version \
  web/tsconfig*.json web/.oxfmtrc.json web/.oxlintrc.json
