// =============================================================================
// tests/unit/middleware/auth.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: middleware/auth.js  (the `auth` middleware)
//
// WHAT THIS FILE CONTAINS
//   - Missing Authorization header            -> 401 "Authentication required"
//   - Non-Bearer Authorization header         -> 401 "Authentication required"
//   - "Bearer" with a blank token            -> 401 "Authentication required"
//   - Valid token                            -> next(), req.user.id = sub,
//                                               throttled lastActive write
//   - Client-supplied `id` header is IGNORED (no match check any more)
//   - Throttle: 2nd request within 30s does NOT re-write lastActive
//   - Expired token (TokenExpiredError)      -> 401 "Session expired..."
//   - Invalid token (signature/alg/issuer)   -> 401 "Invalid token"
//   - Malformed request (no req object)      -> 401 "Invalid token"
//   - lastActive DB write fails              -> error swallowed, next() still called
//   - sessionResetAt newer than token iat    -> 401 "Session expired..." (revoked)
//   - sessionResetAt older than token iat    -> next() (re-login survived a signout)
//   - session lookup DB write fails          -> fail-open, next() still called
//
// MOCKING STRATEGY
//   - models/schema.js: User.findByIdAndUpdate is a throttled fire-and-forget
//     write, and User.findById is a synchronous
//     (awaited) session-revocation lookup. Both are mocked to keep the test fast and DB-free.
//   - jsonwebtoken: verify is a jest.fn() each test controls.
//
// ESM NOTE: package.json has "type":"module", so Jest runs this file in its
// ESM runtime. Use the ESM-native API (jest.unstable_mockModule) — the
// CommonJS jest.mock is a no-op here.
// =============================================================================

import { jest, expect, describe, test, beforeEach } from "@jest/globals";

const signImpl = jest.fn((payload) => `fake-token-${payload?.sub ?? "anonymous"}`);
const verifyImpl = jest.fn();

// User mock: findByIdAndUpdate is the fire-and-forget lastActive write;
// findById().select() is the awaited session-revocation lookup. `sessionDoc`
// is what the revocation lookup resolves to; set it per test.
let sessionDoc = null;
const mockUser = {
  findByIdAndUpdate: jest.fn().mockResolvedValue({}),
  findById: jest.fn().mockReturnValue({
    select: () => Promise.resolve(sessionDoc),
  }),
};

await jest.unstable_mockModule("jsonwebtoken", () => ({
  default: { sign: signImpl, verify: verifyImpl },
}));

await jest.unstable_mockModule("../../../models/schema.js", () => ({
  User: mockUser,
}));

const { signAccessToken } = await import("../../../utils/jwt.js");
const { auth, lastActiveWrites } = await import("../../../middleware/auth.js");
const { User } = await import("../../../models/schema.js");

const USER_ID = "64f7a8b9c1d2e3f4a5b6c7d8";

