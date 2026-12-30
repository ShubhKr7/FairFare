import { useEffect } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Mount controller for the Sign Up page.
 *
 * useSignupMount(handleScrollTop, setTermsContent, setPrivacyContent,
 *                 setLoadingDocs)
 *   - On mount: smooth-scrolls to the top of the page.
 *   - On mount: fetches the active Terms and Privacy Policy documents.
 */
export const useSignupMount = (
  handleScrollTop,
  setTermsContent,
  setPrivacyContent,
  setLoadingDocs
) => {
  useEffect(() => {
    handleScrollTop();
  }, [handleScrollTop]);

  // Fetch Terms and Privacy Policy on component mount
  useEffect(() => {
    const fetchLegalDocs = async () => {
      try {
        const [termsRes, privacyRes] = await Promise.all([
          axios.get(`${API_BASE}/terms/active?type=terms`),
          axios.get(`${API_BASE}/terms/active?type=privacy`),
        ]);

        if (termsRes.data?.term) {
          setTermsContent(termsRes.data.term);
        }
        if (privacyRes.data?.term) {
          setPrivacyContent(privacyRes.data.term);
        }
      } catch (error) {
        console.error("Error fetching legal documents:", error);
        toast.error("Failed to load legal documents");
      } finally {
        setLoadingDocs(false);
      }
    };

    fetchLegalDocs();
  }, [setTermsContent, setPrivacyContent, setLoadingDocs]);

  return {};
};
