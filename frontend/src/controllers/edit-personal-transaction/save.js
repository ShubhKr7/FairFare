import { useCallback } from "react";
import toast from "react-hot-toast";

/**
 * Save controller for the EditPersonalTransaction page.
 *
 * useSave(api, originalExpense, form, navigate,
 *         setIsLoading, setSuccessOverlay, setErrorOverlay)
 *   - handleSave(): validates the form, PUTs the updated expense, and shows
 *     the success overlay + navigates back, or sets the error overlay.
 */
export const useSave = (
  api,
  originalExpense,
  form,
  navigate,
  setIsLoading,
  setSuccessOverlay,
  setErrorOverlay
) => {
  const handleSave = useCallback(async () => {
    if (
      !form.description.trim() ||
      !form.amount ||
      parseFloat(form.amount) <= 0
    ) {
      toast.error("Please fill description and a valid amount");
      return;
    }

    try {
      setIsLoading(true);
      const combinedDate = new Date(`${form.date}T${form.time}`);
      const payload = {
        description: form.description,
        amount: parseFloat(form.amount),
        date: combinedDate,
      };

      await api.put(`/expenses/personal/${originalExpense._id}`, payload);
      setSuccessOverlay(true);

      setTimeout(() => {
        setSuccessOverlay(false);
        navigate(-1);
      }, 2500);
    } catch (error) {
      console.error("Error updating transaction:", error);
      setErrorOverlay(
        error.response?.data?.message || "Failed to update record"
      );
    } finally {
      setIsLoading(false);
    }
  }, [
    api,
    originalExpense,
    form,
    navigate,
    setIsLoading,
    setSuccessOverlay,
    setErrorOverlay,
  ]);

  return { handleSave };
};
