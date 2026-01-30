import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { createPageUrl } from '@/utils';
import {
  Home,
  Search,
  PlusSquare,
  Heart,
  User,
  MessageCircle,
  Film,
  Compass,
  Settings,
  LogOut,
  Shield,
  Menu,
  X,
  Flame
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

export default function Layout({ children, currentPageName }) {
  const [user, setUser] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        // Not logged in
      }
    };
    loadUser();
  }, []);

  const { data: unreadNotifications = [] } = useQuery({
    queryKey: ['unread-notifications', user?.id],
    queryFn: () => base44.entities.Notification.filter({ user_id: user?.id, is_read: false }),
    enabled: !!user?.id,
    refetchInterval: 30000,
  });

  const { data: unreadMessages = [] } = useQuery({
    queryKey: ['unread-messages', user?.id],
    queryFn: async () => {
      const convos = await base44.entities.Conversation.filter({ participant_ids: user?.id });
      return convos.filter(c => c.unread_count?.[user?.id] > 0);
    },
    enabled: !!user?.id,
    refetchInterval: 30000,
  });

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  const navItems = [
    { name: 'Home', icon: Home, page: 'Home' },
    { name: 'Explore', icon: Compass, page: 'Explore' },
    { name: 'Reels', icon: Film, page: 'Reels' },
    { name: 'Search', icon: Search, page: 'Search' },
    { name: 'Messages', icon: MessageCircle, page: 'Messages', badge: unreadMessages.length },
    { name: 'Notifications', icon: Heart, page: 'Notifications', badge: unreadNotifications.length },
    { name: 'Create', icon: PlusSquare, page: 'CreatePost' },
    { name: 'Profile', icon: User, page: 'Profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ name: 'Admin', icon: Shield, page: 'AdminDashboard' });
  }

  // Hide layout for auth pages
  if (['Login', 'Register'].includes(currentPageName)) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#0b0b0f] text-white">
      <style>{`
        :root {
          --royal-black: #0b0b0f;
          --royal-purple: #5b2cff;
          --royal-crimson: #8b0000;
          --royal-gold: #d4af37;
          --glass-bg: rgba(11, 11, 15, 0.8);
        }
        
        * {
          scrollbar-width: thin;
          scrollbar-color: var(--royal-purple) var(--royal-black);
        }
        
        *::-webkit-scrollbar {
          width: 6px;
        }
        
        *::-webkit-scrollbar-track {
          background: var(--royal-black);
        }
        
        *::-webkit-scrollbar-thumb {
          background: var(--royal-purple);
          border-radius: 3px;
        }
        
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 20px rgba(91, 44, 255, 0.3); }
          50% { box-shadow: 0 0 40px rgba(91, 44, 255, 0.6); }
        }
        
        .glow-effect {
          animation: pulse-glow 2s infinite;
        }
      `}</style>

      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex fixed left-0 top-0 h-full w-64 bg-gradient-to-b from-[#0b0b0f] to-[#13131a] border-r border-[#1f1f2e] flex-col z-50">
        <div className="p-6 border-b border-[#1f1f2e]">
          <Link to={createPageUrl('Home')} className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#5b2cff] to-[#8b0000] flex items-center justify-center glow-effect">
              <Flame className="w-6 h-6 text-white" />
            </div>
            <span className="text-2xl font-bold bg-gradient-to-r from-[#5b2cff] via-[#8b0000] to-[#d4af37] bg-clip-text text-transparent" style={{ fontFamily: 'Cinzel, serif' }}>
              DevilGram
            </span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPageName === item.page;
            return (
              <Link
                key={item.name}
                to={createPageUrl(item.page)}
                className={cn(
                  "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 group",
                  isActive
                    ? "bg-gradient-to-r from-[#5b2cff]/20 to-[#8b0000]/20 border border-[#5b2cff]/30 text-white"
                    : "text-gray-400 hover:text-white hover:bg-[#1f1f2e]"
                )}
              >
                <div className="relative">
                  <Icon className={cn(
                    "w-6 h-6 transition-transform group-hover:scale-110",
                    isActive && "text-[#5b2cff]"
                  )} />
                  {item.badge > 0 && (
                    <span className="absolute -top-2 -right-2 w-5 h-5 bg-[#8b0000] rounded-full text-xs flex items-center justify-center font-bold">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  )}
                </div>
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {user && (
          <div className="p-4 border-t border-[#1f1f2e]">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-[#1f1f2e]/50">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || user.email}`}
                alt={user.username}
                className="w-10 h-10 rounded-full border-2 border-[#5b2cff]"
              />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{user.display_name || user.full_name}</p>
                <p className="text-sm text-gray-500 truncate">@{user.username || user.email?.split('@')[0]}</p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleLogout}
                className="text-gray-400 hover:text-[#8b0000]"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#0b0b0f]/95 backdrop-blur-xl border-b border-[#1f1f2e] z-50 px-4 flex items-center justify-between">
        <Link to={createPageUrl('Home')} className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#5b2cff] to-[#8b0000] flex items-center justify-center">
            <Flame className="w-5 h-5 text-white" />
          </div>
          <span className="text-xl font-bold bg-gradient-to-r from-[#5b2cff] to-[#8b0000] bg-clip-text text-transparent" style={{ fontFamily: 'Cinzel, serif' }}>
            DevilGram
          </span>
        </Link>
        <div className="flex items-center gap-2">
          <Link to={createPageUrl('Notifications')} className="relative p-2">
            <Heart className="w-6 h-6" />
            {unreadNotifications.length > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-[#8b0000] rounded-full text-xs flex items-center justify-center">
                {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
              </span>
            )}
          </Link>
          <Link to={createPageUrl('Messages')} className="relative p-2">
            <MessageCircle className="w-6 h-6" />
            {unreadMessages.length > 0 && (
              <span className="absolute top-0 right-0 w-4 h-4 bg-[#8b0000] rounded-full text-xs flex items-center justify-center">
                {unreadMessages.length > 9 ? '9+' : unreadMessages.length}
              </span>
            )}
          </Link>
        </div>
      </header>

      {/* Mobile Bottom Nav */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 h-16 bg-[#0b0b0f]/95 backdrop-blur-xl border-t border-[#1f1f2e] z-50 flex items-center justify-around px-2">
        {[
          { icon: Home, page: 'Home' },
          { icon: Search, page: 'Search' },
          { icon: PlusSquare, page: 'CreatePost' },
          { icon: Film, page: 'Reels' },
          { icon: User, page: 'Profile' },
        ].map((item) => {
          const Icon = item.icon;
          const isActive = currentPageName === item.page;
          return (
            <Link
              key={item.page}
              to={createPageUrl(item.page)}
              className={cn(
                "flex flex-col items-center justify-center w-14 h-14 rounded-xl transition-all",
                isActive
                  ? "text-[#5b2cff]"
                  : "text-gray-500 hover:text-white"
              )}
            >
              <Icon className={cn("w-6 h-6", item.page === 'CreatePost' && "w-7 h-7")} />
            </Link>
          );
        })}
      </nav>

      {/* Main Content */}
      <main className={cn(
        "min-h-screen",
        "lg:ml-64",
        "pt-16 pb-20 lg:pt-0 lg:pb-0"
      )}>
        {children}
      </main>
    </div>
  );
}