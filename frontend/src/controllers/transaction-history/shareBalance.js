import { useCallback } from "react";
import { toBlob } from "html-to-image";
import { toast } from "react-hot-toast";

/**
 * Share balance summary controller.
 *
 * useShareBalance(friendId, userId, netBalance, friendName, storedUser)
 *   - handleShareBalance(): builds an off-screen "NET POSITION" card,
 *     captures it with html-to-image, and shares via the Web Share API
 *     (mobile) or clipboard (desktop), falling back to text-only sharing
 *     when the image capture fails.
 */

export const useShareBalance = (
  friendId,
  userId,
  netBalance,
  friendName,
  storedUser
) => {
  const handleShareBalance = useCallback(async () => {
    const balanceText = netBalance >= 0
      ? `Hi ${friendName.username} you owe me ₹${Math.abs(netBalance).toFixed(2)}`
      : `Hi ${friendName.username} I owe you ₹${Math.abs(netBalance).toFixed(2)}`;
    let shareText = `💰 Balance Update\n${balanceText}`;
    if (netBalance >= 0 && storedUser?.upiId) {
      shareText += `\n\nPay to UPI: ${storedUser.upiId}`;
    } else if (netBalance < 0 && friendName?.upiId) {
      shareText += `\n\nPay to UPI: ${friendName.upiId}`;
    }

    const chatLink = `https://fairfare-beta.vercel.app/transaction-history/${friendId}?sharer=${userId}`;
    shareText += `\n\nView our transactions: ${chatLink}`;

    shareText += `\n\n— Tracked on FairFare`;

    // Build a premium screenshot card with pure inline styles (no Tailwind)
    const isPositive = netBalance >= 0;
    const accentColor = isPositive ? "#34d399" : "#fb7185";
    const accentColorDim = isPositive ? "rgba(52,211,153,0.15)" : "rgba(251,113,133,0.15)";
    const accentBorder = isPositive ? "rgba(52,211,153,0.25)" : "rgba(251,113,133,0.25)";

    const container = document.createElement("div");
    // FIX: Use opacity:0 instead of left:-9999px to prevent zero-dimension
    // rendering on mobile browsers. The element must remain in the visible
    // viewport area so the browser actually computes its layout dimensions.
    container.style.cssText = `
      position: fixed; left: 0; top: 0; z-index: -1;
      opacity: 0; pointer-events: none;
      width: 420px; padding: 44px 40px 36px;
      background: #0d0d10;
      border-radius: 24px;
      border: 1px solid ${accentBorder};
      display: flex; flex-direction: column; align-items: center;
      font-family: 'Segoe UI', Arial, Helvetica, sans-serif;
    `;

    // Top accent line
    const topLine = document.createElement("div");
    topLine.style.cssText = `
      width: 50px; height: 3px; border-radius: 3px;
      background: ${accentColor}; margin-bottom: 28px; opacity: 0.6;
    `;
    container.appendChild(topLine);

    // "NET POSITION" label
    const label = document.createElement("div");
    label.textContent = "NET POSITION";
    label.style.cssText = `
      font-size: 10px; font-weight: 700; letter-spacing: 4px;
      color: #52525b; margin-bottom: 16px; text-transform: uppercase;
    `;
    container.appendChild(label);

    // Amount
    const amountEl = document.createElement("div");
    const sign = isPositive ? "+" : "-";
    amountEl.textContent = `${sign}₹${Math.abs(netBalance).toFixed(2)}`;
    amountEl.style.cssText = `
      font-size: 48px; font-weight: 700; letter-spacing: -1px;
      color: ${accentColor};
      margin-bottom: 12px; font-family: 'Segoe UI', Arial, sans-serif;
    `;
    container.appendChild(amountEl);

    // "X owes you" / "You owe X" subtitle badge
    const subtitle = document.createElement("div");
    subtitle.style.cssText = `
      display: inline-flex; align-items: center; gap: 8px;
      font-size: 13px; font-weight: 500; color: #a1a1aa;
      background: ${accentColorDim}; padding: 6px 16px; border-radius: 20px;
      border: 1px solid ${accentBorder};
    `;
    // Status dot
    const dot = document.createElement("span");
    dot.style.cssText = `
      width: 6px; height: 6px; border-radius: 50%;
      background: ${accentColor}; display: inline-block;
    `;
    subtitle.appendChild(dot);
    const subtitleText = document.createElement("span");
    subtitleText.textContent = isPositive
      ? `${friendName.username} owes you`
      : `You owe ${friendName.username}`;
    subtitle.appendChild(subtitleText);
    container.appendChild(subtitle);

    // UPI info (if available)
    const upiId = storedUser?.upiId;
    if (upiId) {
      // Separator — use solid color instead of gradient to avoid createPattern issues
      const sep = document.createElement("div");
      sep.style.cssText = `
        width: 100%; height: 1px; margin: 24px 0;
        background: rgba(255,255,255,0.06);
      `;
      container.appendChild(sep);

      const upiBox = document.createElement("div");
      upiBox.style.cssText = `
        width: 100%; display: flex; align-items: center; gap: 14px;
        padding: 14px 20px; border-radius: 14px;
        background: rgba(99,102,241,0.06); border: 1px solid rgba(99,102,241,0.15);
      `;
      // UPI Icon circle — use text-align instead of flex centering for html2canvas compat
      const iconCircle = document.createElement("div");
      iconCircle.textContent = "₹";
      iconCircle.style.cssText = `
        width: 36px; height: 36px; min-width: 36px; min-height: 36px;
        border-radius: 10px;
        background: rgba(99,102,241,0.12); color: #818cf8;
        text-align: center; line-height: 36px;
        font-size: 16px; font-weight: 700;
      `;
      upiBox.appendChild(iconCircle);

      const upiTextCol = document.createElement("div");
      upiTextCol.style.cssText = `display: flex; flex-direction: column; gap: 2px;`;
      const upiLabel = document.createElement("div");
      upiLabel.textContent = "PAY VIA UPI";
      upiLabel.style.cssText = `
        font-size: 9px; font-weight: 700; letter-spacing: 2px;
        color: rgba(129,140,248,0.5); text-transform: uppercase;
      `;
      const upiValue = document.createElement("div");
      upiValue.textContent = upiId;
      upiValue.style.cssText = `
        font-size: 15px; font-weight: 500; color: #c7d2fe;
        font-family: 'Segoe UI', Arial, sans-serif;
      `;
      upiTextCol.appendChild(upiLabel);
      upiTextCol.appendChild(upiValue);
      upiBox.appendChild(upiTextCol);
      container.appendChild(upiBox);
    }

    // Branding footer — use solid color instead of gradient
    const footerSep = document.createElement("div");
    footerSep.style.cssText = `
      width: 100%; height: 1px; margin-top: 24px;
      background: rgba(255,255,255,0.04);
    `;
    container.appendChild(footerSep);

    const footer = document.createElement("div");
    footer.textContent = "Tracked on FairFare";
    footer.style.cssText = `
      font-size: 10px; font-weight: 500; letter-spacing: 1.5px;
      color: #27272a; margin-top: 16px; text-transform: uppercase;
    `;
    container.appendChild(footer);

    document.body.appendChild(container);

    // Force a layout reflow so the browser computes actual dimensions
    // before html2canvas tries to read them. This is critical on mobile.
    // eslint-disable-next-line no-unused-expressions
    container.offsetHeight;

    try {
      // Read actual computed dimensions after reflow
      const containerRect = container.getBoundingClientRect();
      const captureW = Math.max(containerRect.width, 420);
      const captureH = Math.max(containerRect.height, 200);

      const blob = await toBlob(container, {
        backgroundColor: "#0a0a0a",
        pixelRatio: 3,
        width: captureW,
        height: captureH,
        style: {
          opacity: "1",
          position: "static"
        }
      });

      document.body.removeChild(container);
      const file = new File([blob], "balance.png", { type: "image/png" });

      if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        try {
          await navigator.share({
            files: [file],
            title: "Balance Summary",
            text: shareText,
          });
        } catch (shareError) {
          navigator.clipboard.writeText(shareText);
          toast.success("Balance text copied!");
        }
      } else {
        const item = new ClipboardItem({ "image/png": blob });
        await navigator.clipboard.write([item]);
        toast.success("Balance image copied! Paste in WhatsApp.");
        setTimeout(() => {
          navigator.clipboard.writeText(shareText);
          toast("Balance text copied!", { icon: "🔗" });
        }, 1500);
      }
    } catch (error) {
      // Safely remove container if it's still in the DOM
      if (container.parentNode) {
        document.body.removeChild(container);
      }
      console.error("Error sharing balance:", error);
      // Fallback: share text only instead of failing silently
      try {
        if (navigator.share) {
          await navigator.share({ title: "Balance Summary", text: shareText });
        } else {
          await navigator.clipboard.writeText(shareText);
          toast.success("Balance text copied to clipboard!");
        }
      } catch (fallbackErr) {
        toast.error("Failed to share balance");
      }
    }
  }, [friendId, userId, netBalance, friendName, storedUser]);

  return { handleShareBalance };
};
