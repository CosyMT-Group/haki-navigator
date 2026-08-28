import { useCallback } from "react";
import { toast } from "sonner";

/**
 * A minimal adapter over one tRPC query the optimistic update needs to touch.
 * Bind these to a specific `utils.<router>.<query>` proxy at the call site --
 * this hook stays generic across routers by taking the bound functions
 * rather than the router/query names themselves.
 */
export interface OptimisticQueryHandle<TData> {
  getData: () => TData | undefined;
  setData: (updater: (previous: TData | undefined) => TData) => void;
  invalidate: () => Promise<unknown> | void;
  /** Cancel any in-flight fetch for this query before overwriting the cache. */
  cancel?: () => Promise<unknown> | void;
}

export interface UseOptimisticMutationOptions<TVariables, TData> {
  /** The underlying tRPC mutation call, e.g. `(v) => toggleSaveMutation.mutateAsync(v)`. */
  mutate: (variables: TVariables) => Promise<unknown>;
  /** The query whose cache should reflect the change immediately. */
  query: OptimisticQueryHandle<TData>;
  /** Derive the next cache value from the current one and the mutation's variables. */
  applyOptimisticUpdate: (previous: TData | undefined, variables: TVariables) => TData;
  /** Shown via the app's toast system if the mutation fails and the update is rolled back. */
  errorMessage?: string | ((error: unknown) => string);
}

/**
 * Generalizes the manual optimistic-update pattern already proven in
 * NotificationContext.tsx (markAsRead/markAsUnread/deleteNotification):
 * apply the change to the query cache immediately, roll back on failure,
 * then reconcile with the server. Unlike that context's component-local
 * `localItems` mirror, this operates directly on the tRPC query cache so
 * every consumer of that query sees the optimistic value right away.
 *
 * Usage:
 *   const utils = trpc.useContext();
 *   const toggleSaveMutation = trpc.notices.toggleSave.useMutation();
 *   const toggleSave = useOptimisticMutation({
 *     mutate: (vars: { noticeId: number }) => toggleSaveMutation.mutateAsync(vars),
 *     query: {
 *       getData: () => utils.notices.listNotices.getData({ category: "all" }),
 *       setData: (updater) => utils.notices.listNotices.setData({ category: "all" }, updater),
 *       invalidate: () => utils.notices.listNotices.invalidate(),
 *     },
 *     applyOptimisticUpdate: (previous, vars) =>
 *       previous?.map((n) => (n.id === vars.noticeId ? { ...n, isSaved: !n.isSaved } : n)) ?? previous!,
 *     errorMessage: "Could not update this notice. Please try again.",
 *   });
 *   // later: await toggleSave({ noticeId });
 */
export function useOptimisticMutation<TVariables, TData>({
  mutate,
  query,
  applyOptimisticUpdate,
  errorMessage,
}: UseOptimisticMutationOptions<TVariables, TData>) {
  return useCallback(
    async (variables: TVariables) => {
      await query.cancel?.();
      const previous = query.getData();
      query.setData((current) => applyOptimisticUpdate(current ?? previous, variables));

      try {
        await mutate(variables);
      } catch (error) {
        query.setData(() => previous as TData);
        const message =
          typeof errorMessage === "function"
            ? errorMessage(error)
            : errorMessage ?? (error as Error)?.message ?? "Something went wrong. Please try again.";
        toast.error(message);
        throw error;
      } finally {
        await query.invalidate();
      }
    },
    [mutate, query, applyOptimisticUpdate, errorMessage]
  );
}
