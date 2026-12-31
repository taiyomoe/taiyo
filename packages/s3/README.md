# @taiyomoe/s3

The bucket's object-key layout and storage operations for the Taiyō monorepo.

## Environment Variables

| Variable                 | Description                                                                                       | Required |
| ------------------------ | ------------------------------------------------------------------------------------------------- | -------- |
| `S3_ENDPOINT`            | S3-compatible endpoint URL                                                                        | Yes      |
| `S3_ACCESS_KEY_ID`       | Access key ID for authentication                                                                  | Yes      |
| `S3_SECRET_ACCESS_KEY`   | Secret access key for authentication                                                              | Yes      |
| `S3_BUCKET_NAME`         | Default bucket name                                                                               | Yes      |
| `S3_PRIVATE_BUCKET_NAME` | Bucket for files only their owner may download, through signed URLs (data exports). Never public. | Yes      |
| `S3_PUBLIC_URL`          | Public base URL objects are served from                                                           | Yes      |

## Development

After starting RustFS via Docker Compose, create the default bucket:

```bash
pnpm -F scripts cli init-s3
```

It reads `S3_*` from `apps/api/.env`, is idempotent, and needs no container
name — so it works regardless of what Compose named the RustFS container.

Integration tests do not need this: each test creates and drops its own bucket.

## Usage

```typescript
import { createStorage, getCoverKey, getMediaPrefix } from "@taiyomoe/s3"

const storage = createStorage()

await storage.put(getCoverKey(mediaId, coverId, "jpg"), body, { contentType: "image/jpeg" })
await storage.deleteKeys(await storage.listPrefix(getMediaPrefix(mediaId)))
```

Build every key with the helpers in `src/keys.ts`. `deleteKeys` logs and returns
the keys it could not delete instead of throwing. `storage.client` and
`storage.bucket` stay available for bucket configuration and tests.
