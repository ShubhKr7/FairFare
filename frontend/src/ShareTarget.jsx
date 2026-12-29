import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

// Landing route for the Web Share Target (manifest `share_target` → POST /share-target).
// Android POSTs the shared image into this path as a navigation. The service worker
// intercepts that POST, stashes the image in IndexedDB, and hands the browser the
// normal SPA shell, so this component only has to route the user onward:
//
//   - Shared image stashed → go to /dashboard, where the dashboard reads the pending
//     image and auto-opens the UPI screenshot scan popup (sharedScreenshot.js).
//     If the user is not logged in, the dash route bounces them to /sign-up first;
//     after login they land on /dashboard and the same popup picks the image up there.
//   - Nothing stashed (or storage unavailable) → land on the home page.
//
// The stashed image is only cleared by the dashboard when it is consumed or
// discarded — never here, so a pending share always survives this redirect.
const ShareTarget = () => {
  const navigate = useNavigate();

  useEffect(() => {
    navigate("/dashboard", { replace: true });
  }, [navigate]);

  return null;
};

export default ShareTarget;
