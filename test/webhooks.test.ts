// Runs the shared webhook verification cases (test/fixtures/webhook-cases.json). That file is generated: edit
// tryiton/backend/api-contract/webhook-cases.json and run `node tryiton-sdk/sync-contract.mjs` instead.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TryItOnError, verifyWebhook, WEBHOOK_VERIFICATION_FAILED } from "../src";

interface WebhookCase {
  name: string;
  secret: string;
  headers: Record<string, string>;
  payload: string;
  now: number;
  expect: "event" | "error";
  event?: unknown;
}

const fixture = JSON.parse(readFileSync(new URL("./fixtures/webhook-cases.json", import.meta.url), "utf8")) as {
  errorName: string;
  cases: WebhookCase[];
};

describe("verifyWebhook contract", () => {
  it("throws the documented error name", () => {
    expect(WEBHOOK_VERIFICATION_FAILED).toBe(fixture.errorName);
  });

  for (const c of fixture.cases)
    it(c.name, async () => {
      const result = verifyWebhook(c.payload, c.headers, c.secret, { now: new Date(c.now * 1000) });
      if (c.expect === "event") {
        await expect(result).resolves.toEqual(c.event);
        return;
      }
      const error = await result.then(
        () => null,
        (err: unknown) => err,
      );
      expect(error).toBeInstanceOf(TryItOnError);
      expect((error as TryItOnError).errorName).toBe(fixture.errorName);
      expect((error as TryItOnError).status).toBeNull();
    });
});

describe("verifyWebhook inputs", () => {
  const valid = fixture.cases[0];
  const now = new Date(valid.now * 1000);

  it("accepts a Headers object and a Uint8Array body", async () => {
    const event = await verifyWebhook(new TextEncoder().encode(valid.payload), new Headers(valid.headers), valid.secret, { now });
    expect(event).toEqual(valid.event);
  });

  it("honors toleranceSeconds", async () => {
    const later = new Date((valid.now + 120) * 1000);
    await expect(verifyWebhook(valid.payload, valid.headers, valid.secret, { now: later, toleranceSeconds: 60 })).rejects.toThrow(
      TryItOnError,
    );
  });
});
