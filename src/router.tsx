import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

let queryClient: QueryClient | undefined;

function getQueryClient() {
  if (!queryClient) {
    queryClient = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          refetchOnMount: false,
          retry: false,
        },
      },
    });
  }
  return queryClient;
}

export const getRouter = () => {
  const router = createRouter({
    routeTree,
    context: { queryClient: getQueryClient() },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
  });

  return router;
};
