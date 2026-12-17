import { useCallback } from "react";
import { isValidUpi } from "../../hooks/profile/useProfileStates";

/**
 * Validation and file handling controller.
 *
 * useValidation(profile, setProfile, setUsername, setUpiError, setFile, setSelectedAvatarPath, setPreview, file, selectedAvatarPath)
 *   - handleChange(): handles form field changes with validation
 *   - handleGenderChange(): handles gender selection
 *   - validateUpi(): validates UPI ID
 *   - handleFileChange(): handles custom file upload
 *   - handleAvatarSelect(): handles predefined avatar selection
 */
export const useValidation = (
  profile,
  setProfile,
  setUsername,
  setUpiError,
  setFile,
  setSelectedAvatarPath,
  setPreview,
  file,
  selectedAvatarPath
) => {
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    let sanitizedValue = name === "username" ? value.replace(/\s/g, "") : value;
    // UPI IDs must not start or end with spaces
    if (name === "upiId") {
      sanitizedValue = sanitizedValue.trim();
    }
    setUsername(sanitizedValue);
    setProfile({ ...profile, [name]: sanitizedValue });

    if (name === "upiId") {
      if (!sanitizedValue) {
        setUpiError("UPI ID cannot be empty");
      } else if (!isValidUpi(sanitizedValue)) {
        setUpiError("Enter a valid UPI ID (e.g. name@ybl, not name@gmail)");
      } else {
        setUpiError("");
      }
    }
  }, [profile, setProfile, setUsername, setUpiError]);

  const handleGenderChange = useCallback((value) => {
    setProfile({ ...profile, gender: value });
  }, [profile, setProfile]);

  const validateUpi = useCallback(() => {
    const vpa = (profile.upiId || "").trim();
    if (!vpa) {
      setUpiError("UPI ID cannot be empty");
    } else if (!isValidUpi(vpa)) {
      setUpiError("Enter a valid UPI ID (e.g. name@ybl, not name@gmail)");
    } else {
      setUpiError("");
    }
  }, [profile, setUpiError]);

  const handleFileChange = useCallback((e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    if (!selected.type.startsWith("image/")) {
      alert("Please select an image file");
      return;
    }
    if (selected.size > 5 * 1024 * 1024) {
      alert("Image must be < 5MB");
      return;
    }
    setFile(selected);
    setSelectedAvatarPath(null); // custom upload overrides predefined avatar
    const reader = new FileReader();
    reader.onload = (ev) => setPreview(ev.target?.result);
    reader.readAsDataURL(selected);
  }, [setFile, setSelectedAvatarPath, setPreview]);

  const handleAvatarSelect = useCallback((avatarSrc, publicPath) => {
    // Use the public path directly — no Cloudinary upload needed for predefined avatars
    setSelectedAvatarPath(publicPath);
    setFile(null); // clear any custom file upload
    setPreview(avatarSrc);
    // toast.success("Avatar selected! Click 'Update Profile' to save."); // toast not available here, will be in page
  }, [setSelectedAvatarPath, setFile, setPreview]);

  return {
    handleChange,
    handleGenderChange,
    validateUpi,
    handleFileChange,
    handleAvatarSelect,
  };
};