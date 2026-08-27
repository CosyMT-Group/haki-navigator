import { trpc } from "@/lib/trpc";
import { COOKIE_NAME, UNAUTHED_ERR_MSG } from '@shared/const';
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { httpBatchLink, TRPCClientError } from "@trpc/client";
import { createRoot } from "react-dom/client";
import superjson from "superjson";
import App from "./App";
import { getLoginUrl } from "./const";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failureCount, error) => {
        if (error instanceof Error && (error.message.includes("Rate") || error.message.includes("429"))) {
          return false;
        }
        return failureCount < 1;
      },
      refetchOnWindowFocus: false,
      staleTime: 10000,
    },
  },
});

const redirectToLoginIfUnauthorized = (error: unknown) => {
  if (!(error instanceof TRPCClientError)) return;
  if (typeof window === "undefined") return;

  const isUnauthorized = error.message === UNAUTHED_ERR_MSG;

  if (!isUnauthorized) return;

  window.location.href = getLoginUrl();
};

queryClient.getQueryCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.query.state.error;
    redirectToLoginIfUnauthorized(error);
    if (error instanceof Error && (
      error.message.includes("Failed to fetch") ||
      error.message.includes("NetworkError") ||
      error.message.includes("Rate") ||
      error.message.includes("429")
    )) {
      console.warn("[API Query Transient Notice]", error.message);
    } else {
      console.error("[API Query Error]", error);
    }
  }
});

queryClient.getMutationCache().subscribe(event => {
  if (event.type === "updated" && event.action.type === "error") {
    const error = event.mutation.state.error;
    redirectToLoginIfUnauthorized(error);
    if (error instanceof Error && (
      error.message.includes("Failed to fetch") ||
      error.message.includes("NetworkError") ||
      error.message.includes("Rate") ||
      error.message.includes("429")
    )) {
      console.warn("[API Mutation Transient Notice]", error.message);
    } else {
      console.error("[API Mutation Error]", error);
    }
  }
});

const trpcClient = trpc.createClient({
  links: [
    httpBatchLink({
      url: "/api/trpc",
      transformer: superjson,
      headers() {
        // Preview auto-login fallback: when the browser blocks iframe cookies
        // (Safari ITP / private browsing / WebView), the runtime mirrors the
        // session into sessionStorage so we can forward it as a Bearer token.
        // The regular OAuth cookie flow keeps working and takes priority server-side.
        try {
          const raw = sessionStorage.getItem("manus-cookie");
          if (raw) {
            const prefix = `${COOKIE_NAME}=`;
            const pair = raw.split(";").find(s => s.trim().startsWith(prefix));
            const token = pair?.trim().slice(prefix.length);
            if (token) {
              return { Authorization: `Bearer ${token}` };
            }
          }
        } catch {
          // sessionStorage unavailable
        }
        return {};
      },
      async fetch(input, init) {
        const res = await globalThis.fetch(input, {
          ...(init ?? {}),
          credentials: "include",
        });

        const contentType = res.headers.get("content-type");
        const isJson = contentType && contentType.includes("application/json");

        if (res.ok && isJson) {
          return res;
        }

        if (isJson) {
          // A non-2xx response can still be a well-formed tRPC error (e.g.
          // UNAUTHORIZED from a procedure) -- those already carry the real
          // message inside `error.json.message` and the tRPC client parses
          // them natively. Only fall through to the synthesized fallback
          // below when the body does NOT look like a genuine tRPC response
          // (a proxy/CDN error page, an infra-level 429, etc.) -- otherwise
          // the real per-error message would get overwritten by this whole
          // raw body being stuffed into a single flattened "message" field.
          try {
            const parsed = JSON.parse(await res.clone().text());
            const items = Array.isArray(parsed) ? parsed : [parsed];
            const looksLikeTRPCResponse = items.length > 0 && items.every(
              item => item && typeof item === "object" && ("error" in item || "result" in item)
            );
            if (looksLikeTRPCResponse) {
              return res;
            }
          } catch {
            // not valid JSON despite the content-type header -- fall through
          }
        }

        {
          const rawText = (await res.clone().text()).trim();
          const cleanMsg = res.status === 429
            ? "Rate limit exceeded. Please wait a moment."
            : rawText.startsWith("<")
              ? "Server returned non-JSON HTML response. Please try again."
              : rawText || res.statusText || "Server error";

          const urlStr = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
          const isBatch = urlStr.includes(",");
          const pathSegments = urlStr.split("?")[0].split("/").pop()?.split(",") || [];

          // The tRPC client's transformer (superjson) runs on every response's
          // `error` field, including these synthesized ones. superjson.deserialize()
          // expects a `{ json, meta }` envelope -- a plain object silently
          // deserializes to `undefined`, which fails tRPC's internal shape check
          // and throws "Unable to transform response from server" instead of
          // surfacing the real message. Serialize with superjson so the shape
          // matches what a genuine tRPC error response would send.
          const errorShape = superjson.serialize({
            message: cleanMsg,
            code: -32000,
            data: { httpStatus: res.status }
          });

          if (isBatch && pathSegments.length > 1) {
            const batchErrResponse = pathSegments.map(() => ({
              error: errorShape
            }));
            return new Response(JSON.stringify(batchErrResponse), {
              status: 200,
              headers: { "Content-Type": "application/json" }
            });
          }

          return new Response(JSON.stringify({
            error: errorShape
          }), {
            status: res.status >= 200 && res.status < 300 ? 500 : res.status,
            headers: { "Content-Type": "application/json" }
          });
        }

        return res;
      },
    }),
  ],
});

createRoot(document.getElementById("root")!).render(
  <trpc.Provider client={trpcClient} queryClient={queryClient}>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </trpc.Provider>
);
