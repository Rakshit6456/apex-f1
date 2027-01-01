import { useCallback, useEffect, useState } from 'react';

// Runs a loader on mount, and again with force = true when the user pulls to refresh.
// The loader must be a stable function: declared outside the component, or wrapped in
// useCallback. When it changes, such as for another season, the result starts empty.
export function useLoader<T>(loader: (force?: boolean) => Promise<T>) {
  const [loaded, setLoaded] = useState<{ loader: typeof loader; value: T } | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let active = true;
    loader().then(value => {
      if (active) setLoaded({ loader, value });
    });
    return () => {
      active = false;
    };
  }, [loader]);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const value = await loader(true);
      // Ignore the answer if something else was chosen while it was loading.
      setLoaded(current => (current && current.loader !== loader ? current : { loader, value }));
    } finally {
      setRefreshing(false);
    }
  }, [loader]);

  return { result: loaded?.loader === loader ? loaded.value : null, refreshing, refresh };
}
