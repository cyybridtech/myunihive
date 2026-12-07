import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, Bell, User, LogOut, Shield, Home, Search, MessageSquare, Heart, CheckCircle, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  // ✅ FIX: auth from AuthContext only
  const { user, isAuthenticated, isAdmin, logout } = useAuth();

  // ✅ keep notifications from AppContext
  const { notifications } = useApp();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname.startsWith(path);

  const navLinkClass = (path: string) =>
    `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
      isActive(path)
        ? 'bg-amber-50 text-amber-700 font-semibold shadow-xs border border-amber-200/70'
        : 'text-gray-600 hover:text-amber-600 hover:bg-gray-50'
    }`;

  const unreadCount = notifications.filter(
    n => !n.read && String(n.userId) === String(user?.id)
  ).length;

  return (
    <nav className="bg-white/95 backdrop-blur-md border-b border-gray-200/80 sticky top-0 z-50 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center gap-4">

          {/* LOGO */}
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/unihive-logo.jpg"
              alt="UniHive Logo"
              className="w-9 h-9 sm:w-10 sm:h-10 object-contain rounded-xl shadow-sm group-hover:scale-105 transition-transform"
            />
            <div className="flex flex-col">
              <span className="text-lg sm:text-xl font-black tracking-tight text-[#0F243E] leading-none">
                Uni<span className="text-[#FF6B00]">Hive</span>
              </span>
              <span className="text-[8px] sm:text-[9px] tracking-wider uppercase text-slate-500 font-semibold mt-0.5">
                FIND YOUR PERFECT HOSTEL
              </span>
            </div>
          </Link>

          {/* DESKTOP NAV */}
          <div className="hidden md:flex items-center gap-1 lg:gap-1.5">
            <Link to="/" className={navLinkClass('/')}>
              <Home className="w-4 h-4" /> Home
            </Link>

            <Link to="/hostels?university=all" className={navLinkClass('/hostels')}>
              <Search className="w-4 h-4" /> Hostels
            </Link>

            {isAuthenticated && (
              <>
                <Link to="/roommate-finder" className={navLinkClass('/roommate-finder')}>
                  <Users className="w-4 h-4" /> Roommates
                </Link>

                <Link to="/messages" className={navLinkClass('/messages')}>
                  <MessageSquare className="w-4 h-4" /> Messages
                </Link>

                <Link to="/dashboard" className={navLinkClass('/dashboard')}>
                  <Heart className="w-4 h-4" /> Dashboard
                </Link>
              </>
            )}

            {isAdmin && (
              <Link to="/admin" className={navLinkClass('/admin')}>
                <Shield className="w-4 h-4" /> Admin
              </Link>
            )}
          </div>

          {/* RIGHT SIDE */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link to="/dashboard" className="relative p-2 text-gray-500 hover:text-amber-600 transition-colors">
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-red-500 text-white text-xs rounded-full w-4.5 h-4.5 flex items-center justify-center text-[10px] font-bold min-w-[18px] min-h-[18px]">
                      {unreadCount}
                    </span>
                  )}
                </Link>

                {/* PROFILE */}
                <div className="relative">
                  <button
                    onClick={() => setProfileOpen(!profileOpen)}
                    className="flex items-center gap-2 bg-amber-50 hover:bg-amber-100 rounded-full pl-1.5 pr-3 py-1 transition-colors border border-amber-200/60"
                  >
                    <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold overflow-hidden shrink-0 shadow-sm">
                      {user?.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:') || user.avatar.includes('/')) ? (
                        <img src={user.avatar} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
                      ) : (
                        <span>{user?.avatar && user.avatar.length <= 4 ? user.avatar : (user?.full_name?.charAt(0) || 'U')}</span>
                      )}
                    </div>

                    <span className="text-sm font-semibold text-gray-800 max-w-[100px] truncate">
                      {user?.full_name?.split(' ')[0] || 'Account'}
                    </span>
                  </button>

                  {profileOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-xl border border-gray-100 py-2 z-50">
                      <div className="px-4 py-2.5 border-b border-gray-100 flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold overflow-hidden shrink-0 shadow-sm">
                          {user?.avatar && (user.avatar.startsWith('http') || user.avatar.startsWith('data:') || user.avatar.includes('/')) ? (
                            <img src={user.avatar} alt={user.full_name || 'User'} className="w-full h-full object-cover" />
                          ) : (
                            <span>{user?.avatar && user.avatar.length <= 4 ? user.avatar : (user?.full_name?.charAt(0) || 'U')}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-gray-900 truncate">
                            {user?.full_name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {user?.email}
                          </p>
                        </div>
                      </div>

                      <Link
                        to="/profile"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                      >
                        <User className="w-4 h-4" /> My Profile
                      </Link>

                      <Link
                        to="/dashboard"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                      >
                        <Heart className="w-4 h-4" /> My Dashboard
                      </Link>

                      <Link
                        to="/roommate-finder"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                      >
                        <Users className="w-4 h-4" /> Roommate Finder
                      </Link>

                      {isAdmin && (
                        <>
                          <Link
                            to="/admin"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                          >
                            <Shield className="w-4 h-4" /> Admin Panel
                          </Link>
                          <Link
                            to="/debug"
                            onClick={() => setProfileOpen(false)}
                            className="flex items-center gap-2 px-4 py-2.5 text-sm text-gray-700 hover:bg-amber-50 transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" /> Debug Page
                          </Link>
                        </>
                      )}

                      <button
                        onClick={() => {
                          logout();
                          setProfileOpen(false);
                          navigate('/');
                        }}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 w-full transition-colors"
                      >
                        <LogOut className="w-4 h-4" /> Sign Out
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-amber-600 px-4 py-2 transition-colors">
                  Sign In
                </Link>
                <Link to="/register" className="text-sm font-medium text-white bg-amber-500 hover:bg-amber-600 px-5 py-2 rounded-lg transition-colors shadow-sm">
                  Sign Up
                </Link>
              </>
            )}
          </div>

          {/* MOBILE ACTIONS */}
          <div className="md:hidden flex items-center gap-1.5">
            {isAuthenticated && (
              <Link to="/dashboard" className="relative p-2 text-gray-600 hover:text-amber-600 rounded-xl hover:bg-gray-50 transition-colors" aria-label="Notifications">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute top-0.5 right-0.5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold min-w-[16px] h-4 px-1">
                    {unreadCount}
                  </span>
                )}
              </Link>
            )}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              className="p-2 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE MENU - Compact 2-Column Static Grid */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white/98 backdrop-blur-md pb-4 shadow-lg">
          <div className="px-4 pt-3 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <Link to="/" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                <Home className="w-4 h-4 shrink-0" /> Home
              </Link>

              <Link to="/hostels?university=all" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/hostels') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                <Search className="w-4 h-4 shrink-0" /> Hostels
              </Link>

              {isAuthenticated && (
                <>
                  <Link to="/dashboard" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/dashboard') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                    <Heart className="w-4 h-4 shrink-0" /> Dashboard
                  </Link>

                  <Link to="/messages" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/messages') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                    <MessageSquare className="w-4 h-4 shrink-0" /> Messages
                  </Link>

                  <Link to="/roommate-finder" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/roommate-finder') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                    <Users className="w-4 h-4 shrink-0" /> Roommates
                  </Link>

                  <Link to="/profile" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/profile') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                    <User className="w-4 h-4 shrink-0" /> Profile
                  </Link>

                  {isAdmin && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border ${isActive('/admin') ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-gray-50/70 text-gray-700 border-gray-100 hover:bg-amber-50'}`}>
                      <Shield className="w-4 h-4 shrink-0" /> Admin Panel
                    </Link>
                  )}

                  <button
                    onClick={() => {
                      logout();
                      setMobileOpen(false);
                      navigate('/');
                    }}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold border border-red-100 bg-red-50/70 text-red-600 hover:bg-red-100"
                  >
                    <LogOut className="w-4 h-4 shrink-0" /> Sign Out
                  </button>
                </>
              )}
            </div>

            {!isAuthenticated && (
              <div className="flex gap-2 pt-1">
                <Link to="/login" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2.5 text-xs font-semibold text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-50">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2.5 text-xs font-semibold text-white bg-amber-500 rounded-xl hover:bg-amber-600">
                  Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}