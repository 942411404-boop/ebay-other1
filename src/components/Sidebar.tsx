import React from 'react';
import { BarChart2, Search, History, Settings } from 'lucide-react';
import { clsx } from 'clsx';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export function Sidebar({ activeTab, setActiveTab }: SidebarProps) {
  const navItems = [
    { id: 'dashboard', label: '仪表盘', icon: BarChart2 },
    { id: 'search', label: '搜索', icon: Search },
    { id: 'history', label: '历史记录', icon: History },
    { id: 'settings', label: '设置', icon: Settings },
  ];

  return (
    <aside className="w-64 bg-[#1e1e2d] border-r border-white/5 flex flex-col">
      <div className="h-16 flex items-center px-6 border-b border-white/5">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#6366f1] flex items-center justify-center text-white font-bold text-lg">
            e
          </div>
          <div>
            <h1 className="font-semibold text-sm">eBay</h1>
            <p className="text-xs text-gray-400">竞品分析</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 py-6 px-4 space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={clsx(
                'w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-[#6366f1] text-white shadow-lg shadow-indigo-500/20'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              )}
            >
              <Icon size={18} />
              {item.label}
            </button>
          );
        })}
      </nav>
    </aside>
  );
}
