import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import {
  House, Cow, Calendar, FirstAid, ClipboardText, ChartBar,
  Books, Gear, SignOut, MagnifyingGlass, Bell, List, X, Users
} from '@phosphor-icons/react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const ROLE_LABELS = {
  admin: 'Администратор',
  chief_vet: 'Главный ветврач',
  vet_specialist: 'Ветспециалист',
  manager: 'Руководитель'
};

const NAV_ITEMS = [
  { to: '/', icon: House, label: 'Главная', roles: ['admin', 'chief_vet', 'manager', 'vet_specialist'] },
  { to: '/animals', icon: Cow, label: 'Животные', roles: ['admin', 'chief_vet', 'vet_specialist', 'manager'] },
  { to: '/events', icon: Calendar, label: 'Мероприятия', roles: ['admin', 'chief_vet', 'vet_specialist'] },
  { to: '/disease-cases', icon: FirstAid, label: 'Заболевания', roles: ['admin', 'chief_vet', 'manager'] },
  { to: '/reports', icon: ClipboardText, label: 'Отчёты', roles: ['admin', 'chief_vet', 'manager'] },
  { to: '/analytics', icon: ChartBar, label: 'Аналитика', roles: ['admin', 'chief_vet', 'manager'] },
  { to: '/references', icon: Books, label: 'Справочники', roles: ['admin', 'chief_vet'] },
  { to: '/users', icon: Users, label: 'Пользователи', roles: ['admin'] },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredNav = NAV_ITEMS.filter(item => item.roles.includes(user?.role));

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/animals?search=${encodeURIComponent(searchQuery.trim())}`);
      setSearchQuery('');
    }
  };

  return (
    <div className="flex h-screen overflow-hidden" data-testid="main-layout">
      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 bg-[#2D4739] text-white flex flex-col transition-transform duration-200 lg:relative lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        data-testid="sidebar"
      >
        <div className="h-16 flex items-center px-5 border-b border-white/10 shrink-0">
          <div className="w-8 h-8 bg-white/15 rounded-md flex items-center justify-center mr-3">
            <span className="font-heading font-bold text-sm">V</span>
          </div>
          <span className="font-heading font-bold text-base tracking-tight">VetControl</span>
          <button
            onClick={() => setSidebarOpen(false)}
            className="ml-auto lg:hidden text-white/60 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 py-3 px-3 space-y-0.5 overflow-y-auto">
          {filteredNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-white/15 text-white'
                    : 'text-white/70 hover:text-white hover:bg-white/8'
                }`
              }
              data-testid={`nav-${item.to.replace('/', '') || 'home'}`}
            >
              <item.icon size={20} weight="regular" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 shrink-0">
          <div className="px-3 py-2 mb-2">
            <p className="text-xs text-white/50 truncate">{user?.email}</p>
            <p className="text-xs text-white/70 font-medium mt-0.5">{ROLE_LABELS[user?.role] || user?.role}</p>
          </div>
          <button
            onClick={logout}
            className="flex items-center gap-3 w-full px-3 py-2.5 rounded-md text-sm text-white/70 hover:text-white hover:bg-white/8 transition-colors"
            data-testid="logout-btn"
          >
            <SignOut size={20} />
            Выход
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header
          className="h-16 bg-white/70 backdrop-blur-xl border-b border-border flex items-center px-4 lg:px-6 shrink-0 sticky top-0 z-20"
          data-testid="top-bar"
        >
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden mr-3 text-muted-foreground hover:text-foreground"
            data-testid="menu-toggle-btn"
          >
            <List size={24} />
          </button>

          <form onSubmit={handleSearch} className="flex-1 max-w-md">
            <div className="relative">
              <MagnifyingGlass size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                data-testid="global-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Поиск животного по номеру или бирке..."
                className="pl-10 h-9 bg-background/50 border-border"
              />
            </div>
          </form>

          <div className="flex items-center gap-2 ml-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/events/new')}
              className="hidden sm:flex text-sm font-medium text-primary hover:bg-primary/10"
              data-testid="quick-add-event-btn"
            >
              + Событие
            </Button>
            <button
              onClick={() => navigate('/alerts')}
              className="relative p-2 text-muted-foreground hover:text-foreground transition-colors"
              data-testid="notifications-btn"
            >
              <Bell size={20} />
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            </button>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
