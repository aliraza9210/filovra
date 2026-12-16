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
import useThemeStore from '../store/themeStore';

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
        `relative px-3.5 py-2 rounded-full text-sm font-medium transition-all duration-200 ${
          isActive
            ? 'text-[var(--text-primary)] bg-[var(--accent-soft)]'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
        }`
      }
    >
      {({ isActive }) => (
        <>
          {link.label}
          {isActive && (
            <span
              className="absolute left-1/2 -translate-x-1/2 -bottom-[3px] w-4 h-[2px] rounded-full"
              style={{ background: 'var(--accent-electric)' }}
            />
          )}
        </>
      )}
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
        className="flex items-center gap-2 px-3 py-2 rounded-full text-sm font-medium transition-all"
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <div
          className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm"
          style={{ background: 'var(--btn-primary-bg)' }}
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
              className="glass-strong absolute right-0 top-full mt-2 w-52 z-50 rounded-2xl overflow-hidden"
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
    <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <motion.nav
        initial={{ opacity: 0, y: -16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className={`nav-pill pointer-events-auto max-w-6xl mx-auto h-14 flex items-center justify-between pl-4 pr-2.5 sm:pl-5 sm:pr-3 ${
          scrolled ? 'nav-pill-scrolled' : 'nav-pill-top'
        }`}
        style={
          scrolled
            ? undefined
            : {
                background: 'var(--glass-bg)',
                backdropFilter: 'blur(14px) saturate(1.3)',
                WebkitBackdropFilter: 'blur(14px) saturate(1.3)',
                border: '1px solid var(--glass-border)',
              }
        }
      >
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center gap-2.5 shrink-0 group"
          aria-label="Filovra home"
        >
          <span
            className="flex items-center justify-center w-9 h-9 rounded-[10px] transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3"
            style={{
              background: 'var(--btn-primary-bg)',
              boxShadow: '0 4px 14px rgba(166, 124, 0, 0.35), inset 0 1px 0 rgba(255,255,255,0.25)',
            }}
          >
            <img src="/logo.svg" alt="" className="w-6 h-6" />
          </span>
          <span
            className="text-lg font-bold tracking-tight"
            style={{ fontFamily: 'Space Grotesk, sans-serif', color: 'var(--text-primary)' }}
          >
            Filovra
          </span>
        </Link>

        {/* Desktop nav */}
        <div className="hidden md:flex items-center gap-1">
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
              <Link to="/signin" className="btn-ghost text-sm rounded-full">Sign In</Link>
              <Link to="/signup" className="btn-primary text-sm rounded-full">Get Started</Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-1.5">
          <ThemeToggle />
          <button
            id="mobile-menu-btn"
            className="btn-ghost p-2 rounded-full"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </motion.nav>

      {/* Mobile drawer — floating glass panel */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="glass-strong md:hidden pointer-events-auto max-w-6xl mx-auto mt-2 rounded-3xl px-3 py-3"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  <link.icon className="w-4 h-4" />
                  {link.label}
                </NavLink>
              ))}
              <div className="pt-3 flex flex-col gap-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                {isAuthenticated && user ? (
                  <>
                    <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="btn-secondary text-sm justify-center">
                      <LayoutDashboard className="w-4 h-4" /> Dashboard
                    </Link>
                    <button onClick={() => { setMobileOpen(false); handleLogout(); }} className="btn-ghost text-sm justify-center">
                      <LogOut className="w-4 h-4" /> Sign Out
                    </button>
                  </>
                ) : (
                  <>
                    <Link to="/signin" onClick={() => setMobileOpen(false)} className="btn-secondary text-sm justify-center">Sign In</Link>
                    <Link to="/signup" onClick={() => setMobileOpen(false)} className="btn-primary text-sm justify-center">Get Started</Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
