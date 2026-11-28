import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { useAuthFetch } from '../context/AuthContext';

function AdminHome() {
  const { user } = useAuth();

  return (
    <section>
      <h1>Welcome, {user?.username}</h1>
      <p>What would you like to do?</p>
      <ul>
        <li><Link to="/admin/orders">Manage orders</Link></li>
        <li><Link to="/admin/products">Manage products</Link></li>
      </ul>
    </section>
  );
}



export default AdminHome;