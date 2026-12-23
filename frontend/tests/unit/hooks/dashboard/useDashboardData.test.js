// =============================================================================
// frontend/tests/unit/hooks/dashboard/useDashboardData.test.js
// Unit tests for useDashboardData.js (100% code coverage)
// =============================================================================

// @vitest-environment jsdom

import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

// Top-level mocks for modules imported by useDashboardData.js
vi.mock("js-cookie", () => ({
    default: {
        get: vi.fn(),
    },
}));

vi.mock("../../../../src/utils/api", () => ({
    default: {
        get: vi.fn(),
        post: vi.fn(),
    },
}));

vi.mock("@tanstack/react-query", () => ({
    useQuery: vi.fn(),
    useQueryClient: vi.fn(),
}));

import Cookies from "js-cookie";
import api from "../../../../src/utils/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
    fetchDashboardData,
    useDashboardData,
    useFriendBalances,
    usePrefetchDashboard,
} from "../../../../src/hooks/useDashboardData";

describe("useDashboardData.js module", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("fetchDashboardData", () => {
        it("throws an error if no user ID is found in cookies", async () => {
            Cookies.get.mockReturnValue(undefined);

            await expect(fetchDashboardData()).rejects.toThrow("No user ID");
            expect(Cookies.get).toHaveBeenCalledWith("id");
            expect(api.get).not.toHaveBeenCalled();
        });

        it("fetches dashboard data when user ID is present in cookies", async () => {
            Cookies.get.mockReturnValue("user-123");
            const mockData = { totalBalance: 100, groups: [] };
            api.get.mockResolvedValue({ data: mockData });

            const data = await fetchDashboardData();

            expect(Cookies.get).toHaveBeenCalledWith("id");
            const expectedUrl = `${import.meta.env.VITE_API_BASE_URL}/user/dashboard/user-123`;
            expect(api.get).toHaveBeenCalledWith(expectedUrl);
            expect(data).toEqual(mockData);
        });
    });

    describe("useDashboardData", () => {
        it("configures useQuery correctly for dashboard data", () => {
            const mockQueryResult = { data: { totalBalance: 100 }, isLoading: false };
            useQuery.mockReturnValue(mockQueryResult);

            const { result } = renderHook(() => useDashboardData());

            expect(useQuery).toHaveBeenCalledTimes(1);
            const queryOptions = useQuery.mock.calls[0][0];

            expect(queryOptions.queryKey).toEqual(["dashboard"]);
            expect(queryOptions.queryFn).toBe(fetchDashboardData);
            expect(queryOptions.staleTime).toBe(30000);
            expect(queryOptions.gcTime).toBe(5 * 60 * 1000);
            expect(queryOptions.refetchOnWindowFocus).toBe(false);
            expect(queryOptions.retry).toBe(1);

            expect(result.current).toBe(mockQueryResult);
        });
    });

    describe("useFriendBalances", () => {
        it("configures useQuery correctly with default enabled=true and valid userId", () => {
            const mockQueryResult = { data: [{ friendId: "f1", balance: 50 }], isLoading: false };
            useQuery.mockReturnValue(mockQueryResult);

            const { result } = renderHook(() => useFriendBalances("user-123"));

            expect(useQuery).toHaveBeenCalledTimes(1);
            const queryOptions = useQuery.mock.calls[0][0];

            expect(queryOptions.queryKey).toEqual(["friendBalances", "user-123"]);
            expect(typeof queryOptions.queryFn).toBe("function");
            expect(queryOptions.enabled).toBe(true);
            expect(queryOptions.staleTime).toBe(10000);
            expect(queryOptions.gcTime).toBe(2 * 60 * 1000);
            expect(queryOptions.refetchInterval).toBe(15000);
            expect(queryOptions.refetchOnWindowFocus).toBe(false);
            expect(queryOptions.retry).toBe(1);

            expect(result.current).toBe(mockQueryResult);
        });

        it("executes the inline queryFn to fetch updated friend balances", async () => {
            useQuery.mockReturnValue({});
            renderHook(() => useFriendBalances("user-123"));

            const queryOptions = useQuery.mock.calls[0][0];
            const mockData = [{ friendId: "f1", balance: 50 }];
            api.post.mockResolvedValue({ data: mockData });

            const data = await queryOptions.queryFn();

            const expectedUrl = `${import.meta.env.VITE_API_BASE_URL}/user/get-updated-friend-balances`;
            expect(api.post).toHaveBeenCalledWith(expectedUrl, { userId: "user-123" });
            expect(data).toEqual(mockData);
        });

        it("disables the query when enabled is false or userId is falsy", () => {
            // Scenario 1: enabled = false, userId present
            useQuery.mockReturnValue({});
            renderHook(() => useFriendBalances("user-123", false));
            expect(useQuery.mock.calls[0][0].enabled).toBe(false);

            vi.clearAllMocks();

            // Scenario 2: enabled = true, userId null
            renderHook(() => useFriendBalances(null, true));
            expect(useQuery.mock.calls[0][0].enabled).toBe(false);

            vi.clearAllMocks();

            // Scenario 3: enabled = true, userId undefined
            renderHook(() => useFriendBalances(undefined));
            expect(useQuery.mock.calls[0][0].enabled).toBe(false);
        });
    });

    describe("usePrefetchDashboard", () => {
        it("returns a prefetch function that calls queryClient.prefetchQuery", () => {
            const mockPrefetchQuery = vi.fn();
            useQueryClient.mockReturnValue({
                prefetchQuery: mockPrefetchQuery,
            });

            const { result } = renderHook(() => usePrefetchDashboard());

            expect(useQueryClient).toHaveBeenCalledTimes(1);
            expect(typeof result.current).toBe("function");

            // Execute the prefetch function returned by the hook
            act(() => {
                result.current();
            });

            expect(mockPrefetchQuery).toHaveBeenCalledTimes(1);
            expect(mockPrefetchQuery).toHaveBeenCalledWith({
                queryKey: ["dashboard"],
                queryFn: fetchDashboardData,
                staleTime: 30000,
            });
        });
    });
});