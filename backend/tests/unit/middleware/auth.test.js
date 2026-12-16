// =============================================================================
// tests/unit/middleware/auth.test.js
// -----------------------------------------------------------------------------
// TIER:   UNIT
// TARGET: middleware/auth.js  (the `auth` middleware)
//
// WHY THIS FILE EXISTS
//   auth.js is the gatekeeper for every protected route. Its behavior is
//   deterministic given a token and a request, so it is a unit test, not an
//   integration test. Testing it in isolation (rather than through supertest)
//   makes the pass/fail paths obvious: call next() or send a 401.
//
//   We test it by calling the middleware directly with a mock req/res/next.
//
// WHAT THIS FILE CONTAINS
//   - Missing Authorization header            -> 401 "Authentication required"
//   - Non-Bearer Authorization header         -> 401 "Authentication required"
//   - "Bearer" with a blank token            -> 401 "Authentication required"
//   - Valid token, matching id header        -> next(), req.user.id set,
//                                               findByIdAndUpdate fired
//   - Valid token, MISMATCHED id header      -> 401 "Unauthorised"
//   - verify returns no payload              -> 401 "Unauthorised"
//   - Expired token (TokenExpiredError)      -> 401 "Session expired..."
//   - Invalid token (signature/alg/issuer)   -> 401 "Invalid token"
//   - Malformed request (no req object)      -> 401 "Invalid token"
//   - lastActive DB write fails              -> error swallowed, next() still called
//
// MOCKING STRATEGY
//   - models/schema.js: User.findByIdAndUpdate is a fire-and-forget DB write
//     on every authenticated request, so the model is mocked to keep the
//     test fast and DB-free.
//   - jsonwebtoken: verify is a jest.fn() each test controls, so expired /
//     invalid / no-payload paths are deterministic without clock or signature
//     fiddling. sign returns a stable fake token, so signAccessToken()
//     (utils/jwt.js) still produces usable Authorization headers.
//
// ESM NOTE: package.json has "type":"module", so Jest runs this file in its
// ESM runtime. The CommonJS API (jest.mock) is a NO-OP here — the factory
// never executes and the real modules load instead. Use the ESM-native API
// (jest.unstable_mockModule) like the other tests in this repo.
// =============================================================================

import { jest, expect, describe, test } from "@jest/globals";

const signImpl = jest.fn((payload) => `fake-token-${payload?.sub ?? "anonymous"}`);
const verifyImpl = jest.fn();

await jest.unstable_mockModule("jsonwebtoken", () => ({
  default: { sign: signImpl, verify: verifyImpl },
}));

await jest.unstable_mockModule("../../../models/schema.js", () => ({
  User: { findByIdAndUpdate: jest.fn().mockResolvedValue({}) },
}));

const { signAccessToken } = await import("../../../utils/jwt.js");
const { auth } = await import("../../../middleware/auth.js");
const { User } = await import("../../../models/schema.js");

const USER_ID = "64f7a8b9c1d2e3f4a5b6c7d8";

describe("auth middleware", () => {
  let next;

  beforeEach(() => {
    next = jest.fn();
  });

  const buildReq = (headers = {}) => ({ headers: { id: "", ...headers } });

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
    const req = buildReq(); // no `authorization` key at all
    const res = makeRes();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Authentication required" });
    expect(next).not.toHaveBeenCalled();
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

  test("valid token + matching id header -> next(), req.user set, lastActive fired", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}`, id: USER_ID });
    const res = makeRes();
    await auth(req, res, next);

    expect(next).toHaveBeenCalled();
    expect(req.user).toEqual({ id: USER_ID });
    expect(User.findByIdAndUpdate).toHaveBeenCalledWith(
      USER_ID,
      { lastActive: expect.any(Date) }
    );
    // verify must be called with the pinned HS256 options, not a permissive
    // algorithm list.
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

  test("401 when the id header does not match the token sub", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}`, id: "some-other-user-id" });
    const res = makeRes();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorised" });
    expect(next).not.toHaveBeenCalled();
    expect(User.findByIdAndUpdate).not.toHaveBeenCalled();
  });

  test("401 when verify succeeds but returns no payload", async () => {
    verifyImpl.mockReturnValue(undefined);
    const req = buildReq({ authorization: "Bearer whatever", id: USER_ID });
    const res = makeRes();
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Unauthorised" });
    expect(next).not.toHaveBeenCalled();
  });

  test("401 'Session expired' for an expired token", async () => {
    verifyThrows("TokenExpiredError", "jwt expired");
    const req = buildReq({ authorization: "Bearer old-token", id: USER_ID });
    const res = makeRes();
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({
      message: "Session expired. Please log in again.",
    });
    expect(next).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith("JWT verify error:", expect.anything());
    jest.spyOn(console, "error").mockRestore();
  });

  test("401 'Invalid token' for a bad signature / algorithm / issuer", async () => {
    verifyThrows("JsonWebTokenError", "jwt invalid signature");
    const req = buildReq({ authorization: "Bearer tampered", id: USER_ID });
    const res = makeRes();
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid token" });
    expect(next).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith("JWT verify error:", expect.anything());
    jest.spyOn(console, "error").mockRestore();
  });

  test("401 'Invalid token' when the request object itself is malformed", async () => {
    // auth.js dereferences req.headers before its defensive req?. on line 7,
    // so an undefined req throws a TypeError inside the try block and lands
    // in the catch path.
    const res = makeRes();
    // auth(undefined) hits the catch path, which logs the TypeError — spy on
    // console.error so the expected trace doesn't leak into test output.
    jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(undefined, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ message: "Invalid token" });
    expect(next).not.toHaveBeenCalled();
    jest.spyOn(console, "error").mockRestore();
  });

  test("swallows lastActive DB failures without breaking the request", async () => {
    verifyOk();
    const token = signAccessToken(USER_ID);
    const req = buildReq({ authorization: `Bearer ${token}`, id: USER_ID });
    const res = makeRes();
    User.findByIdAndUpdate.mockRejectedValue(new Error("db down"));

    const consoleSpy = jest.spyOn(console, "error").mockImplementation(() => {});
    await auth(req, res, next);
    expect(next).toHaveBeenCalled();
    expect(User.findByIdAndUpdate).toHaveBeenCalled();

    // The .catch handler is fire-and-forget; flush the macrotask queue so it
    // runs (and logs through the spy) inside this test instead of after it.
    await new Promise((r) => setImmediate(r));
    expect(consoleSpy).toHaveBeenCalledWith(
      "Error updating lastActive:",
      expect.any(Error)
    );
    consoleSpy.mockRestore();
  });
});
