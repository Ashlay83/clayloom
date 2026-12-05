import {Link,NavLink,Outlet,useNavigate}from 'react-router-dom';
import {useAuth} from '../context/AuthContext';
import { useNewOrderCount } from '../hooks/useNewOrderCount';

function AdminLayout(){
    const {user,signOut}=useAuth();
    const navigate = useNavigate();

    const newCount = useNewOrderCount();

    const handleLogout =()=>{
        signOut();
        navigate('/admin/login',{replace:true});

    };

    return (
    <div className="admin">
      <header className="admin-header">
        <strong>Clayloom Admin</strong>

        <nav className="admin-nav">
          <NavLink to="/admin" end>Dashboard</NavLink>
          <NavLink to="/admin/orders">
              Orders{newCount ? <span className="count-badge">{newCount}</span> : null}
            </NavLink>
          <NavLink to="/admin/products">Products</NavLink>
        </nav>

        <div className="admin-user">
          <Link to="/">View shop</Link>
          <span>Logged in as {user?.username}</span>
          <button type="button" onClick={handleLogout}>Log out</button>
        </div>
      </header>

      <main className="admin-main">
        <Outlet />
      </main>
    </div>
  );
}

export default AdminLayout;
