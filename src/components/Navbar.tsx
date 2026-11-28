import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

export function Navbar() {
  const { route, navigate, user, compareIds } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: {
    label: string;
    active: boolean;
    onClick: () => void;
  }[] = [
    {
      label: 'Home',
      active: route.name === 'home',
      onClick: () => {
        navigate({ name: 'home' });
        setMobileOpen(false);
      },
    },
    {
      label: 'Explore PGs',
      active: route.name === 'explore' || route.name === 'property',
      onClick: () => {
        navigate({ name: 'explore' });
        setMobileOpen(false);
      },
    },
    {
      label: 'Match Engine',
      active: route.name === 'match',
      onClick: () => {
        navigate({ name: 'match' });
        setMobileOpen(false);
      },
    },
    {
      label:
        compareIds.length > 0 ? `Compare (${compareIds.length})` : 'Compare',
      active: route.name === 'compare',
      onClick: () => {
        navigate({ name: 'compare' });
        setMobileOpen(false);
      },
    },
    {
      label: 'How It Works',
      active: route.name === 'how-it-works',
      onClick: () => {
        navigate({ name: 'how-it-works' });
        setMobileOpen(false);
      },
    },
    {
      label: 'About',
      active: route.name === 'about',
      onClick: () => {
        navigate({ name: 'about' });
        setMobileOpen(false);
      },
    },
  ];

  const handlePrimaryAction = () => {
    setMobileOpen(false);
    if (user) {
      navigate({ name: 'dashboard', tab: user.role });
    } else {
      navigate({ name: 'auth', mode: 'login' });
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#12070c]/90 backdrop-blur-md border-b border-slate-200/90">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => navigate({ name: 'home' })}
          className="font-display text-2xl font-semibold tracking-[-0.025em] text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-400"
        >
          RentDirect
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-5 xl:gap-7"
        >
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-200 cursor-pointer ${
                item.active
                  ? 'text-teal-800 border-teal-400'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary action + mobile toggle */}
        <div className="flex items-center gap-3 shrink-0">
          {!user && (
            <button
              type="button"
              onClick={() =>
                navigate({
                  name: 'auth',
                  mode: 'register',
                  defaultRole: 'owner',
                })
              }
              className="hidden sm:inline-flex items-center px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              List Your Property
            </button>
          )}
          <button
            type="button"
            onClick={handlePrimaryAction}
            className="hidden sm:inline-flex items-center px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-600 rounded-xl transition-colors duration-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? `Dashboard (${user.role})` : 'Login / Sign Up'}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-[#180b10] px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                item.active
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              navigate({ name: 'calculator' });
              setMobileOpen(false);
            }}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cost Calculator
          </button>
          <button
            type="button"
            onClick={() => {
              navigate({ name: 'move-in' });
              setMobileOpen(false);
            }}
            className="block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Move-In Documentation
          </button>
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {!user && (
              <button
                type="button"
                onClick={() => {
                  navigate({
                    name: 'auth',
                    mode: 'register',
                    defaultRole: 'owner',
                  });
                  setMobileOpen(false);
                }}
                className="w-full py-2.5 px-4 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                List Your Property
              </button>
            )}
            <button
              type="button"
              onClick={handlePrimaryAction}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-teal-700 rounded-lg"
            >
              {user ? `Open ${user.role} Dashboard` : 'Login / Sign Up'}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
