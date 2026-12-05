import React from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../redux/slices/authSlice';
import Logo from '../common/Logo';
import {
  LayoutDashboard,
  Globe,
  AlertTriangle,
  BrainCircuit,
  User,
  Shield,
  LogOut,
  X,
} from 'lucide-react';

const navItems = [
  { name: 'Overview', path: '/', icon: LayoutDashboard },
  { name: 'Websites', path: '/websites', icon: Globe },
  { name: 'Error Monitoring', path: '/errors', icon: AlertTriangle },
  { name: 'AI Predictions', path: '/predictions', icon: BrainCircuit },
  { name: 'Profile', path: '/profile', icon: User },
];

const Sidebar = ({ isOpen, closeSidebar }) => {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  const handleLogout = () => {
    dispatch(logout());
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-40 lg:hidden"
          onClick={closeSidebar}
        />
      )}

      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-900 border-r border-slate-800 flex flex-col justify-between transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* App Logo / Brand Header */}
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Logo size={36} className="flex-shrink-0 shadow-md shadow-indigo-600/20" />
            <div className="min-w-0">
              <h1 className="font-bold text-sm tracking-wide text-white uppercase flex items-center gap-1.5 truncate">
                PredictWeb <span className="text-[10px] bg-indigo-600 px-1.5 py-0.5 rounded font-mono font-medium text-white">AI</span>
              </h1>
              <p className="text-[11px] text-slate-400 truncate">Website Health & Sentinel</p>
            </div>
          </div>
          <button
            onClick={closeSidebar}
            className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 py-4 px-3 space-y-1 overflow-y-auto">
          <div className="px-3 pt-1 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Monitoring Suite
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={closeSidebar}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/25 font-semibold'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                  }`
                }
              >
                <Icon className="w-4 h-4 flex-shrink-0" />
                <span className="truncate">{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile Card & Logout at the bottom of the navigation */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/60 flex-shrink-0">
          <div className="flex items-center justify-between gap-2.5 p-2 rounded-xl bg-slate-900/80 border border-slate-800/80 shadow-sm">
            <Link
              to="/profile"
              onClick={closeSidebar}
              className="flex items-center gap-2.5 min-w-0 flex-1 hover:opacity-90 transition group"
              title="View & Edit Profile"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-cyan-500 flex items-center justify-center text-white font-bold text-sm shadow-md flex-shrink-0 group-hover:ring-2 group-hover:ring-indigo-500/50 transition">
                {user?.name?.charAt(0).toUpperCase() || <User className="w-4 h-4" />}
              </div>
              <div className="min-w-0 flex-1 text-left">
                <p className="text-xs font-semibold text-white truncate leading-tight group-hover:text-indigo-300 transition">
                  {user?.name || 'Monitoring User'}
                </p>
                <p className="text-[11px] text-slate-400 truncate leading-tight mt-0.5" title={user?.email}>
                  {user?.email || 'user@gmail.com'}
                </p>
              </div>
            </Link>

            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition border border-transparent hover:border-rose-500/20 cursor-pointer flex-shrink-0"
              title="Log out"
              aria-label="Log out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
