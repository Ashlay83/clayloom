import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useNewOrderCount } from '../hooks/useNewOrderCount';


function AdminHome() {
  const { user } = useAuth();
  const newCount = useNewOrderCount();

  return (
    <section>
      <h1>Welcome, {user?.username}</h1>
      <p>What would you like to do?</p>
      <ul>
        <li><Link to="/admin/orders">Manage orders</Link></li>
        <li><Link to="/admin/products">Manage products</Link></li>
        <p>
          {newCount === undefined
            ? 'Checking for new orders…'
            : newCount === 0
              ? 'No new orders right now.'
              : <Link to="/admin/orders?status=new">{newCount} new {newCount === 1 ? 'order' : 'orders'} waiting</Link>}
        </p>
      </ul>
    </section>
  );
}



export default AdminHome;