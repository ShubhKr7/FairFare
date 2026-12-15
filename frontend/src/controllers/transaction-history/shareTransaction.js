import { useCallback } from "react";
import { toBlob } from "html-to-image";
import { toast } from "react-hot-toast";

/**
 * Share transaction receipt controller.
 *
 * useShareTransaction(friendId, userId)
 *   - handleShareTransaction(txId, amount, friendName, payerUpi): renders
 *     the on-screen receipt card off-screen, captures it with html-to-image,
 *     and shares via the Web Share API (mobile) or clipboard (desktop),
 *     with a text-only fallback when sharing the image fails.
 */

export const useShareTransaction = (friendId, userId) => {
  const handleShareTransaction = useCallback(
    async (txId, amount, friendName, payerUpi) => {
      const element = document.getElementById(`tx-card-${txId}`);
      if (!element) return;

      const shareLink = `https://fairfare-beta.vercel.app/transaction-history/${friendId}?sharer=${userId}#${txId}`;

      let shareText = `Hey! Just a friendly reminder about the transaction of ₹${amount}. You can check the details here: ${shareLink}`;
      if (payerUpi) {
        shareText += `\n\nPay to UPI: ${payerUpi}`;
      }

      try {
        const container = document.createElement("div");
        container.style.cssText = `
          position: fixed;
          left: 0;
          top: 0;
          z-index: -9999;
          opacity: 0;
          pointer-events: none;
          background: #0a0a0a;
          padding: 32px;
          display: flex;
          justify-content: center;
          align-items: center;
        `;

        const clone = element.cloneNode(true);
        clone.style.width = "340px";
        clone.style.minWidth = "340px";
        clone.style.borderRadius = "16px";
        clone.style.borderTopRightRadius = "16px";
        clone.style.borderTopLeftRadius = "16px";
        container.appendChild(clone);
        document.body.appendChild(container);

        // Force reflow to ensure styles are computed
        container.offsetHeight;

        const captureRect = container.getBoundingClientRect();

        const blob = await toBlob(container, {
          backgroundColor: "#0a0a0a",
          pixelRatio: 3,
          width: captureRect.width,
          height: captureRect.height,
          style: {
            opacity: "1",
            position: "static",
          },
        });
        document.body.removeChild(container);

        if (!blob) throw new Error("Could not generate image blob");

        const file = new File([blob], "receipt.png", {
          type: "image/png",
        });

        // Try Web Share API with files (mobile)
        if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
          try {
            await navigator.share({
              files: [file],
              title: "Transaction Receipt",
              text: shareText,
            });
          } catch {
            // Fallback if dual share fails (e.g. user cancelled but image already captured)
            navigator.clipboard.writeText(shareText);
            toast.success("Reminder text copied! Now share the image.");
          }
        } else {
          // Desktop: Copy image to clipboard
          const item = new ClipboardItem({
            "image/png": blob,
          });
          await navigator.clipboard.write([item]);
          toast.success("Image copied! Paste in WhatsApp.");

          // Also copy the text
          setTimeout(() => {
            navigator.clipboard.writeText(shareText);
            toast("Reminder link copied!", {
              icon: "🔗",
            });
          }, 1500);
        }
      } catch (error) {
        console.error("Error sharing:", error);
      }
    },
    [friendId, userId]
  );

  return { handleShareTransaction };
};
