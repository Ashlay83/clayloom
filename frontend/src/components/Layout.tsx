import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function Layout() {
  const { count } = useCart();
  const { pathname } = useLocation();
  const isHome = pathname === '/';
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const showHeroLogo = isHome && !scrolled;

  return (
    <>
      <div className="announcement-bar" aria-label="Store announcement">
        <div className="announcement-track">
          <span>Custom orders open — handmade crochet , keychains &amp; hampers made to order</span>
          <span aria-hidden="true">•</span>
          <span>Custom orders open — handmade crochet , keychains &amp; hampers made to order</span>
          <span aria-hidden="true">•</span>
          <span>Custom orders open — handmade crochet , keychains &amp; hampers made to order</span>
        </div>
      </div>

      <header className={`site-header ${showHeroLogo ? 'is-expanded' : 'is-compact'}`}>
        <div className="header-top">
          <nav className="nav-pills nav-left" aria-label="Primary">
            <NavLink to="/" end>
              Shop
            </NavLink>
            <NavLink to="/custom-order">Custom order</NavLink>
          </nav>

          <Link to="/" className="brand-mini" aria-label="Clayloom home">
            <img src="/logo.svg" alt="clayloom" />
          </Link>

          <nav className="nav-pills nav-right" aria-label="Order">
            <NavLink to="/track">Track</NavLink>
            <NavLink to="/cart">Cart ({count})</NavLink>
          </nav>
        </div>

        {isHome && (
          <div className="brand-hero">
            <Link to="/" aria-label="Clayloom home">
              <img src="/logo.svg" alt="clayloom" />
            </Link>
          </div>
        )}
      </header>

      <main className="site-main">
        <Outlet />
      </main>
    </>
  );
}