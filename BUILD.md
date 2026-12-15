# MeshKey web frontend

This frontend is based on New API v1.0.0-rc.52 from QuantumNous.
The changes to the web interface were made on December 15, 2026. The application uses the existing same-origin New API backend. Included are the modified web sources, build configuration, public resources, the original license, and the upstream billing test fixture.

Use Node 24.10.0 and Bun 1.4.5 from the web directory.

```sh
bun install --frozen-lockfile
bun check -b
bun run build
```

When building from the full repository, run `sh package-source.sh` at the repository root after the web build. This creates the archive linked from the site footer.

Serve `web/dist` at the site root. Use HTML history fallback for frontend routes. Retain the same-origin service endpoints on the backend. The source archive is available at `/studio-source.tar.gz`. The name and marks of MeshKey remain those of their respective owner.
