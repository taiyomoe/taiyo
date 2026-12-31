# `@taiyomoe/config`

This package contains the limits and constants that the web app and the API share, such as validation lengths, image sizes and page sizes. Constants that only one package reads live in that package: MangaDex's in `@taiyomoe/mangadex`, push services' in `@taiyomoe/queue`, the OpenAPI text and body limits in `apps/api`. User-setting defaults come from `userSettingsSchema` in `@taiyomoe/db`.

## Usage

```ts
import { config } from "@taiyomoe/config"

const maxTextLength = config.comments.maxTextLength
const imagesQuality = config.images.quality
```
