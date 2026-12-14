// =============================================================================
// utils/cloudinaryImage.js
// -----------------------------------------------------------------------------
// Global utility for deleting Cloudinary images tied to expenses.
//
// WHY THIS EXISTS
//   Expense deletion paths (personal, friend-split, group) all need to remove
//   the attached screenshot from Cloudinary, but none may let a cleanup
//   failure block or roll back the deletion. This module centralizes that so
//   callers get one line of intent:
//
//       deleteCloudinaryImage(deletedExpense, "group expense");
//
//   `deleteCloudinaryImage` returns a promise that NEVER rejects — it logs a
//   warning and resolves instead — so it can be called fire-and-forget from
//   any delete controller. It resolves the public_id from the stored imageId,
//   falling back to parsing it out of a Cloudinary secure_url for legacy rows
//   that only carry imageUrl.
// =============================================================================

import cloudinary from "../config/cloudinary.js";

/**
 * Normalize a public_id parsed out of a Cloudinary URL into the canonical
 * form that uploader.destroy() expects.
 *
 * Secure/signed URLs embed a version component ("v<digits>/") and a delivery
 * file extension ("...name.jpg"), neither of which is part of the stored
 * public_id. Passing them to destroy() makes Cloudinary look up a resource
 * that does not exist (a silent no-op 200) while the real image survives,
 * so strip both.
 */
const normalizeUrlPublicId = (raw) => {
  const withoutVersion = raw.replace(/^v\d+\//, "");
  const withoutExtension = withoutVersion.replace(/\.[a-z0-9]+$/i, "");
  return withoutExtension || null;
};

/**
 * Resolve the Cloudinary public_id for an expense image.
 * Prefers the stored imageId; otherwise parses it out of a Cloudinary
 * secure_url (covers pre-supplied URLs and legacy rows that predate the
 * imageId field). Returns a public_id string or null.
 *
 * Legacy URLs are parsed deterministically: an upload response URL has the
 * shape https://res.cloudinary.com/<cloud>/image/upload/<public_id> and the
 * public_id is everything after the /image/upload/ marker. No API call is
 * needed (the SDK ships no URL→public_id resolver), which keeps deletion
 * offline-safe: if the resource no longer exists, destroy() simply 404s and
 * is swallowed by deleteCloudinaryImage.
 */
export const resolveImagePublicId = (imageId, imageUrl) => {
  // Stored imageId comes from the upload response's public_id, which is
  // already canonical (no version prefix, no delivery extension) — use it as-is.
  if (imageId) return imageId;
  if (imageUrl && imageUrl.startsWith("https://res.cloudinary.com/")) {
    const marker = "/image/upload/";
    const index = imageUrl.indexOf(marker);
    if (index !== -1) {
      // The marker's tail carries a "v<digits>/" version and a ".ext" delivery
      // suffix that are not part of the stored public_id; strip both.
      const publicId = normalizeUrlPublicId(
        imageUrl.slice(index + marker.length)
      );
      if (publicId) return publicId;
    }
    console.warn("Could not resolve Cloudinary public_id from URL:", imageUrl);
  }
  return null;
};

/**
 * Asynchronously delete an expense's image from Cloudinary if one exists.
 * Call after the DB delete has committed. Returns a promise that always
 * resolves (never throws or rejects), so it is safe to fire-and-forget.
 *
 * @param {object} expense  Expense document (uses imageId / imageUrl fields)
 * @param {string} [label]  Label for log lines, e.g. "group expense"
 */
export const deleteCloudinaryImage = async (expense, label = "expense") => {
  const publicId = await resolveImagePublicId(
    expense?.imageId,
    expense?.imageUrl
  );
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId);
    console.log(`Deleted ${label} image from Cloudinary:`, publicId);
  } catch (err) {
    console.warn(`Failed to delete ${label} image from Cloudinary:`, err.message);
  }
};
