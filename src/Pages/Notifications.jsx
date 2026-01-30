import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';
import {
  Heart,
  MessageCircle,
  UserPlus,
  AtSign,
  Bell,
  Loader2,
  Check,
  CheckCheck,
  BadgeCheck,
  Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export default function Notifications() {
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
      } catch (e) {
        base44.auth.redirectToLogin();
      }
    };
    loadUser();
  }, []);

  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => base44.entities.Notification.filter({ user_id: user?.id }, '-created_date', 100),
    enabled: !!user,
  });

  const markAsReadMutation = useMutation({
    mutationFn: async (notificationId) => {
      await base44.entities.Notification.update(notificationId, { is_read: true });
    },
    onSuccess: () => queryClient.invalidateQueries(['notifications']),
  });

  const markAllReadMutation = useMutation({
    mutationFn: async () => {
      const unread = notifications.filter(n => !n.is_read);
      for (const notif of unread) {
        await base44.entities.Notification.update(notif.id, { is_read: true });
      }
    },
    onSuccess: () => queryClient.invalidateQueries(['notifications']),
  });

  const deleteNotificationMutation = useMutation({
    mutationFn: async (notificationId) => {
      await base44.entities.Notification.delete(notificationId);
    },
    onSuccess: () => queryClient.invalidateQueries(['notifications']),
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'like':
        return { icon: Heart, color: 'text-[#8b0000]', bg: 'bg-[#8b0000]/20' };
      case 'comment':
        return { icon: MessageCircle, color: 'text-[#5b2cff]', bg: 'bg-[#5b2cff]/20' };
      case 'follow':
        return { icon: UserPlus, color: 'text-[#d4af37]', bg: 'bg-[#d4af37]/20' };
      case 'mention':
        return { icon: AtSign, color: 'text-green-500', bg: 'bg-green-500/20' };
      default:
        return { icon: Bell, color: 'text-gray-400', bg: 'bg-gray-400/20' };
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;
  const allNotifs = notifications;
  const likeNotifs = notifications.filter(n => n.type === 'like');
  const commentNotifs = notifications.filter(n => n.type === 'comment');
  const followNotifs = notifications.filter(n => n.type === 'follow');

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  const NotificationItem = ({ notification }) => {
    const { icon: Icon, color, bg } = getNotificationIcon(notification.type);
    
    return (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className={cn(
          "flex items-start gap-3 p-4 rounded-xl transition-all group",
          notification.is_read
            ? "bg-transparent hover:bg-[#1f1f2e]/50"
            : "bg-gradient-to-r from-[#5b2cff]/10 to-transparent border-l-2 border-[#5b2cff]"
        )}
      >
        {/* User Avatar */}
        <Link to={createPageUrl(`Profile?userId=${notification.from_user_id}`)}>
          <div className="relative">
            <img
              src={notification.from_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${notification.from_username}`}
              alt={notification.from_username}
              className="w-12 h-12 rounded-full"
            />
            <div className={cn("absolute -bottom-1 -right-1 p-1 rounded-full", bg)}>
              <Icon className={cn("w-3 h-3", color)} />
            </div>
          </div>
        </Link>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <p className="text-sm">
            <Link
              to={createPageUrl(`Profile?userId=${notification.from_user_id}`)}
              className="font-semibold hover:underline"
            >
              {notification.from_username}
            </Link>
            {' '}
            <span className="text-gray-400">{notification.message?.replace(notification.from_username, '')}</span>
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {notification.created_date && formatDistanceToNow(new Date(notification.created_date), { addSuffix: true })}
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
          {!notification.is_read && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => markAsReadMutation.mutate(notification.id)}
              className="h-8 w-8 text-gray-400 hover:text-[#5b2cff]"
            >
              <Check className="w-4 h-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => deleteNotificationMutation.mutate(notification.id)}
            className="h-8 w-8 text-gray-400 hover:text-[#8b0000]"
          >
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="min-h-screen bg-[#0b0b0f] p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <Bell className="w-8 h-8 text-[#5b2cff]" />
            <h1 className="text-2xl font-bold" style={{ fontFamily: 'Cinzel, serif' }}>
              Notifications
            </h1>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#8b0000] text-xs font-bold">
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              onClick={() => markAllReadMutation.mutate()}
              disabled={markAllReadMutation.isPending}
              className="text-[#5b2cff] hover:text-[#5b2cff]/80"
            >
              <CheckCheck className="w-4 h-4 mr-2" />
              Mark all read
            </Button>
          )}
        </div>

        {/* Tabs */}
        <Tabs defaultValue="all">
          <TabsList className="w-full bg-[#13131a] border border-[#1f1f2e] rounded-xl p-1 mb-4">
            <TabsTrigger
              value="all"
              className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              All
            </TabsTrigger>
            <TabsTrigger
              value="likes"
              className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <Heart className="w-4 h-4 mr-1" />
              Likes
            </TabsTrigger>
            <TabsTrigger
              value="comments"
              className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <MessageCircle className="w-4 h-4 mr-1" />
              Comments
            </TabsTrigger>
            <TabsTrigger
              value="follows"
              className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <UserPlus className="w-4 h-4 mr-1" />
              Follows
            </TabsTrigger>
          </TabsList>

          {isLoading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
            </div>
          ) : (
            <>
              <TabsContent value="all">
                {allNotifs.length === 0 ? (
                  <EmptyState />
                ) : (
                  <div className="space-y-1">
                    {allNotifs.map((notif) => (
                      <NotificationItem key={notif.id} notification={notif} />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="likes">
                {likeNotifs.length === 0 ? (
                  <EmptyState type="likes" />
                ) : (
                  <div className="space-y-1">
                    {likeNotifs.map((notif) => (
                      <NotificationItem key={notif.id} notification={notif} />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="comments">
                {commentNotifs.length === 0 ? (
                  <EmptyState type="comments" />
                ) : (
                  <div className="space-y-1">
                    {commentNotifs.map((notif) => (
                      <NotificationItem key={notif.id} notification={notif} />
                    ))}
                  </div>
                )}
              </TabsContent>

              <TabsContent value="follows">
                {followNotifs.length === 0 ? (
                  <EmptyState type="follows" />
                ) : (
                  <div className="space-y-1">
                    {followNotifs.map((notif) => (
                      <NotificationItem key={notif.id} notification={notif} />
                    ))}
                  </div>
                )}
              </TabsContent>
            </>
          )}
        </Tabs>
      </div>
    </div>
  );
}

function EmptyState({ type = 'notifications' }) {
  const icons = {
    notifications: Bell,
    likes: Heart,
    comments: MessageCircle,
    follows: UserPlus,
  };
  const Icon = icons[type];

  return (
    <div className="text-center py-12">
      <div className="w-16 h-16 rounded-full bg-[#1f1f2e] flex items-center justify-center mx-auto mb-4">
        <Icon className="w-8 h-8 text-gray-600" />
      </div>
      <p className="text-gray-400">No {type} yet</p>
    </div>
  );
}