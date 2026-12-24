# MeshKey application

This application is based on New API v1.0.0-rc.52 from QuantumNous.
The web interface and Go billing service were modified on December 16, 2026. The archive includes their sources, build files, test data, public resources, and licenses.

Use Node 24.10.0 and Bun 1.4.5 from the web directory.

```sh
bun install --frozen-lockfile
bun check -b
bun run build
```

Build the service with Go 1.26.10 from the repository root after building the web interface. Run the packaging command last to keep the source archive out of the embedded application.

```sh
CGO_ENABLED=0 GOWORK=off go build -trimpath -ldflags="-s -w -X github.com/QuantumNous/new-api/common.Version=v1.0.0-rc.52" -o new-api .
sh package-source.sh
```

Set `SUBSCRIPTION_ONLY=true` on the server to require subscription credit for new requests. The default is off. This setting preserves previously saved billing preferences.

Serve `web/dist` at the site root. Use HTML history fallback for frontend routes. Retain the same-origin service endpoints on the backend. The source archive is available at `/studio-source.tar.gz`. The name and marks of MeshKey remain those of their respective owner.

MeshKey modified the web interface on 2026-12-19. This update includes model covers, card interactions, Canvas trial prompts, bilingual information pages, footer links and the branded loading screen. The service code is unchanged.

The 2026-12-24 web update adds monthly credit plan presets, per-model media cost multipliers and the Spicy catalog. Include `/spicy` in the HTML history fallback. Update the separate Canvas gateway to read model prices from `/api/pricing` before saving the media pricing preset. The build does not publish plans, change prices or grant access. Access uses the existing restricted channel group and user administration endpoints.
