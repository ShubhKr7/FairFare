import { useEffect } from "react";

/**
 * Mount controller for the ReferralSignUp page.
 *
 * useReferralMount(handleScrollTop, searchParams, setEmail)
 *   - On mount: smooth-scrolls to the top of the page.
 *   - If an ?email= query param is present, pre-fills the email field
 *     from the invitation link.
 */
export const useReferralMount = (handleScrollTop, searchParams, setEmail) => {
  useEffect(() => {
    handleScrollTop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const emailFromUrl = searchParams.get("email");

    if (emailFromUrl) {
      setEmail(emailFromUrl);
    }
  }, [searchParams, setEmail]);

  return {};
};
