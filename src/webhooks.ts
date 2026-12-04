import { TryItOnError } from "./errors";
import type { WebhookEvent } from "./types";

/** `errorName` of the TryItOnError that verifyWebhook throws. */
export const WEBHOOK_VERIFICATION_FAILED = "WebhookVerificationFailed";

const SECRET_PREFIX = "whsec_";
const DEFAULT_TOLERANCE_SECONDS = 300;

/** Request headers as Node (`req.headers`), Express, `fetch` (`Headers`) or a plain object give them. */
export type WebhookHeaders = Headers | Record<string, string | string[] | undefined>;

export interface VerifyWebhookOptions {
  /** How far `webhook-timestamp` may be from now. Default 300 (5 minutes). */
  toleranceSeconds?: number;
  /** The current time. Defaults to the clock; set it in tests. */
  now?: Date;
}

const fail = (message: string): never => {
  throw new TryItOnError(message, { status: null, errorName: WEBHOOK_VERIFICATION_FAILED });
};

function header(headers: WebhookHeaders, name: string): string | undefined {
  if (typeof (headers as Headers).get === "function") return (headers as Headers).get(name) ?? undefined;

  const key = Object.keys(headers).find((k) => k.toLowerCase() === name);
  const value = key === undefined ? undefined : (headers as Record<string, string | string[] | undefined>)[key];

  return Array.isArray(value) ? value.join(" ") : value;
}

// Bytes on a plain ArrayBuffer, the only kind Web Crypto accepts.
function base64ToBytes(value: string) {
  let binary: string;
  try {
    binary = atob(value);
  } catch {
    return null;
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

  return bytes;
}

// The module name sits in a variable so browser bundlers don't try to resolve it.
const NODE_CRYPTO = "node:crypto";

// Web Crypto, so the helper also runs on edge runtimes, Deno and Bun. Node 18 has it only on node:crypto.
async function subtle(): Promise<SubtleCrypto> {
  if (globalThis.crypto?.subtle) return globalThis.crypto.subtle;
  const { webcrypto } = (await import(/* @vite-ignore */ NODE_CRYPTO)) as { webcrypto: Crypto };

  return webcrypto.subtle;
}

/**
 * Checks that a webhook request came from TryItOn and returns its event. Pass the raw body exactly as it arrived:
 * parsing the JSON and serializing it again changes the bytes and breaks the signature.
 *
 * Verifies the Standard Webhooks signature (`webhook-id`, `webhook-timestamp`, `webhook-signature`) with your
 * `whsec_` signing secret. During a secret rotation the request carries one signature per secret; any match passes.
 *
 * @throws TryItOnError with `errorName` "WebhookVerificationFailed" when the headers are missing, the timestamp is
 *   outside the tolerance, no signature matches, or the body isn't JSON. Answer such a request with 400.
 */
export async function verifyWebhook(
  payload: string | Uint8Array,
  headers: WebhookHeaders,
  secret: string,
  options: VerifyWebhookOptions = {},
): Promise<WebhookEvent> {
  const id = header(headers, "webhook-id");
  const timestamp = header(headers, "webhook-timestamp");
  const signatures = header(headers, "webhook-signature");
  if (!id || !timestamp || !signatures) fail("Missing webhook-id, webhook-timestamp or webhook-signature header.");
  if (!/^\d+$/.test(timestamp!)) fail("webhook-timestamp is not a Unix time in seconds.");

  const nowSeconds = Math.floor((options.now ?? new Date()).getTime() / 1000);
  const tolerance = options.toleranceSeconds ?? DEFAULT_TOLERANCE_SECONDS;
  if (Math.abs(nowSeconds - Number(timestamp)) > tolerance) fail("webhook-timestamp is too far from the current time.");

  const keyBytes = base64ToBytes(secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : secret);
  if (!keyBytes || keyBytes.length === 0) fail("The signing secret is not a valid whsec_ secret.");

  const crypto = await subtle();
  const key = await crypto.importKey("raw", keyBytes!, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const body = typeof payload === "string" ? new TextEncoder().encode(payload) : payload;
  const prefix = new TextEncoder().encode(`${id}.${timestamp}.`);
  const signed = new Uint8Array(prefix.length + body.length);
  signed.set(prefix);
  signed.set(body, prefix.length);

  let isSigned = false;
  for (const entry of signatures!.split(" ")) {
    const [version, signature] = entry.split(",", 2);
    const given = version === "v1" && signature ? base64ToBytes(signature) : null;
    // crypto.subtle.verify compares in constant time.
    if (given && (await crypto.verify("HMAC", key, given, signed))) {
      isSigned = true;
      break;
    }
  }
  if (!isSigned) fail("No webhook signature matches the signing secret.");

  try {
    return JSON.parse(typeof payload === "string" ? payload : new TextDecoder().decode(payload)) as WebhookEvent;
  } catch {
    return fail("The webhook body is not valid JSON.");
  }
}
