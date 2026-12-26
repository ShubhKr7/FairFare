import jwt from "jsonwebtoken";
import { User } from "../models/schema.js";

// Throttle "last seen" writes to at most one per user every 30s.
// The UI buckets last-seen to a few seconds anyway, so a write on the first
// request after an idle gap is enough for a friend to flip to "Active"
// within ~30s of them coming online — without a users write per API call.
const LAST_ACTIVE_THROTTLE_MS = 30_000;
export const lastActiveWrites = new Map(); // userId -> last write time (ms)

// Async: throttles writes and logs DB errors without blocking the request.
export const touchLastActive = async (userId) => {
  const now = Date.now();
  if (now - (lastActiveWrites.get(userId) || 0) < LAST_ACTIVE_THROTTLE_MS) return;
  lastActiveWrites.set(userId, now);
  // keep the map bounded: drop stale entries when it gets big
  if (lastActiveWrites.size > 5000) {
    for (const [id, t] of lastActiveWrites) {
      if (now - t > 60_000) lastActiveWrites.delete(id);
    }
  }
  // timestamps:false — updatedAt drives the sync/last-seen fallback;
  // this write must not touch it
  try {
    await User.findByIdAndUpdate(
      userId,
      { $set: { lastActive: new Date(now) } },
      { timestamps: false }
    );
  } catch (err) {
    console.error("Error updating lastActive:", err);
  }
};

// A token is revoked once its user has an explicit signout / password change
// recorded after the token was issued. `user` may be null (DB down or unknown
// id) -> treat as not revoked so a Mongo outage never locks everyone out.
const isSessionRevoked = (user, tokenIat) =>
  Boolean(user?.sessionResetAt) && new Date(user.sessionResetAt).getTime() > tokenIat * 1000;

export const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";

    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const token = authHeader.slice(7).trim();

    if (!token) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const payload = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ["HS256"], // ✅ do NOT allow "none" or others
      issuer: process.env.JWT_ISSUER,
      audience: process.env.JWT_AUDIENCE,
      clockTolerance: 5, // small leeway in seconds
    });
    // token sub is the authoritative identity; no client-supplied id check

    // minimal info attached to request
    req.user = {
      id: payload.sub,
    };

    // Reject tokens issued before an explicit signout / password change.
    // DB failure is swallowed (fail-open) so a Mongo outage keeps the app up.
    const user = await User.findById(payload.sub)
      .select("sessionResetAt")
      .catch(() => null);
    if (isSessionRevoked(user, payload.iat)) {
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    }

    // throttled "last seen" stamp (max one write per user per 30s)
    await touchLastActive(payload.sub);

    return next();
  } catch (err) {
    console.error("JWT verify error:", err);

    if (err.name === "TokenExpiredError") {
      return res
        .status(401)
        .json({ message: "Session expired. Please log in again." });
    }

    return res.status(401).json({ message: "Invalid token" });
  }
};
