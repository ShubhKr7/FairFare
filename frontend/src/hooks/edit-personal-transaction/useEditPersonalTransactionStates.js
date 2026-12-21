import { useState } from "react";

/**
 * States hook for the EditPersonalTransaction page.
 *
 * Groups all state into sub-hooks so the page can destructure by group:
 *
 * useEditPersonalTransactionStates() ->
 *   {
 *     useFormState:    { form, setForm },
 *     useOverlayState: { successOverlay, errorOverlay, ...setters },
 *     useLoadingState: { isLoading, setIsLoading }
 *   }
 */

export const useFormState = () => {
  const [form, setForm] = useState({
    description: "",
    amount: "",
    date: new Date().toLocaleDateString("en-CA"),
    time: new Date().toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    }),
  });

  return { form, setForm };
};

export const useOverlayState = () => {
  const [successOverlay, setSuccessOverlay] = useState(false);
  const [errorOverlay, setErrorOverlay] = useState(null);

  return {
    successOverlay,
    setSuccessOverlay,
    errorOverlay,
    setErrorOverlay,
  };
};

export const useLoadingState = () => {
  const [isLoading, setIsLoading] = useState(false);

  return { isLoading, setIsLoading };
};

/**
 * Combined hook returning every state group for the EditPersonalTransaction page.
 */
export const useEditPersonalTransactionStates = () => {
  // Local vars must NOT shadow the sub-hook names (TDZ error).
  const formState = useFormState();
  const overlayState = useOverlayState();
  const loadingState = useLoadingState();

  return {
    useFormState: formState,
    useOverlayState: overlayState,
    useLoadingState: loadingState,
  };
};

export default useEditPersonalTransactionStates;
