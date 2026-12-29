import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useProfileActions } from "../../../../src/controllers/public-profile/actions";
import api from "../../../../src/utils/api";
import Swal from "sweetalert2";

vi.mock("../../../../src/utils/api");
vi.mock("sweetalert2", () => ({
  default: {
    fire: vi.fn(),
  },
}));

describe("useProfileActions", () => {
  const navigate = vi.fn();
  const deps = {
    currentUserId: "me",
    userId: "user1",
    username: "tester",
    email: "test@test.com",
    isFriend: false,
    setIsFriend: vi.fn(),
    requestSent: false,
    setRequestSent: vi.fn(),
    navigate,
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("handleTopRightClick should redirect to login if not authenticated", async () => {
    const { result } = renderHook(() =>
      useProfileActions({ ...deps, currentUserId: null })
    );
    await result.current.handleTopRightClick();

    expect(navigate).toHaveBeenCalledWith(expect.stringContaining("/log-in"));
  });

  it("handleTopRightClick should do nothing if request already sent", async () => {
    const { result } = renderHook(() =>
      useProfileActions({ ...deps, requestSent: true })
    );
    await result.current.handleTopRightClick();

    expect(Swal.fire).not.toHaveBeenCalled();
  });

  it("handleTopRightClick should send friend request when confirmed", async () => {
    vi.mocked(Swal.fire).mockResolvedValueOnce({ isConfirmed: true });
    vi.mocked(api.post).mockResolvedValueOnce({ status: 200 });

    const { result } = renderHook(() => useProfileActions(deps));
    await result.current.handleTopRightClick();

    expect(Swal.fire).toHaveBeenCalled();
    expect(api.post).toHaveBeenCalledWith(expect.stringContaining("/send"), {
      fromUserId: "me",
      toEmail: ["test@test.com"],
    });
    expect(deps.setRequestSent).toHaveBeenCalledWith(true);
  });

  it("handleTopRightClick should handle send friend request error", async () => {
    vi.mocked(Swal.fire).mockResolvedValueOnce({ isConfirmed: true });
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Failed"));

    const { result } = renderHook(() => useProfileActions(deps));
    await result.current.handleTopRightClick();

    expect(Swal.fire).toHaveBeenCalledTimes(2); // Confirmation + Error
  });

  it("handleTopRightClick should remove friend when confirmed", async () => {
    vi.mocked(Swal.fire).mockResolvedValueOnce({ isConfirmed: true });
    vi.mocked(api.post).mockResolvedValueOnce({ status: 200 });

    const { result } = renderHook(() =>
      useProfileActions({ ...deps, isFriend: true })
    );
    await result.current.handleTopRightClick();

    expect(Swal.fire).toHaveBeenCalled();
    expect(api.post).toHaveBeenCalledWith(expect.stringContaining("/remove-friend"), {
      friendId: "user1",
      userId: "me",
    });
    expect(deps.setIsFriend).toHaveBeenCalledWith(false);
  });

  it("handleTopRightClick should handle remove friend error with balance", async () => {
    vi.mocked(Swal.fire).mockResolvedValueOnce({ isConfirmed: true });
    vi.mocked(api.post).mockRejectedValueOnce({
      response: {
        data: { message: "Settlement needed", balance: 100.5 },
      },
    });

    const { result } = renderHook(() =>
      useProfileActions({ ...deps, isFriend: true })
    );
    await result.current.handleTopRightClick();

    expect(Swal.fire).toHaveBeenCalledTimes(2);
    expect(vi.mocked(Swal.fire).mock.calls[1][0].text).toContain("₹100.50");
  });

  it("handleTopRightClick should handle generic remove friend error", async () => {
    vi.mocked(Swal.fire).mockResolvedValueOnce({ isConfirmed: true });
    vi.mocked(api.post).mockRejectedValueOnce(new Error("Network Error"));

    const { result } = renderHook(() =>
      useProfileActions({ ...deps, isFriend: true })
    );
    await result.current.handleTopRightClick();

    expect(Swal.fire).toHaveBeenCalledTimes(2);
  });
});
