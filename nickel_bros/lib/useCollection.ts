"use client";

import { useCallback, useEffect, useState } from "react";
import { api, ApiError, ListMeta, Query } from "@/lib/api";

interface CollectionState<T> {
  items: T[];
  meta?: ListMeta;
  loading: boolean;
  /** Message to show in place of the table when the request failed. */
  error: string | null;
}

/**
 * List loader for the admin tables: fetches on mount and whenever the query
 * changes, cancels the in-flight request when it does, and exposes helpers
 * that keep the local list in step with a create/update/delete.
 */
export function useCollection<T extends { _id: string }>(
  path: string,
  query?: Query
) {
  const [state, setState] = useState<CollectionState<T>>({
    items: [],
    loading: true,
    error: null,
  });

  // Compare by value so a fresh object literal each render does not refetch.
  const queryKey = JSON.stringify(query ?? {});
  const [reloadToken, setReloadToken] = useState(0);

  // The key of the request whose result is currently in `state`. While it
  // trails the live key we are loading — derived, so the effect never has to
  // set state synchronously.
  const requestKey = `${path}|${queryKey}|${reloadToken}`;
  const [settledKey, setSettledKey] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    api
      .list<T>(path, JSON.parse(queryKey), controller.signal)
      .then(({ data, meta }) => {
        if (cancelled) return;
        setState({ items: data ?? [], meta, loading: false, error: null });
        setSettledKey(requestKey);
      })
      .catch((error: unknown) => {
        if (cancelled || controller.signal.aborted) return;
        setState({
          items: [],
          loading: false,
          error:
            error instanceof ApiError
              ? error.message
              : "Could not reach the server.",
        });
        setSettledKey(requestKey);
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [path, queryKey, reloadToken, requestKey]);

  const reload = useCallback(() => setReloadToken((n) => n + 1), []);

  /** Apply a local change without waiting for a refetch. */
  const setItems = useCallback((update: (items: T[]) => T[]) => {
    setState((prev) => ({ ...prev, items: update(prev.items) }));
  }, []);

  return {
    ...state,
    loading: settledKey !== requestKey,
    reload,
    setItems,
  };
}
