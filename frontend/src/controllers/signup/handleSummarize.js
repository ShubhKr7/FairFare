import { useCallback } from "react";

/**
 * "Summarize with AI" trigger for the Sign Up page.
 *
 * useHandleSummarize(setIsSummarizing, setShowSummary, setSummaryTemplateIndex)
 *   - handleSummarize(): kicks off the fake AI-summarizing flow and picks a
 *     random summary template.
 */
export const useHandleSummarize = (
  setIsSummarizing,
  setShowSummary,
  setSummaryTemplateIndex
) => {
  const handleSummarize = useCallback(() => {
    setIsSummarizing(true);
    setShowSummary(false);
    setSummaryTemplateIndex(Math.floor(Math.random() * 3));
  }, [setIsSummarizing, setShowSummary, setSummaryTemplateIndex]);

  return { handleSummarize };
};
