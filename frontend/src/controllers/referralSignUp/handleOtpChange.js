import { useCallback } from "react";

/**
 * OTP input controller for the ReferralSignUp page.
 *
 * useHandleOtpChange(setOtp)
 *   - handleOtpChange(e): accepts the typed value only when it consists
 *     of digits and is 6 characters long or fewer.
 */
export const useHandleOtpChange = (setOtp) => {
  const handleOtpChange = useCallback(
    (e) => {
      const val = e.target.value;
      // 1. Check if the input is a number and length is <= 6
      if (/^\d*$/.test(val) && val.length <= 6) {
        setOtp(val);
      }
    },
    [setOtp]
  );

  return { handleOtpChange };
};
