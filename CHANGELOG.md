# Changelog

All notable changes to `tryiton` are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and the project uses [Semantic Versioning](https://semver.org/).

## [2.9.0] - 2026-12-16

### Added

- Live `providers` now take `"primary"` and `"backup"`. With them, `LiveConnection` answers `stream` (what the browser
  joins) and `failover` instead of the older stream keys. Send tryiton-live's `LIVE_PROVIDERS` (0.7+).

### Deprecated

- `LiveConnection.vidu`, `.ikawn` and `.backup`, and the older `providers` codes. They still work: an integration that
  sends no `providers` or the older codes gets the response it was built for.

## [2.8.0] - 2026-12-16

Realtime editing (Aurele): a live camera stream steered by a text prompt.

### Added

- `startLiveSession({ prompt, images })`: start a realtime editing session instead of a try-on session. The start
  response carries `edit`, the first prompt as the device applies it.
- `uploadLiveReference({ image })`: upload a reference image for prompts (`<Image1>`, `<Image2>`).
- `LiveConfig.realtimeEditing`: the switch, price and limits of edit sessions.
- `LiveSession.kind` (`"garment"` | `"edit"`) and `LiveSession.promptCount`.

## [2.7.0] - 2026-12-12

### Added

- `TryItOnError.code`: the API's optional, stable error code (for example `"OUT_OF_CREDITS"`), or `null` when the
  response has none. Branch on it instead of `message`, which the API may translate.

## [2.6.0] - 2026-12-05

Live try-on's new backup stream.

### Added

- Eight new haircut values: ButterflyCut, FrenchBob, LowTaperFade, MiddlePart, ModernMullet, SlickBack, TexturedCrop and WolfCut (42 in all).
- `LiveConnection.ikawn`: the backup stream's session, for the browser (pass it on as is).

### Changed

- Live try-on has a new primary stream and a new backup stream. With tryiton-live 0.5+, send
  `startLiveSession({ providers: ["vidu", "ikawn"] })` (its `LIVE_PROVIDERS`): a session can start on the backup while
  the primary stream is down, and fails over to the other stream if one fails to connect.
- The primary stream needs a garment at start. Without a `garmentId`, only the backup stream can start the session, so
  `providers` must include `"ikawn"`. Otherwise the start fails with `503 LiveTryonUnavailable`.
- The server ignores codes it no longer serves. A `providers` list holding only a retired code now works like leaving
  `providers` out, so it no longer turns the backup off.
- `connection.token` is always null. Browsers need tryiton-live 0.4 or later to play the primary stream, and 0.5 or
  later for the backup stream and failover.
- `allowedOrigin` is still accepted and validated, but it no longer has an effect: stream credentials are scoped to the
  session.
- `LiveProvider` is now `"vidu" | "ikawn" | (string & {})`: older codes still compile, and the server ignores them.
  `LiveConnection.backup` is `"ikawn"` for a session on the primary stream, and null for one that started on the backup.

## [2.5.2] - 2026-12-04

### Changed

- No code changes. Richer package keywords and description, and README diagrams for the job lifecycle and live try-on.

## [2.5.1] - 2026-12-04

### Changed

- README: a try-on hero image (shopper photo + product image to result) and the live try-on loop. No code changes.

## [2.5.0] - 2026-12-04

### Added

- `verifyWebhook(payload, headers, secret, { toleranceSeconds?, now? })`: checks that a webhook request came from TryItOn and returns the event
  (`tryon.completed`, `tryon.failed`, `webhook.test`). Verifies the Standard Webhooks signature with your
  `whsec_` secret, accepts either secret during a rotation and rejects timestamps more than 5 minutes off.
  Raises `TryItOnError` with `errorName` `"WebhookVerificationFailed"` otherwise. `WebhookEvent` and `TryOnWebhookData` types, `WEBHOOK_VERIFICATION_FAILED` constant.

## [2.4.0] - 2026-12-04

### Added

- `listLiveSessions({ limit?, cursor?, status?, endReason?, apiKeyId?, refunded? })`: your API live sessions, newest
  first (`GET /live/sessions`). Returns `{ sessions, nextCursor }`; pass `nextCursor` as `cursor` for the next page.
  New `ListLiveSessionsParams`, `LiveSessionPage`, `LiveSessionStatus` and `LiveEndReason` types.
- `LiveSession` gains `apiKeyId` (the key that started the session), `refunded` (the held credit was given back for
  a failed connect, or support refunded the session) and `creditsRefunded` (credits support refunded by hand).
  `creditsCharged` still shows what was charged.

## [2.3.0] - 2026-12-03

### Added

- `startLiveSession({ providers })`: what the browser client can play, the primary stream included. Live sessions now
  have a backup stream by default: when the primary stream fails to connect, `tryiton-live` 0.4+ switches the same
  session to the backup (`"vidu"`). Send both streams to also start sessions on the backup while the primary
  stream is down, or the primary stream alone for no backup. New `LiveProvider` type.
- `LiveConnection` gains `vidu` (the RTC channel, backup stream only) and `backup` (`"vidu"` when the session can switch).
  `token` is `null` on the backup stream.

## [2.2.0] - 2026-11-27

### Added

- `prepareLiveGarment()` takes four optional overrides: `detailImages` (up to 3 extra views that only sharpen the
  description), `description` (your own item description, max 200 chars, used inside the generated prompt),
  `instructions` (your own prompt, max 1000 chars, used verbatim) and `enhancePrompt` (`false` turns off the
  stream's prompt rewriting; the API defaults to `true`).
- `prepareLiveOutfit({ garmentIds, instructions?, enhancePrompt? })` combines 2–3 prepared garments into one outfit
  (`POST /live/outfits`). Its `id` works wherever a garment id does: `startLiveSession({ garmentId })` and the
  browser's `switchGarment`. New `PrepareLiveOutfitParams` type.
- `LiveGarment` gains `prompt`, `enhancePrompt` and `items` (an outfit's garment ids top to bottom, else `null`).
  `category` can be `"outfit"`.

### Deprecated

- `TryOnFashionParams.mode` and `moderationLevel` (and the `Mode` / `ModerationLevel` types): the API ignores `mode` and validates `moderation_level` without applying it. Marked `@deprecated`; removed in 3.0.

## [2.1.0] - 2026-11-26

### Added

- Live (real-time webcam) try-on, server side: `getLiveConfig()`, `prepareLiveGarment()`, `startLiveSession()`,
  `getLiveSession()` and `stopLiveSession()`, with the `LiveConfig`, `LiveGarment`, `LiveGarmentInput`,
  `LiveConnection`, `LiveSession`, `LiveSessionStart`, `PrepareLiveGarmentParams` and `StartLiveSessionParams` types.
  The end user's browser streams with the `tryiton-live` package.
- `VERSION` export with the SDK version.
- Every request sends `User-Agent: tryiton-node/<VERSION>` (browsers ignore it).
- A contract test suite that runs the cases shared by all TryItOn SDKs, unit tests, and CI on Node 18, 20 and 22.

### Fixed

- API errors now carry the API's `error.name` and `error.message`. Before, `message` was a generic `HTTP 4xx` and
  `errorName` held the whole error object instead of its name.
- `waitForResult` throws with the job's real failure reason (e.g. "We couldn't find a person in the photo.") and
  `errorName: "ProcessingError"`, instead of a generic "Try-on failed.".
- An error response with an empty or whitespace-only body reports `HTTP <status>` instead of a blank message.

### Changed

- `StatusResponse.error` is typed `string | JobError | null`, matching the API, which sends the failure reason as a
  plain string. TypeScript code that read `status.error.message` (always `undefined` at runtime) now needs to narrow
  first, e.g. `typeof status.error === "string"`.
- `src/index.ts` is split into focused modules. The public exports are unchanged.

## [2.0.0] - 2026-07-14

### Changed

- **Breaking:** `tryOnClothes` is renamed `tryOnFashion` (and `TryOnClothesParams` → `TryOnFashionParams`). It calls
  `POST /tryon/fashion`, which covers clothing, footwear, eyewear, headwear, jewelry and accessories.

## [1.1.1] - 2026-07-14

### Added

- `region` on tattoo try-on: a normalized rectangle (`TattooRegion`) that pins where the design goes.

## [1.0.0] - 2026-06-24

### Added

- `numSamples` (1–4) and `outputFormat` (`png` / `jpeg`) on every try-on, including hairstyle and tattoo.
- `OutputFormat` and `ModerationLevel` types; `moderationLevel` takes `conservative`, `permissive` or `none`.

### Removed

- **Breaking:** the `seed`, `segmentationFree` and `garmentPhotoType` options of clothes try-on.

## [0.1.0] - 2026-06-22

First release: clothes, hairstyle and tattoo try-on, `getStatus`, `waitForResult`, `getCredits` and `TryItOnError`.

[Unreleased]: https://github.com/tryiton-now/tryiton-node/compare/v2.7.0...HEAD
[2.7.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.6.0...v2.7.0
[2.6.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.5.2...v2.6.0
[2.5.2]: https://github.com/tryiton-now/tryiton-node/compare/v2.5.1...v2.5.2
[2.5.1]: https://github.com/tryiton-now/tryiton-node/compare/v2.5.0...v2.5.1
[2.5.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.4.0...v2.5.0
[2.4.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.3.0...v2.4.0
[2.3.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.2.0...v2.3.0
[2.2.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.1.0...v2.2.0
[2.1.0]: https://github.com/tryiton-now/tryiton-node/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/tryiton-now/tryiton-node/compare/v1.1.1...v2.0.0
[1.1.1]: https://github.com/tryiton-now/tryiton-node/compare/v1.0.0...v1.1.1
[1.0.0]: https://github.com/tryiton-now/tryiton-node/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/tryiton-now/tryiton-node/releases/tag/v0.1.0
