import jwt from "jsonwebtoken";
import { User } from "../models/schema.js";

// A token is revoked once its user has an explicit signout / password change
// recorded after the token was issued. `user` may be null (DB down or unknown
// id) -> treat as not revoked so a Mongo outage never locks everyone out.
const isSessionRevoked = (user, tokenIat) =>
  Boolean(user?.sessionResetAt) && new Date(user.sessionResetAt).getTime() > tokenIat * 1000;

export const auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization || "";
    const id = req?.headers.id;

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
    if(String(id) !== String(payload?.sub)) return res.status(401).json({message: "Unauthorised"});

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

    // Update lastActive timestamp (fire and forget)
    User.findByIdAndUpdate(payload.sub, { lastActive: new Date() }).catch((err) =>
      console.error("Error updating lastActive:", err)
    );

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
