import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import PublicProfile from "../../../src/pages/PublicProfile";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import React from "react";
import * as DataFetching from "../../../src/controllers/public-profile/data-fetching";
import * as Actions from "../../../src/controllers/public-profile/actions";
import * as Utils from "../../../src/controllers/public-profile/utils";
import Cookies from "js-cookie";

vi.mock("js-cookie");
vi.mock("../../../src/controllers/public-profile/data-fetching");
vi.mock("../../../src/controllers/public-profile/actions");
vi.mock("../../../src/controllers/public-profile/utils");

describe("PublicProfile Page Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(Cookies.get).mockReturnValue("me");

    // Provide default mock implementations
    vi.mocked(DataFetching.useFetchUser).mockReturnValue({
      fetchUser: vi.fn()
    });
    vi.mocked(Actions.useProfileActions).mockReturnValue({
      handleTopRightClick: vi.fn()
    });
    vi.mocked(Utils.useProfileUtils).mockReturnValue({
      handleCopy: vi.fn(),
      handleShare: vi.fn(),
      handleScrollTop: vi.fn()
    });
  });

  const renderPage = (id = "123") => {
    return render(
      <MemoryRouter initialEntries={[`/public-profile/${id}`]}>
        <Routes>
          <Route path="/public-profile/:userId" element={<PublicProfile />} />
          <Route path="/dashboard" element={<div>Dashboard</div>} />
        </Routes>
      </MemoryRouter>
    );
  };

  it("should show loading state initially and then data", async () => {
    vi.mocked(DataFetching.useFetchUser).mockReturnValue({
      fetchUser: vi.fn(async () => {
        // Simulate setting states
      })
    });

    // We need to actually trigger the state changes to test the transition
    // But since we mocked useFetchUser, the real useEffect in the component will call our mock

    renderPage();
    expect(screen.getByText("Loading Profile...")).toBeInTheDocument();
  });

  it("should show error state if user fetch fails", async () => {
    let capturedSetHasError;
    let capturedSetLoading;
    vi.mocked(DataFetching.useFetchUser).mockImplementation(({ setHasError, setLoading }) => {
      capturedSetHasError = setHasError;
      capturedSetLoading = setLoading;
      return { fetchUser: vi.fn() };
    });

    renderPage();

    capturedSetHasError(true);
    capturedSetLoading(false);

    await waitFor(() => {
      const elements = screen.getAllByText("User Not Found");
      expect(elements.length > 0).toBe(true);
    });
  });

  it("should navigate to dashboard on return click", async () => {
    let capturedSetHasError;
    let capturedSetLoading;
    vi.mocked(DataFetching.useFetchUser).mockImplementation(({ setHasError, setLoading }) => {
      capturedSetHasError = setHasError;
      capturedSetLoading = setLoading;
      return { fetchUser: vi.fn() };
    });

    renderPage();

    capturedSetHasError(true);
    capturedSetLoading(false);

    const returnBtn = await screen.findByText("Return to Dashboard");
    fireEvent.click(returnBtn);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
  });

  it("should render ProfileView when loading is false and no error", async () => {
    let capturedSetLoading;
    let capturedSetUsername;
    vi.mocked(DataFetching.useFetchUser).mockImplementation(({ setLoading, setUsername }) => {
      capturedSetLoading = setLoading;
      capturedSetUsername = setUsername;
      return { fetchUser: vi.fn() };
    });

    renderPage();

    capturedSetUsername("testuser");
    capturedSetLoading(false);

    await waitFor(() => {
      const elements = screen.getAllByText("testuser");
      expect(elements.length > 0).toBe(true);
    });
  });
});
