import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../utils/api';
import Cookies from 'js-cookie';

const API_BASE = import.meta.env.VITE_API_BASE_URL;

// Fetch all dashboard data in a single request (BFF pattern)
export const fetchDashboardData = async () => {
  const userId = Cookies.get('id');
  if (!userId) throw new Error('No user ID');

  const response = await api.get(`${API_BASE}/user/dashboard/${userId}`);
  return response.data;
};

// Hook to fetch dashboard data with React Query caching
export const useDashboardData = () => {
  return useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboardData,
    staleTime: 30000, // 30 seconds - data is fresh for 30s
    gcTime: 5 * 60 * 1000, // 5 minutes - cache persists for 5 min
    refetchOnWindowFocus: false,
    retry: 1,
  });
};

// Hook for friend balances with React Query (replaces 2-second polling)
export const useFriendBalances = (userId, enabled = true) => {
  return useQuery({
    queryKey: ['friendBalances', userId],
    queryFn: async () => {
      const response = await api.post(`${API_BASE}/user/get-updated-friend-balances`, { userId });
      return response.data;
    },
    enabled: enabled && !!userId,
    staleTime: 10000, // 10 seconds - balances fresh for 10s
    gcTime: 2 * 60 * 1000, // 2 minutes
    refetchInterval: 15000, // Poll every 15s instead of 2s (7.5x reduction)
    refetchOnWindowFocus: false,
    retry: 1,
  });
};

// Prefetch dashboard data for faster navigation
export const usePrefetchDashboard = () => {
  const queryClient = useQueryClient();

  return () => {
    queryClient.prefetchQuery({
      queryKey: ['dashboard'],
      queryFn: fetchDashboardData,
      staleTime: 30000,
    });
  };
};