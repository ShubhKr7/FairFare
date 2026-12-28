import { renderHook } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { usePublicProfileStates } from "../../../../src/hooks/public-profile/usePublicProfileStates";
import { MemoryRouter } from "react-router-dom";
import Cookies from "js-cookie";

vi.mock("js-cookie");

describe("usePublicProfileStates", () => {
  it("should initialize with default values", () => {
    vi.mocked(Cookies.get).mockReturnValue("user123");

    const wrapper = ({ children }) => (
      <MemoryRouter initialEntries={["/public-profile/123?from=transactions"]}>
        {children}
      </MemoryRouter>
    );

    const { result } = renderHook(() => usePublicProfileStates(), { wrapper });

    expect(result.current.loading).toBe(true);
    expect(result.current.email).toBe("");
    expect(result.current.username).toBe("");
    expect(result.current.profilePhotoUrl).toBe(null);
    expect(result.current.isFriend).toBe(false);
    expect(result.current.requestSent).toBe(false);
    expect(result.current.hasError).toBe(false);
    expect(result.current.friendId).toBe(null);
    expect(result.current.showPhoto).toBe(false);
    expect(result.current.currentUserId).toBe("user123");
    expect(result.current.fromTransactions).toBe(true);
  });

  it("should detect when not from transactions", () => {
    const wrapper = ({ children }) => (
      <MemoryRouter initialEntries={["/public-profile/123"]}>
        {children}
      </MemoryRouter>
    );

    const { result } = renderHook(() => usePublicProfileStates(), { wrapper });
    expect(result.current.fromTransactions).toBe(false);
  });
});
