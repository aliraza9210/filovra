import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Menu, X, Image, FileText, Sparkles,
  Tag, User, LogOut, Settings, LayoutDashboard, ChevronDown,
} from 'lucide-react';
import useAuthStore from '../store/authStore';
import toast from 'react-hot-toast';
import ThemeToggle from './ThemeToggle';
import BrandLogo from './BrandLogo';

const NAV_LINKS = [
  { label: 'Image Tools', to: '/image-tools', icon: Image },
  { label: 'PDF Tools', to: '/pdf-tools', icon: FileText },
  { label: 'AI Tools', to: '/ai-tools', icon: Sparkles },
  { label: 'Pricing', to: '/pricing', icon: Tag },
];

function NavItem({ link }) {
  return (
    <NavLink
      to={link.to}
      className={({ isActive }) =>
        `px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition-all duration-200 ${
          isActive
            ? 'text-[var(--accent-gold)] bg-[var(--bg-elevated)] shadow-sm'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]'
        }`
      }
    >
      {link.label}
    </NavLink>
  );
}

function UserMenu({ user, onLogout }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        id="user-menu-btn"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium transition-all"
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-medium)',
          color: 'var(--text-primary)',
        }}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-sm"
          style={{ background: 'var(--btn-primary-bg)', color: 'var(--btn-primary-text)' }}
        >
          {user.name[0].toUpperCase()}
        </div>
        <span className="max-w-[100px] truncate hidden sm:block">{user.name}</span>
        <ChevronDown className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
      </button>

      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 top-full mt-2 w-52 z-50 rounded-xl overflow-hidden"
              style={{
                background: 'var(--bg-elevated)',
                border: '1px solid var(--border-medium)',
                boxShadow: 'var(--shadow-lg)',
              }}
              role="menu"
            >
              <div className="px-4 py-3" style={{ borderBottom: '1px solid var(--border-subtle)' }}>
                <p className="text-sm font-medium" style={{ color: 'var(--text-primary)' }}>{user.name}</p>
                <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{user.email}</p>
              </div>
              {[
                { icon: LayoutDashboard, label: 'Dashboard', to: '/dashboard' },
                { icon: Settings, label: 'Settings', to: '/settings' },
              ].map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm transition-colors"
                  style={{ color: 'var(--text-secondary)' }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'var(--bg-card-hover)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                  role="menuitem"
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              ))}
              <div style={{ borderTop: '1px solid var(--border-subtle)' }}>
                <button
                  onClick={() => { setOpen(false); onLogout(); }}
                  className="flex items-center gap-3 px-4 py-2.5 text-sm w-full text-left transition-colors"
                  style={{ color: '#ef4444' }}
                  onMouseOver={(e) => { e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
                  onMouseOut={(e) => { e.currentTarget.style.background = 'transparent'; }}
                  role="menuitem"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handler, { passive: true });
    return () => window.removeEventListener('scroll', handler);
  }, []);

  async function handleLogout() {
    try {
      await logout();
      toast.success('Signed out successfully');
      navigate('/');
    } catch {
      toast.error('Sign out failed');
    }
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none transition-all duration-300 pt-3 px-3 sm:px-6">
      <nav
        className="pointer-events-auto max-w-5xl mx-auto h-14 sm:h-16 px-4 sm:px-6 rounded-full flex items-center justify-between transition-all duration-300"
        style={{
          background: scrolled ? 'var(--nav-bg)' : 'var(--card-glass)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--border-medium)',
          boxShadow: scrolled
            ? 'var(--shadow-md), 0 0 24px rgba(212, 175, 55, 0.08)'
            : 'var(--shadow-sm)',
        }}
      >
        {/* Logo */}
        <BrandLogo size="md" />

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1.5">
          {NAV_LINKS.map((link) => (
            <NavItem key={link.to} link={link} />
          ))}
        </div>

        {/* Desktop auth & Theme Toggle */}
        <div className="hidden md:flex items-center gap-2.5">
          <ThemeToggle />
          {isAuthenticated && user ? (
            <UserMenu user={user} onLogout={handleLogout} />
          ) : (
            <>
              <Link to="/signin" className="btn-ghost text-xs sm:text-sm px-3 py-1.5">Sign In</Link>
              <Link to="/signup" className="btn-primary text-xs sm:text-sm px-4 py-1.5 rounded-full">Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle />
          <button
            id="mobile-menu-btn"
            className="p-2 rounded-full transition-colors"
            style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-primary)' }}
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto max-w-5xl mx-auto mt-2 rounded-2xl p-4 shadow-xl"
            style={{
              background: 'var(--bg-card)',
              border: '1px solid var(--border-medium)',
              backdropFilter: 'blur(20px)',
            }}
          >
            <div className="flex flex-col gap-1 mb-3">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'text-[var(--accent-gold)] bg-[var(--bg-elevated)]'
                        : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-secondary)]'
                    }`
                  }
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </NavLink>
              ))}
            </div>
            <div className="pt-3 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2">
              {isAuthenticated && user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary justify-center text-sm"
                  >
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </Link>
                  <button
                    onClick={() => { setMobileOpen(false); handleLogout(); }}
                    className="btn-ghost justify-center text-sm border border-[var(--border-subtle)] rounded-lg"
                  >
                    <LogOut className="w-4 h-4" /> Sign Out
                  </button>
                </>
              ) : (
                <>
                  <Link to="/signin" onClick={() => setMobileOpen(false)} className="btn-secondary justify-center text-sm">Sign In</Link>
                  <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn-primary justify-center text-sm">Get Started</Link>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
