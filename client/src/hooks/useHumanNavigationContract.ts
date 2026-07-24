import { trpc } from "@/lib/trpc";

const HUMAN_NAVIGATION_CONTRACT_FLAG = "human_navigation_contract";

type HumanNavigationContractContext = {
  role?: string;
  sessionHash?: string;
};

/**
 * Uses PCP for progressive control of the Chapter 1 experience contract.
 * The transparent disclosure defaults to visible in an older environment that
 * has not yet received the flag record; an explicit PCP disable still wins.
 */
export function useHumanNavigationContract(context: HumanNavigationContractContext = {}) {
  const query = trpc.pcp.evaluateFlag.useQuery({
    key: HUMAN_NAVIGATION_CONTRACT_FLAG,
    jurisdictionCode: "KE",
    role: context.role,
    sessionHash: context.sessionHash,
  }, { retry: false, staleTime: 60_000 });

  return {
    enabled: query.data?.enabled ?? true,
    rolloutReason: query.data?.reason ?? "legacy_transparent_default",
    isLoading: query.isLoading,
  };
}
