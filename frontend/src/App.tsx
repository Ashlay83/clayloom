import { Link, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Catalog from './pages/Catalog.tsx';
import ProductDetail from './pages/ProductDetail.tsx';
import  Cart from './pages/Cart.tsx';
import Checkout from './pages/Checkout.tsx';
import OrderConfirmation from './pages/OrderConfirmation.tsx';
import TrackOrder from './pages/TrackOrder.tsx';
import AdminLogin from './pages/AdminLogin.tsx';
import ProtectedRoute from './components/ProtectedRoute.tsx';
import AdminLayout from './components/AdminLayout.tsx';
import AdminHome from './pages/AdminHome.tsx';
import AdminOrders from './pages/AdminOrders.tsx';
import AdminProducts from './pages/AdminProducts.tsx';
import AdminProductNew from './pages/AdminProductNew.tsx';
import AdminProductEdit from './pages/AdminProductEdit.tsx';
import CustomOrder from './pages/CustomOrder.tsx';


function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Catalog />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Checkout/>}/>
        <Route path="/order-confirmation" element={<OrderConfirmation/>} />
        <Route path='/track' element={<TrackOrder/>}/>
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/custom-order" element={<CustomOrder />} />
        
        
        <Route
          path="*"
          element={
            <p>
              Page not found. <Link to="/">Back to the shop</Link>
            </p>
          }
        />
      </Route>
      <Route element={<ProtectedRoute />}>
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminHome />} />
          <Route path="/admin/orders" element={<AdminOrders />} />
          <Route path="/admin/products" element={<AdminProducts />} />
          <Route path="/admin/products/new" element={<AdminProductNew />} />
          <Route path="/admin/products/:id/edit" element={<AdminProductEdit />} />
        </Route>
      </Route>

    </Routes>
  );
}

export default App;