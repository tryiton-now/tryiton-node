// Public types of the SDK. Every name here is re-exported from index.ts.

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

export interface TryItOnOptions {
  /** Your API key from https://tryiton.now/app/developer */
  apiKey: string;
  /** Override the API base URL. Defaults to https://tryiton.now/api/v1 */
  baseUrl?: string;
  /** Per-request timeout in milliseconds. Defaults to 60000. */
  timeoutMs?: number;
  /** Custom fetch implementation (e.g. node-fetch on older Node). */
  fetch?: FetchLike;
}

export type JobStatus = "processing" | "completed" | "failed";

/** A job failure as an object. The API currently sends the reason as a plain string instead. */
export interface JobError {
  name: string;
  message: string;
}

export interface StatusResponse {
  ok: boolean;
  status: JobStatus;
  /** CDN URLs of the result image(s); present when completed. Expire after 72h. */
  output?: string[];
  /**
   * Why the job failed, or null. The API sends a plain string; `JobError` stays in the union for code written
   * against earlier SDK versions. `waitForResult` turns either form into a `TryItOnError`.
   */
  error?: string | JobError | null;
}

/** `data` of a `tryon.completed` or `tryon.failed` webhook event: the job's status, as `getStatus` returns it. */
export interface TryOnWebhookData {
  jobId: string;
  status: "completed" | "failed";
  /** CDN URLs of the result images when completed, otherwise empty. Expire after 72h. */
  output: string[];
  /** Why the job failed, as plain text, or null. */
  error: string | null;
}

/** A webhook event, as `verifyWebhook` returns it. `id` is the same on every retry: skip ids you already handled. */
export type WebhookEvent =
  | { id: string; type: "tryon.completed" | "tryon.failed"; created_at: string; data: TryOnWebhookData }
  | { id: string; type: "webhook.test"; created_at: string; data: { message: string } };

export interface Credits {
  on_demand: number;
  subscription: number;
  purchased: number;
  reserved: number;
}

export type Category =
  | "auto"
  | "clothing"
  | "eyewear"
  | "footwear"
  | "headwear"
  | "jewelry"
  | "accessories"
  | "others";

/** @deprecated See `TryOnFashionParams.mode`. */
export type Mode = "performance" | "balanced" | "quality";

export type OutputFormat = "png" | "jpeg";

/** @deprecated See `TryOnFashionParams.moderationLevel`. */
export type ModerationLevel = "conservative" | "permissive" | "none";

export interface TryOnFashionParams {
  /** URL or base64 data URL of the person. */
  modelImage: string;
  /** URL or base64 data URL of the garment/accessory. */
  garmentImage: string;
  /** What the item is. `auto` detects it for you. */
  category?: Category;
  /** Required for `clothing`, `jewelry`, `accessories` (e.g. "tops"). */
  subcategory?: string;
  /** @deprecated Ignored by the API; will be removed in 3.0. */
  mode?: Mode;
  /** Number of output images, 1–4. Charged per image. */
  numSamples?: number;
  /** Output image format, "png" or "jpeg". Defaults to "png". */
  outputFormat?: OutputFormat;
  /**
   * @deprecated Validated but has no effect: the AI providers' own safety filters always apply. Will be removed in 3.0.
   */
  moderationLevel?: ModerationLevel;
}

export interface TryOnHairstyleParams {
  /** URL or base64 data URL of the person's face. */
  faceImage: string;
  /** One of the supported haircut values (see HAIRCUTS). */
  haircut: string;
  /** Optional free-text color, e.g. "ash blonde". Omit to keep current color. */
  hairColor?: string;
  /** Number of output images, 1–4. Charged per image. */
  numSamples?: number;
  /** Output image format, "png" or "jpeg". Defaults to "png". */
  outputFormat?: OutputFormat;
}

/**
 * Rectangle on the body image, normalized 0–1 from its TOP-LEFT corner.
 * Each side must be at least 0.06 of the image.
 */
export interface TattooRegion {
  /** Left edge, 0–1. */
  x: number;
  /** Top edge, 0–1. */
  y: number;
  /** Width, 0–1. */
  w: number;
  /** Height, 0–1. */
  h: number;
}

export interface TryOnTattooParams {
  /** URL or base64 data URL — a close-up of bare skin. */
  bodyImage: string;
  /** URL or base64 data URL of the tattoo design on its own. */
  designImage: string;
  /** Optional free-text placement/size, max 140 chars. */
  placement?: string;
  /** Optional exact spot for the ink; when set, `placement` only describes size/style. */
  region?: TattooRegion;
  /** Number of output images, 1–4. Charged per image. */
  numSamples?: number;
  /** Output image format, "png" or "jpeg". Defaults to "png". */
  outputFormat?: OutputFormat;
}

// ── Live (real-time webcam) try-on ─────────────────────────────────────────
// Server side only. The end user's browser streams with the `tryiton-live` package, using the response of
// startLiveSession (session-scoped credentials; never your API key).