describe("auth middleware", () => {
  let next;

  beforeEach(() => {
    next = jest.fn();
    sessionDoc = null;
    // module-level throttle state + write mock — reset per test so the
    // "first request writes" path is deterministic
    lastActiveWrites.clear();
    User.findByIdAndUpdate.mockClear();
  });

  const buildReq = (headers = {}) => ({ headers: { ...headers } });

  const makeRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  const verifyOk = () => verifyImpl.mockReturnValue({ sub: USER_ID });

  const verifyThrows = (name, message) => {
    verifyImpl.mockImplementation(() => {
      const err = new Error(message);
      err.name = name;
      throw err;
    });
  };

  test("401 when the Authorization header is missing", async () => {
    const req = buildReq();
    const res = makeRes();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Authentication required" });
    expect(next).not.toHaveBeenCalled();
    expect(User.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("401 when the Authorization header is not Bearer", async () => {
    const req = buildReq({ authorization: "Basic c2VjcmV0" });
    const res = makeRes();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Authentication required" });
    expect(next).not.toHaveBeenCalled();
  });

  test("401 when the Bearer token is blank", async () => {
    const req = buildReq({ authorization: "Bearer    " });
    const res = makeRes();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Authentication required" });
    expect(next).not.toHaveBeenCalled();
  });

  test("valid token -> next(), req.user set from sub, lastActive write fired", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}` });
    const res = makeRes();
    await auth(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({ id: USER_ID });
    // $set lastActive with timestamps:false so updatedAt (sync logic) is untouched
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
      USER_ID,
      { $set: { lastActive: expect.any(Date) } },
      { timestamps: false }
    );
    // verify must be called with the pinned HS256 options, not a permissive list.
    expect(verifyImpl).toHaveBeenCalledWith(
      token,
      process.env.JWT_SECRET,
      expect.objectContaining({
        algorithms: ["HS256"],
        issuer: process.env.JWT_ISSUER,
        audience: process.env.JWT_AUDIENCE,
        clockTolerance: 5,
      })
    );
  });

  test("client-supplied id header no longer gates the request (token sub is identity)", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({
      authorization: `Bearer ${token}`,
      id: "someone-else-entirely",
    });
    const res = makeRes();
    await auth(req, res, next);

    expect(res.status).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({ id: USER_ID });
  });

  test("throttle: a second request within 30s skips the lastActive write", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}` });
    const res = makeRes();

    await auth(req, res, next);
    await auth(req, res, next);

    expect(User.findByIdAndUpdate).toHaveBeenCalledTimes(1);
    expect(next).toHaveBeenCalledTimes(2);
  });

  test("401 'Session expired' for an expired token", async () => {
    verifyThrows("TokenExpiredError", "jwt expired");
    const req = buildReq({ authorization: "Bearer old-token" });
    const res = makeRes();
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Session expired. Please log in again.",
    });
    expect(next).not.toHaveBeenCalled();
    expect(User.findByIdAndUpdate).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  test("401 'Invalid token' for a bad signature / algorithm / issuer", async () => {
    verifyThrows("JsonWebTokenError", "jwt invalid signature");
    const req = buildReq({ authorization: "Bearer tampered" });
    const res = makeRes();
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid token" });
    expect(next).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  test("401 'Invalid token' when the request object itself is malformed", async () => {
    // auth.js dereferences req.headers before any defensive check, so an
    // undefined req throws a TypeError inside the try block -> catch path.
    const res = makeRes();
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(undefined, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid token" });
    expect(next).not.toHaveBeenCalled();
    jest.restoreAllMocks();
  });

  test("swallows lastActive DB failures without breaking the request", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}` });
    const res = makeRes();
    User.findByIdAndUpdate.mockRejectedValue(new Error("db down"));

    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(User.findByIdAndUpdate).toHaveBeenCalled();

    // The .catch handler is fire-and-forget; flush the macrotask queue so it
    // runs inside this test instead of after it.
    await new Promise((r) => setImmediate(r));
    expect(consoleSpy).toHaveBeenCalledWith(
      "Error updating lastActive:",
      expect.any(Error)
    );
    consoleSpy.mockRestore();
  });

  // --- Session revocation (explicit signout / password change) ---------------

  test("401 'Session expired' when the session was reset after the token issued", async () => {
    // Token was issued at iat (seconds). sessionResetAt (ms) is LATER -> the
    // user signed out / changed password after this token existed, so it is
    // revoked and must be rejected.
    verifyImpl.mockReturnValue({ sub: USER_ID, iat: 1000 });
    sessionDoc = { sessionResetAt: new Date(5000000) };
    const req = buildReq({ authorization: "Bearer stale", id: USER_ID });
    const res = makeRes();
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Session expired. Please log in again.",
    });
    expect(next).not.toHaveBeenCalled();
    // A fresh login (iat AFTER the reset) must still be allowed.
    verifyImpl.mockReturnValue({ sub: USER_ID, iat: 6000 });
    sessionDoc = { sessionResetAt: new Date(5000000) };
    const req2 = buildReq({ authorization: "Bearer fresh", id: USER_ID });
    const res2 = makeRes();
    await auth(req2, res2, next);
    expect(next).toHaveBeenCalled();
  });

  test("allows the token when no session reset is recorded", async () => {
    verifyImpl.mockReturnValue({ sub: USER_ID, iat: 1000 });
    sessionDoc = { sessionResetAt: null };
    const req = buildReq({ authorization: "Bearer valid", id: USER_ID });
    const res = makeRes();
    await auth(req, res, next);
    expect(next).toHaveBeenCalled();
  });

  test("fails open (allows) when the session-revocation lookup errors", async () => {
    verifyImpl.mockReturnValue({ sub: USER_ID, iat: 1000 });
    // Mongo down -> the awaited revocation lookup rejects; auth must not 401
    // everyone, so it treats the user as not-revoked.
    User.findById.mockReturnValue({
      select: () => Promise.reject(new Error("db down")),
    });
    const req = buildReq({ authorization: "Bearer valid", id: USER_ID });
    const res = makeRes();
    await auth(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(res.status).not.toHaveBeenCalled();
  });

  test("throttle: map bounded cleanup drops stale entries when size > 5000", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}` });

    // Force the map to exceed 5000 entries with old timestamps (> 60s).
    // Do NOT seed USER_ID, so the throttle check (now - (get(userId)||0))
    // passes and the write path (lines 18-19) is reached.
    for (let i = 0; i < 5010; i++) {
      lastActiveWrites.set(`old-user-${i}`, Date.now() - 120_000); // 2 min ago
    }

    const res = makeRes();
    await auth(req, res, next);

    // next() was called and the map cleanup ran without error
    expect(next).toHaveBeenCalled();

    // USER_ID was just written, so it stays in the map with a fresh timestamp.
    // The 5010 stale entries (> 60s old) should have been deleted.
    const staleAfter = [...lastActiveWrites.values()].filter(
      (t) => Date.now() - t > 60_000
    ).length;
    expect(staleAfter).toBe(0); // all old entries removed by the cleanup loop
  });
});
