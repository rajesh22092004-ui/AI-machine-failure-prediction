import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Menu } from 'lucide-react';

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex h-screen bg-slate-950 overflow-hidden font-sans">
      <Sidebar isOpen={sidebarOpen} closeSidebar={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Mobile menu trigger */}
        <button
          onClick={() => setSidebarOpen(true)}
          className="lg:hidden absolute top-4 left-4 z-30 p-2 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white backdrop-blur-md shadow-lg cursor-pointer"
          aria-label="Open Sidebar"
        >
          <Menu className="w-5 h-5 text-indigo-400" />
        </button>

        <main className="flex-1 overflow-y-auto px-4 py-8 pt-20 sm:px-8 sm:py-10 sm:pt-12 lg:px-12 lg:py-12 lg:pt-14">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
