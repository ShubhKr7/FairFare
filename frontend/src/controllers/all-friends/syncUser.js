import { useEffect } from "react";
import Cookies from "js-cookie";
import api from "../../utils/api";

const API_BASE = import.meta.env.VITE_API_BASE_URL;

/**
 * Mount-time controller that keeps the local user copy in sync with the
 * server (via the last-updated check), updating state + localStorage.
 *
 * useSyncUser(user, setUser)
 */
export const useSyncUser = (user, setUser) => {
  useEffect(() => {
    async function getDetails() {
      const userId = Cookies.get("id");

      try {
        if (user) {
          const lastUpdatedAtUser = await api.get(
            `${API_BASE}/user/last-updated-at/${userId}`
          );
          if (
            new Date(lastUpdatedAtUser.data.lastUpdatedAt).getTime() !==
            new Date(user.updatedAt).getTime()
          ) {
            const response = await api.get(`${API_BASE}/user/${userId}`);
            if (response.status === 200) {
              setUser(response.data.user);
              localStorage.setItem("user", JSON.stringify(response.data.user));
            }
          }
        } else {
          const response = await api.get(`${API_BASE}/user/${userId}`);
          if (response.status === 200) {
            setUser(response.data.user);
            localStorage.setItem("user", JSON.stringify(response.data.user));
          }
        }
      } catch (err) {
        console.error("Error fetching user:", err);
      }
    }
    getDetails();
  }, []);
};
