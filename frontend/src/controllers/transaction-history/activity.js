/**
 * Activity text formatter controller.
 *
 * useGetActivityText(activityInfo)
 *   - getActivityText(): formats the friend's last-seen activity text
 *     ("Active", "Last seen today at …", week/month/year buckets).
 */

export const useGetActivityText = (activityInfo) => {
  const getActivityText = () => {
    if (!activityInfo) return "NO_ACTIVITY_DATA";
    const value = activityInfo.lastActive || activityInfo.updatedAt;
    if (!value) return "NO_ACTIVITY_DATA";

    const lastSeenDate = new Date(value);
    const now = new Date();
    let diffInSeconds = Math.floor((now - lastSeenDate) / 1000);

    // If last seen is in the future (clock skew), show Active
    if (diffInSeconds < 0) {
      diffInSeconds = Math.abs(diffInSeconds);
      if (diffInSeconds >= 10) diffInSeconds -= 10;
    }

    if (activityInfo.lastActive && diffInSeconds <= 10) {
      return "Active";
    }

    const options = {
      hour: "numeric",
      minute: "numeric",
      hour12: true,
    };
    const timeStr = lastSeenDate.toLocaleTimeString([], options);

    const isToday = lastSeenDate.toDateString() === now.toDateString();
    if (isToday) {
      return `Last seen today at ${timeStr}`;
    }

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday =
      lastSeenDate.toDateString() === yesterday.toDateString();
    if (isYesterday) {
      return `Last seen yesterday at ${timeStr}`;
    }

    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const lastSeenDayDate = new Date(
      lastSeenDate.getFullYear(),
      lastSeenDate.getMonth(),
      lastSeenDate.getDate()
    );
    const diffDays = Math.round(
      (today - lastSeenDayDate) / (1000 * 60 * 60 * 24)
    );

    // Handle months/years
    if (diffDays >= 30) {
      const diffMonths = Math.floor(diffDays / 30);
      const monthWords = [
        "",
        "a",
        "two",
        "three",
        "four",
        "five",
        "six",
        "seven",
        "eight",
        "nine",
        "ten",
        "eleven",
      ];
      if (diffMonths < 12) {
        return `Last seen ${monthWords[diffMonths]} month${
          diffMonths > 1 ? "s" : ""
        } ago`;
      } else {
        const diffYears = Math.floor(diffMonths / 12);
        return diffYears === 1
          ? "Last seen a year ago"
          : `Last seen ${diffYears} years ago`;
      }
    }

    // Handle weeks
    if (diffDays >= 21) return "Last seen three weeks ago";
    if (diffDays >= 14) return "Last seen two weeks ago";
    if (diffDays >= 7) return "Last seen a week ago";

    // Default: exact day
    return `Last seen on ${lastSeenDate.toLocaleDateString()} at ${timeStr}`;
  };

  return { getActivityText };
};
