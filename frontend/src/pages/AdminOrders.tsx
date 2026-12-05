import {useQuery,keepPreviousData} from '@tanstack/react-query'
import { useSearchParams } from 'react-router-dom'
import { useAuthFetch } from '../context/AuthContext'
import { getAdminOrders } from '../services/adminOrders'
import { ALL_STATUSES,STATUS_INFO,isOrderStatus } from '../utils/orderStatus'
import AdminOrderCard from '../components/AdminOrderCard'
import type { OrderStatus } from '../services/orders'


function AdminOrder(){
    const authFetch = useAuthFetch();

    

    const [searchParams,setSearchParams]=useSearchParams();
    const statusParam= searchParams.get('status');
    const status = isOrderStatus(statusParam)? statusParam:undefined;

    const setStatus = (next:OrderStatus|undefined)=>{
        setSearchParams(next?{status:next}:{});
    };

    const ordersQuery = useQuery({
        queryKey:['admin','orders',status ??'all'],
        queryFn:()=>getAdminOrders(authFetch,status),
        placeholderData:keepPreviousData,
    });
   

    return(
        <section>
      <h1>Orders</h1>
            <div className="filter-bar" role="group" aria-label="Filter by status">
                <button type="button" aria-pressed={!status} onClick={() => setStatus(undefined)}>
                    All
                </button>
                {ALL_STATUSES.map((s) => (
                    <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}>
                        {STATUS_INFO[s].label}
                    </button>
                ))}
                <button
                    type="button"
                    onClick={() => ordersQuery.refetch()}
                    disabled={ordersQuery.isFetching}
                >
                    {ordersQuery.isFetching ? 'Refreshing…' : 'Refresh'}
                </button>
            </div>

      {ordersQuery.isLoading && <p>Loading orders…</p>}

            {ordersQuery.isError && (
                <p role="alert">
                    Couldn't load orders.{' '}
                    <button type="button" onClick={() => ordersQuery.refetch()}>Try again</button>
                </p>
            )}

            {ordersQuery.data && ordersQuery.data.length === 0 && (
                <p>{status ? `No "${STATUS_INFO[status].label}" orders.` : 'No orders yet.'}</p>
            )}

      <div className="admin-orders">
        {ordersQuery.data?.map((order) => (
          <AdminOrderCard key={order.id} order={order} />
        ))}
      </div>
    </section>
    );
}
export default AdminOrder;