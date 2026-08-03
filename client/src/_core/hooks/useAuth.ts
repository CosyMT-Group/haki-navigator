import { trpc } from "@/lib/trpc";
import { useCallback, useMemo } from "react";

// Mock user for frontend bypass
const MOCK_USER = {
  id: 1,
  openId: "anonymous-admin",
  name: "Anonymous Admin",
  email: "admin@hakinavigator.org",
  role: "admin",
  county: "Nairobi",
  lifeStage: "Adult",
  preferredLanguage: "en",
};

export function useAuth(_options?: any) {
  const utils = trpc.useUtils();
  
  // Still run the query but we will ignore its loading/error state for UI
  const meQuery = trpc.auth.me.useQuery(undefined, {
    retry: false,
    refetchOnWindowFocus: false,
  });

  const logout = useCallback(async () => {
    // Logout does nothing in bypass mode
    console.log("Logout disabled in bypass mode");
    utils.auth.me.setData(undefined, null);
  }, [utils]);

  const state = useMemo(() => {
    return {
      user: MOCK_USER as any,
      loading: false,
      error: null,
      isAuthenticated: true,
    };
  }, []);

  return {
    ...state,
    refresh: () => meQuery.refetch(),
    logout,
  };
}