export interface LiveConfig {
  enabled: boolean;
  /** Seconds of streaming one credit buys. */
  secondsPerCredit: number;
  /** Longest session allowed. */
  maxSeconds: number;
  /** Credits needed to start a session. */
  minCredits: number;
  /** Parallel sessions per account. */
  maxConcurrentSessions: number;
  /** Realtime editing (startLiveSession with a `prompt`): its own switch, price and limits. */
  realtimeEditing?: LiveEditConfig;
}

/** Realtime editing availability, pricing and limits, as in `LiveConfig.realtimeEditing`. */
export interface LiveEditConfig {
  enabled: boolean;
  /** Seconds of streaming one credit buys in an edit session. */
  secondsPerCredit: number;
  maxSeconds: number;
  /** Credits needed to start an edit session. */
  minCredits: number;
  maxConcurrentSessions: number;
  /** Longest prompt, in characters. */
  maxPromptLength: number;
  /** Most reference images per prompt. */
  maxImages: number;
  /** Shortest gap between two prompts of one session, in seconds. */
  minSecondsBetweenPrompts: number;
}

export interface UploadLiveReferenceParams {
  /** URL or base64 data URL of the image: a cap, a pair of sunglasses, a background. Images that show nudity are refused. */
  image: string;
}

/** A reference image for realtime editing prompts. Name it in a prompt as `<Image1>` or `<Image2>` and pass its `id` in `images`. */
export interface LiveReference {
  id: string;
  width: number | null;
  height: number | null;
  createdAt: string;
}

/**
 * What applies a realtime edit. `appliedBy: "server"` (primary stream): the stream already changed, the device does
 * nothing. `appliedBy: "device"`: the browser hands `prompt` and `referenceImage` to its stream (`tryiton-live` does).
 */
export interface LiveEditInput {
  prompt: string;
  referenceImage: string | null;
  appliedBy: "server" | "device";
}

export interface PrepareLiveGarmentParams {
  /** URL or base64 data URL of the garment (a product photo on a plain background works best). */
  garmentImage: string;
  /** Recommended: what the item is. Omit to let it be detected. */
  category?: Category;
  /** e.g. "tops" for clothing. */
  subcategory?: string;
  /** Up to 3 extra views (URLs or base64 data URLs). They only sharpen the description; the stream uses `garmentImage`. */
  detailImages?: string[];
  /** Your own item description (max 200 chars), used inside the generated prompt instead of the detected one. */
  description?: string;
  /** Your own prompt (max 1000 chars), used verbatim instead of the generated one. */
  instructions?: string;
  /** Let the stream rewrite the prompt for best results. The API defaults to true; pass false to use it as-is. */
  enhancePrompt?: boolean;
}

export interface PrepareLiveOutfitParams {
  /** 2–3 distinct prepared garment ids worn together (e.g. top, trousers, shoes). Order doesn't matter. */
  garmentIds: string[];
  /** Your own prompt (max 1000 chars), used verbatim instead of the generated one. */
  instructions?: string;
  /** Let the stream rewrite the prompt for best results. The API defaults to true; pass false to use it as-is. */
  enhancePrompt?: boolean;
}

export interface LiveGarment {
  /** Pass to startLiveSession / switchGarment. */
  id: string;
  /** The item's category, or "outfit" for a prepareLiveOutfit result. */
  category: Category | "outfit" | (string & {});
  subcategory: string | null;
  description: string | null;
  /** The prompt the stream uses for this garment. */
  prompt: string;
  /** Whether the stream rewrites `prompt` for best results. */
  enhancePrompt: boolean;
  /** An outfit's garment ids, top to bottom; null for a single garment. */
  items: string[] | null;
  createdAt: string;
}

/** The stream input of a prepared garment, as returned with the first garment of startLiveSession. */
export interface LiveGarmentInput {
  prompt: string;
  enhancePrompt: boolean;
  referenceImage: string;
}

/** Session-scoped media connection the browser streams with. Return it to the browser unchanged. */
export interface LiveConnection {
  /** "primary" or "backup": the stream this session uses. */
  provider: string;
  /** The stream's id. Informational. */
  model: string;
  /** Always null now. Kept for clients written against 2.3. */
  token: string | null;
  /** What the browser joins. Opaque: pass it on as is. Present when `providers` held "primary" or "backup". */
  stream?: Record<string, unknown>;
  /**
   * "backup" when a session on the primary stream may switch to the backup stream if the primary fails to connect,
   * else null. Only in the start response, and only when `providers` held "primary" or "backup".
   */
  failover?: "backup" | null;
  /** @deprecated Answered to integrations that send no `providers` or older codes. Use `stream`. */
  vidu?: { rtc: { token: string; userId: string }; renderUid: string };
  /** @deprecated Answered to integrations that send no `providers` or older codes. Use `stream`. */
  ikawn?: { session: Record<string, unknown> };
  /** @deprecated Answered to integrations that send no `providers` or older codes. Use `failover`. */
  backup?: "ikawn" | "vidu" | null;
}

