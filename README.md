# sdk-http-interceptor

Fetch-API middleware pipeline with ordered request/response interceptors for auth injection, tracing headers, and response hooks. A TypeScript package for TypeScript SDK primitives, auth, telemetry, and developer tooling that runs locally, with a test suite designed to pass completely offline.

## Problem

Cross-cutting HTTP concerns scatter across call sites. A pipeline chains request mutators (auth, trace ids) and response hooks around one injected fetch.

## Quickstart

1. Install:

```bash
npm install
```

2. Use it:

```ts
import { HttpPipeline, authInterceptor, traceInterceptor } from './src/index';
const client = new HttpPipeline().useRequest(authInterceptor(getToken));
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

Request interceptors run in registration order; response interceptors unwind in reverse (onion model). Built-ins cover bearer auth, trace-id injection, URL annotation, and status-based retries.

## Usage

```ts
const res = await client.fetch(url, { method: 'POST', body });
```

## License

Apache-2.0. See [LICENSE](LICENSE).
