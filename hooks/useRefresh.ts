import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';

/** Pull-to-refresh helper: refetches every active query. */
export function useRefresh() {
    const queryClient = useQueryClient();
    const [refreshing, setRefreshing] = useState(false);

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await queryClient.invalidateQueries();
        } finally {
            setRefreshing(false);
        }
    }, [queryClient]);

    return { refreshing, onRefresh };
}
