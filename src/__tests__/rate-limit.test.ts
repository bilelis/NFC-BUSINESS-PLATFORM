import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  checkRateLimit,
  getRequestClientKey,
  resetRateLimitStore,
} from "@/lib/rate-limit";

describe("sliding-window rate limiter", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-29T12:00:00.000Z"));
    resetRateLimitStore();
  });

  afterEach(() => {
    vi.useRealTimers();
    resetRateLimitStore();
  });

  it("allows requests under the limit and decrements remaining count", () => {
    const r1 = checkRateLimit("events", "client-a", {
      limit: 3,
      windowMs: 60_000,
    });
    const r2 = checkRateLimit("events", "client-a", {
      limit: 3,
      windowMs: 60_000,
    });
    const r3 = checkRateLimit("events", "client-a", {
      limit: 3,
      windowMs: 60_000,
    });

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(2);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(1);
    expect(r3.allowed).toBe(true);
    expect(r3.remaining).toBe(0);
  });

  it("blocks requests over the limit with remaining 0", () => {
    for (let i = 0; i < 2; i++) {
      expect(
        checkRateLimit("contact", "client-b", {
          limit: 2,
          windowMs: 10_000,
        }).allowed
      ).toBe(true);
    }

    const blocked = checkRateLimit("contact", "client-b", {
      limit: 2,
      windowMs: 10_000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.resetAt).toBeGreaterThan(Date.now());
  });

  it("resets after the sliding window expires", () => {
    const opts = { limit: 2, windowMs: 10_000 };

    expect(checkRateLimit("events", "client-c", opts).allowed).toBe(true);
    expect(checkRateLimit("events", "client-c", opts).allowed).toBe(true);
    expect(checkRateLimit("events", "client-c", opts).allowed).toBe(false);

    vi.advanceTimersByTime(10_001);

    const afterReset = checkRateLimit("events", "client-c", opts);
    expect(afterReset.allowed).toBe(true);
    expect(afterReset.remaining).toBe(1);
  });

  it("isolates distinct keys and distinct namespaces", () => {
    const opts = { limit: 1, windowMs: 60_000 };

    expect(checkRateLimit("events", "key-1", opts).allowed).toBe(true);
    expect(checkRateLimit("events", "key-1", opts).allowed).toBe(false);

    // Different key in same namespace
    expect(checkRateLimit("events", "key-2", opts).allowed).toBe(true);

    // Same key in different namespace
    expect(checkRateLimit("contact", "key-1", opts).allowed).toBe(true);
  });

  it("extracts client keys cleanly from request headers", () => {
    const fwdReq = new Request("https://nextap.example/api/events", {
      headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
    });
    expect(getRequestClientKey(fwdReq)).toBe("203.0.113.10");

    const realIpReq = new Request("https://nextap.example/api/events", {
      headers: { "x-real-ip": "198.51.100.42" },
    });
    expect(getRequestClientKey(realIpReq)).toBe("198.51.100.42");

    const anonReq = new Request("https://nextap.example/api/events");
    expect(getRequestClientKey(anonReq)).toBe("anonymous");
  });
});
