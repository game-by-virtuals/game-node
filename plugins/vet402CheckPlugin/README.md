# vet402 Check Plugin for GAME

GAME worker plugin that calls vet402's free `GET /api/v1/check` endpoint **before** an agent pays an off-registry x402 HTTP URL. vet402 publishes independent delivery records from funded probes; this plugin surfaces `ALLOW`, `WARN`, or `BLOCK` to the agent log.

### Features

- One worker function: `check_x402_url`
- No API keys
- **Fail-open**: network/HTTP/parse errors do not block payment
- **BLOCK** only: failed function status tells the agent not to proceed
- `WARN` / `ALLOW`: success with a human-readable summary

### Available Functions

1. **`check_x402_url`**: Pass the x402 resource URL; returns vet402's recommendation and metadata.

## Installation

From a fork of [game-node](https://github.com/game-by-virtuals/game-node), build this plugin directory:

```bash
cd plugins/vet402CheckPlugin
npm install
npm run build
```

For published consumption (after merge), install like other GAME plugins:

```bash
npm install @virtuals-protocol/game-vet402-check-plugin
```

## Usage

### Importing the Plugin

```typescript
import Vet402CheckPlugin from "./plugins/vet402CheckPlugin/src";
// or from the built package:
// import Vet402CheckPlugin from "@virtuals-protocol/game-vet402-check-plugin";
```

### Creating a Worker

```typescript
const vet402Plugin = new Vet402CheckPlugin();
const vet402Worker = vet402Plugin.getWorker({});
```

### Creating an Agent

```typescript
import { GameAgent } from "@virtuals-protocol/game";

const agent = new GameAgent(process.env.GAME_API_KEY!, {
  name: "x402 guard agent",
  goal: "Before paying any x402 URL, call check_x402_url.",
  description:
    "Uses vet402's public check API for ALLOW/WARN/BLOCK before spending on external x402 endpoints.",
  workers: [vet402Worker],
});
```

### Payment policy

| Outcome | Agent should |
|--------|----------------|
| `ALLOW` | Continue with normal price/recipient/policy review |
| `WARN` | Show the summary and the record link; seek confirmation if appropriate |
| `BLOCK` | Do not pay |
| Check unavailable | Continue (fail-open); log the error |

### Keyless smoke test

```bash
npm run example:check -- "https://example.com/paid-api"
```

Requires outbound HTTPS to `vet402.com` only.

## Troubleshooting

| Symptom | Fix |
|--------|-----|
| `url is required` | Pass a non-empty `url` argument to `check_x402_url` |
| `check_error=timeout` | Retry or proceed fail-open per policy above |
| `not_in_catalog=true` | No vet402 catalog entry; not a hard stop by itself |
| `GAME_API_KEY` missing in `example.ts` | Set key or use `example:check` instead |

## Contributing

Follow the upstream [CONTRIBUTION_GUIDE](https://github.com/game-by-virtuals/game-node/blob/main/CONTRIBUTION_GUIDE.md) and plugin PR template. Label the PR **plugin**.