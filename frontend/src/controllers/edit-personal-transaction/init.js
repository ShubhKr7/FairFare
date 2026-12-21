import { useEffect } from "react";
import toast from "react-hot-toast";

/**
 * Init effects controller for the EditPersonalTransaction page.
 *
 * useInitEffects(handleScrollTop, originalExpense, navigate, setForm)
 *   - Scrolls to top on mount.
 *   - Populates the form from the expense passed via router location state;
 *     if none is present, toasts an error and navigates back.
 */
export const useInitEffects = (
  handleScrollTop,
  originalExpense,
  navigate,
  setForm
) => {
  // Mount effect - scroll to top
  useEffect(() => {
    handleScrollTop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Populate the form from the router-provided expense
  useEffect(() => {
    if (originalExpense) {
      const d = new Date(
        originalExpense.time || originalExpense.date || originalExpense.createdAt
      );
      setForm({
        description: originalExpense.title || originalExpense.description || "",
        amount: originalExpense.amount.toString(),
        date: d.toLocaleDateString("en-CA"),
        time: d.toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
    } else {
      toast.error("No transaction data found");
      navigate(-1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [originalExpense, navigate]);
};
