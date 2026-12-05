import { useQuery } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';
import { getAdminOrders } from '../services/adminOrders';

export function useNewOrderCount() {
  const authFetch = useAuthFetch();

  const query = useQuery({
    queryKey: ['admin', 'orders', 'new'],
    queryFn: () => getAdminOrders(authFetch, 'new'),
    refetchInterval: 60_000, // check again every minute
  });

  return query.data?.length; // undefined while loading
}