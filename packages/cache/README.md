# `@taiyomoe/cache`

This package provides a cache client using Dragonfly (Redis-compatible).

## Usage

The API creates one client at startup and hands it to its handlers as `c.var.cache`. Nothing connects until the first command.

```ts
import { createCache } from "@taiyomoe/cache"

const cache = createCache()

// Cache-aside: read the key, or load, store for 300 seconds and return.
const board = await cache.cached("rankings:readers:week", 300, loadBoard, {
  // Leave out the values not worth caching.
  cacheIf: (board) => board.entries.length > 0,
})
```

`createCache({ namespace })` prefixes every key, so the integration tests share one server without sharing entries.
