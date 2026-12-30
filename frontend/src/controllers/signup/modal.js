import { useEffect } from "react";

/**
 * Modal-related effects for the Sign Up page.
 *
 * useModalEffects(activeModal, isSummarizing, setIsSummarizing,
 *                 setShowSummary, setThinkingText)
 *   - When the modal closes, reset the summarizing/summary state.
 *   - While summarizing, cycle through the AI "thinking" steps and,
 *     when done, stop the spinner and reveal the summary.
 */
export const useModalEffects = (
  activeModal,
  isSummarizing,
  setIsSummarizing,
  setShowSummary,
  setThinkingText
) => {
  useEffect(() => {
    if (!activeModal) {
      setIsSummarizing(false);
      setShowSummary(false);
      setThinkingText("");
    }
  }, [activeModal, setIsSummarizing, setShowSummary, setThinkingText]);

  useEffect(() => {
    let interval;
    if (isSummarizing) {
      const steps = [
        "Reading document...",
        "Analyzing legal clauses...",
        "Extracting key points...",
        "Simplifying language...",
        "Finalizing summary...",
      ];
      let stepIndex = 0;
      setThinkingText(steps[0]);

      interval = setInterval(() => {
        stepIndex++;
        if (stepIndex < steps.length) {
          setThinkingText(steps[stepIndex]);
        } else {
          clearInterval(interval);
          setIsSummarizing(false);
          setShowSummary(true);
        }
      }, 800);
    }
    return () => clearInterval(interval);
  }, [
    isSummarizing,
    setIsSummarizing,
    setShowSummary,
    setThinkingText,
  ]);

  return {};
};
