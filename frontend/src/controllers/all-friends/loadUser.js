import { useEffect } from "react";
import Cookies from "js-cookie";
import { getDashboardSnapshot } from "../../utils/dashboardCache";

/**
 * Mount-time controller that seeds user + friends state from the local
 * cache, refreshed by the dashboard snapshot when available.
 *
 * useLoadUser(setUser, setFriends)
 */
export const useLoadUser = (setUser, setFriends) => {
  useEffect(() => {
    let active = true;
    const loadUser = async () => {
      try {
        const storedUser = localStorage.getItem("user");
        let parsedUser = storedUser ? JSON.parse(storedUser) : null;
        const userId = Cookies.get("id");
        if (userId) {
          parsedUser = (await getDashboardSnapshot(userId)) || parsedUser;
        }
        if (active && parsedUser) {
          setUser(parsedUser);
          setFriends(parsedUser.friends || []);
        }
      } catch (error) {
        console.error("Could not load cached friends:", error);
      }
    };
    loadUser();
    return () => {
      active = false;
    };
  }, []);
};
