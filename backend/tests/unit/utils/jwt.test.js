// =============================================================================
// tests/unit/utils/jwt.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: utils/jwt.js  (signAccessToken)
//
// WHY THIS FILE EXISTS
//   signAccessToken is the single entry point for creating auth tokens in this
//   codebase. Every protected route depends on tokens produced here being
//   verifiable by middleware/auth.js. If the claim shape, issuer, audience,
//   algorithm, or expiry ever drift, authentication breaks silently.
//
//   It is a pure function (no DB, no network), so it is an ideal unit test.
//   We pin down the CONTRACT: claim shape, HS256 algorithm, issuer/audience,
//   expiry, and a round-trip verification using the exact options auth.js uses.
//
// WHAT THIS FILE COVERS
//   - The token is a non-empty string.
//   - The `sub` claim equals the userId passed in (as a string; numbers coerce).
//   - The algorithm is HS256 (auth.js rejects anything else).
//   - The header carries issuer/audience matching what auth.js verifies.
//   - exp is 365 days after issue by default, and honors JWT_EXPIRES_IN.
//   - Round-trip: a token signed here verifies with auth.js's verify options.
//
// WHAT IT WILL NOT TEST
//   - middleware/auth.js itself -> that is tests/unit/middleware/auth.test.js.
//   - Refresh token / rotation -> this codebase only issues access tokens.
//
// NOTE: The VERIFY_OPTIONS constant below mirrors middleware/auth.js exactly —
//   if auth.js changes, update this constant too; that drift is the whole
//   point of the round-trip test.
// =============================================================================

import { expect, describe, test } from "@jest/globals";
import jwt from "jsonwebtoken";
import { signAccessToken } from "../../../utils/jwt.js";

// Replicate the exact verification options middleware/auth.js uses.
const VERIFY_OPTIONS = {
  algorithms: ["HS256"],
  issuer: process.env.JWT_ISSUER,
  audience: process.env.JWT_AUDIENCE,
  clockTolerance: 5,
};

const decode = (token) =>
  JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8"));

describe("signAccessToken", () => {
  test("returns a non-empty JWT string", () => {
    const token = signAccessToken("64f7a8b9c1d2e3f4a5b6c7d8");
    expect(typeof token).toBe("string");
    expect(token.split(".").length).toBe(3); // header.payload.signature
  });

  test("signs with HS256 and the configured issuer/audience", () => {
    const token = signAccessToken("u1");
    const header = JSON.parse(
      Buffer.from(token.split(".")[0], "base64url").toString("utf8")
    );
    const payload = decode(token);
    expect(header.alg).toBe("HS256");
    // iss/aud are payload claims, not header fields.
    expect(payload.iss).toBe(process.env.JWT_ISSUER);
    expect(payload.aud).toBe(process.env.JWT_AUDIENCE);
  });

  test("sub claim is the userId as a string (numbers are coerced)", () => {
    const payload = jwt.verify(
      signAccessToken("64f7a8b9c1d2e3f4a5b6c7d8"),
      process.env.JWT_SECRET,
      VERIFY_OPTIONS
    );
    expect(payload.sub).toBe("64f7a8b9c1d2e3f4a5b6c7d8");

    const numeric = jwt.verify(
      signAccessToken(42),
      process.env.JWT_SECRET,
      VERIFY_OPTIONS
    );
    expect(numeric.sub).toBe("42");
  });

  test("expires 365 days after issue when JWT_EXPIRES_IN is unset", () => {
    const prev = process.env.JWT_EXPIRES_IN;
    try {
      delete process.env.JWT_EXPIRES_IN;
      const payload = jwt.decode(signAccessToken("u1"));
      expect(payload.exp - payload.iat).toBe(365 * 24 * 60 * 60);
    } finally {
      if (prev !== undefined) process.env.JWT_EXPIRES_IN = prev;
    }
  });

  test("honors a custom JWT_EXPIRES_IN", () => {
    const prev = process.env.JWT_EXPIRES_IN;
    try {
      process.env.JWT_EXPIRES_IN = "1h";
      const payload = jwt.decode(signAccessToken("u1"));
      expect(payload.exp - payload.iat).toBe(3600);
    } finally {
      if (prev === undefined) delete process.env.JWT_EXPIRES_IN;
      else process.env.JWT_EXPIRES_IN = prev;
    }
  });

  test("round-trips through auth.js's verify options", () => {
    const token = signAccessToken("64f7a8b9c1d2e3f4a5b6c7d8");
    const payload = jwt.verify(token, process.env.JWT_SECRET, VERIFY_OPTIONS);
    expect(payload.sub).toBe("64f7a8b9c1d2e3f4a5b6c7d8");
    expect(payload.iss).toBe(process.env.JWT_ISSUER);
    expect(payload.aud).toBe(process.env.JWT_AUDIENCE);
  });
});