/**
 * Live streams a browser client can play: "primary" and "backup". Takes any string so older codes still compile. The
 * server accepts them (older SDKs send other codes) and ignores the ones it no longer serves.
 */
export type LiveProvider = "primary" | "backup" | (string & {});

export interface StartLiveSessionParams {
  /**
   * A prepared garment to start with. The primary stream needs one. Without it, only the backup stream can start the
   * session, so send `providers` with "backup" in it. Not with `prompt`.
   */
  garmentId?: string;
  /**
   * Realtime editing instead of a garment: what the stream should change, e.g. "turn the background into a neon city
   * street". Checked first: a prompt that isn't allowed fails with 422 PromptBlocked and holds nothing.
   */
  prompt?: string;
  /** Up to 2 reference ids from uploadLiveReference, named in `prompt` as `<Image1>` and `<Image2>`. Only with `prompt`. */
  images?: string[];
  /** Cap this session, 10..maxSeconds. */
  maxSeconds?: number;
  /** Your id for the end user: one stream per end user, a restart ends their previous one. */
  endUserId?: string;
  /**
   * Your site, e.g. "https://shop.example.com". Still accepted and validated, but it has no effect now: stream
   * credentials are scoped to the session.
   */
  allowedOrigin?: string;
  /**
   * What the browser client can play. Send tryiton-live's `LIVE_PROVIDERS` (0.7+), i.e. `["primary", "backup"]`: the
   * session starts on the primary stream, or on the backup while the primary is down, and can fail over to the other.
   * Left out, the session starts on the primary stream only. A tryiton-live 0.5+ device can still move it to the
   * backup stream if the primary fails to connect. Without a `garmentId`, the list must include "backup", or the start
   * fails with 503 LiveTryonUnavailable. Codes the server no longer serves are ignored, so a list holding only a
   * retired code works like leaving `providers` out.
   */
  providers?: LiveProvider[];
}

export type LiveSessionStatus = "active" | "ended";

/**
 * Why a live session ended. `user`: the end user or your server (stop). `idle`, `hidden`, `unload`, `error`: reported
 * by the device. `out_of_credits`, `time_limit`, `stale` (heartbeats stopped), `superseded` (the same endUserId
 * started again), `budget` (at capacity, free credits only).
 */
export type LiveEndReason =
  | "user"
  | "idle"
  | "hidden"
  | "error"
  | "unload"
  | "out_of_credits"
  | "time_limit"
  | "stale"
  | "superseded"
  | "budget";

export interface LiveSession {
  id: string;
  status: LiveSessionStatus;
  /** A `LiveEndReason` once ended; typed as string so reasons added later still fit. */
  endReason: string | null;
  /** Streamed seconds once ended; billed seconds while running. */
  seconds: number;
  /** Credits charged. A refund doesn't change it (see `refunded` and `creditsRefunded`). */
  creditsCharged: number;
  endUserId: string | null;
  /** The id of the API key that started the session. */
  apiKeyId: string | null;
  /** True when the credit held at start was given back for a failed connect, or support refunded the session. */
  refunded: boolean;
  /** Credits support refunded by hand; 0 otherwise. */
  creditsRefunded: number;
  /** "garment" (live try-on) or "edit" (realtime editing). Absent on sessions from before realtime editing. */
  kind?: "garment" | "edit";
  /** Prompts sent to a realtime editing session after its start. */
  promptCount?: number;
  createdAt: string;
  endedAt: string | null;
}

export interface ListLiveSessionsParams {
  /** Sessions per page, 1–100. The API defaults to 20. */
  limit?: number;
  /** The `nextCursor` of the previous page. */
  cursor?: string;
  /** Only active or only ended sessions. */
  status?: LiveSessionStatus;
  /** Only sessions that ended for this reason. */
  endReason?: LiveEndReason;
  /** Only sessions started with this API key (its id, as in `LiveSession.apiKeyId`). */
  apiKeyId?: string;
  /** `true`: only refunded sessions. `false` or left out: no filter. */
  refunded?: boolean;
}

/** One page of listLiveSessions, newest first. */
export interface LiveSessionPage {
  sessions: LiveSession[];
  /** Pass as `cursor` for the next (older) page; null on the last page. */
  nextCursor: string | null;
}

/** Response of startLiveSession. Send it to the browser as-is and pass it to `connectLiveTryOn`. */
export interface LiveSessionStart {
  ok: true;
  session: LiveSession;
  /** Session-scoped secret the browser uses for billing heartbeats. */
  clientSecret: string;
  connection: LiveConnection;
  secondsPerCredit: number;
  maxSeconds: number;
  secondsLeft: number;
  /** The first garment, including its stream input, when garmentId was given. */
  garment: (LiveGarment & { input: LiveGarmentInput }) | null;
  /** A realtime editing session's first prompt, as the device applies it. */
  edit?: LiveEditInput;
}

export interface WaitOptions {
  /** How often to poll, in ms. Default 2000. */
  pollIntervalMs?: number;
  /** Give up after this many ms. Default 120000. */
  timeoutMs?: number;
  /** Abort the wait. */
  signal?: AbortSignal;
}
