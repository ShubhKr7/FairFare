import { useCallback } from "react";
import toast from "react-hot-toast";
import { authFetch } from "../../utils/authFetch";
import Cookies from "js-cookie";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Profile update controller.
 *
 * useUpdateProfile(userId, profile, selectedAvatarPath, file, setLoading, setUser, setProfile, setPreview, setUsername, setSelectedAvatarPath, setFile, navigate)
 *   - saveProfile(): saves profile fields to the backend
 *   - uploadPhoto(): uploads profile photo to Cloudinary
 *   - handleSubmit(): combined submit handler for the form
 */
export const useUpdateProfile = (
  userId,
  profile,
  selectedAvatarPath,
  file,
  setUploading,
  setUser,
  setProfile,
  setPreview,
  setUsername,
  setSelectedAvatarPath,
  setFile,
  navigate
) => {
  const saveProfileFields = useCallback(async (currentUserId) => {
    const trimmedUsername = profile.username.trim();
    if (!trimmedUsername) {
      return { ok: false, error: "Username cannot be empty" };
    }
    const payload = {
      username: trimmedUsername,
      upiId: (profile.upiId || "").trim(),
      gender: profile.gender,
    };
    // If a predefined avatar was selected, include it so the backend saves it directly
    if (selectedAvatarPath) {
      payload.avatarUrl = selectedAvatarPath;
    }
    return authFetch(`${API_BASE}/user/${currentUserId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }, [profile, selectedAvatarPath]);

  const uploadPhoto = useCallback(async (currentUserId) => {
    if (!file) return null;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("profilePhoto", file);
      const resp = await authFetch(`${API_BASE}/user/${currentUserId}/photo`, {
        method: "PUT",
        body: formData,
      });
      return resp;
    } catch (err) {
      console.error("Photo upload error:", err);
      throw err;
    } finally {
      setUploading(false);
    }
  }, [file, setUploading]);

  const validateSubmit = useCallback(() => {
    if (!profile.gender) {
      return { ok: false, error: "Please select a gender" };
    }

    if (profile.username && /\s/.test(profile.username)) {
      return { ok: false, error: "Username cannot contain spaces" };
    }

    const upiId = (profile.upiId || "").trim();
    if (!upiId) {
      return { ok: false, error: "UPI ID cannot be empty" };
    }

    return { ok: true };
  }, [profile]);

  const processUpload = useCallback(async (currentUserId, fetchedUser) => {
    if (!file || selectedAvatarPath) return fetchedUser;

    try {
      const photoResp = await uploadPhoto(currentUserId);
      if (photoResp?.ok) {
        const photoData = await photoResp.json();
        return photoData.user;
      }
    } catch (err) {
      console.error("Photo upload failed during submit:", err);
    }
    return fetchedUser;
  }, [file, selectedAvatarPath, uploadPhoto]);

  const updateState = useCallback(
    (fetchedUser) => {
      localStorage.setItem("user", JSON.stringify(fetchedUser));
      setUser(fetchedUser);
      setProfile({
        username: fetchedUser.username || "",
        upiId: fetchedUser.upiId || "",
        email: fetchedUser.email || "",
        gender: fetchedUser.gender || "Do not disclose",
      });
      setUsername(fetchedUser.username || "");
      if (fetchedUser.profilePhotoUrl) {
        setPreview(fetchedUser.profilePhotoUrl);
      }
      // Clear temporary state
      setSelectedAvatarPath(null);
      setFile(null);
    },
    [setUser, setProfile, setPreview, setUsername, setSelectedAvatarPath, setFile]
  );

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();

    // Validate
    const validation = validateSubmit();
    if (!validation.ok) return validation;

    try {
      const currentUserId = Cookies.get("id");
      if (!currentUserId) return { ok: false, error: "User not authenticated" };

      const response = await saveProfileFields(currentUserId);
      const data = await response.json();
      let fetchedUser = data.user;

      // Process photo upload if needed
      fetchedUser = await processUpload(currentUserId, fetchedUser);

      if (response.ok) {
        updateState(fetchedUser);
        toast.success("Profile updated successfully!");
        navigate("/dashboard");
        return { ok: true, message: "Profile updated successfully!", redirect: "/dashboard" };
      } else {
        console.error("Unexpected response:", response);
        return { ok: false, error: "Failed to update profile" };
      }
    } catch (err) {
      console.error("Error updating profile:", err);
      return { ok: false, error: "Error updating profile. Please try again." };
    }
  }, [
    validateSubmit,
    saveProfileFields,
    processUpload,
    updateState,
    navigate,
  ]);

  return { handleSubmit };
};