import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { BadgeCheck, UserPlus, UserMinus, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function UserCard({ user, currentUser, showFollowButton = true, compact = false }) {
  const [isFollowing, setIsFollowing] = useState(false);
  const queryClient = useQueryClient();

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        const follows = await base44.entities.Follow.filter({ 
          follower_id: currentUser?.id, 
          following_id: user.id 
        });
        if (follows.length > 0) {
          await base44.entities.Follow.delete(follows[0].id);
        }
      } else {
        await base44.entities.Follow.create({
          follower_id: currentUser?.id,
          following_id: user.id,
          status: user.is_private ? 'pending' : 'active',
        });
        
        await base44.entities.Notification.create({
          user_id: user.id,
          type: 'follow',
          from_user_id: currentUser?.id,
          from_username: currentUser?.username,
          from_avatar: currentUser?.avatar_url,
          message: `${currentUser?.username || 'Someone'} started following you`
        });
      }
    },
    onMutate: () => setIsFollowing(!isFollowing),
    onSuccess: () => queryClient.invalidateQueries(['followers']),
  });

  if (compact) {
    return (
      <Link
        to={createPageUrl(`Profile?userId=${user.id}`)}
        className="flex items-center gap-3 p-2 rounded-xl hover:bg-[#1f1f2e] transition-colors"
      >
        <img
          src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || user.email}`}
          alt={user.username}
          className="w-10 h-10 rounded-full border border-[#2f2f3e]"
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-medium truncate">{user.display_name || user.full_name || user.username}</span>
            {user.is_verified && (
              <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff] flex-shrink-0" />
            )}
          </div>
          <p className="text-sm text-gray-500 truncate">@{user.username || user.email?.split('@')[0]}</p>
        </div>
      </Link>
    );
  }

  return (
    <div className="flex items-center justify-between p-4 rounded-xl bg-gradient-to-br from-[#13131a] to-[#0b0b0f] border border-[#1f1f2e] hover:border-[#5b2cff]/30 transition-all">
      <Link
        to={createPageUrl(`Profile?userId=${user.id}`)}
        className="flex items-center gap-3 flex-1 min-w-0"
      >
        <div className="relative">
          <img
            src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username || user.email}`}
            alt={user.username}
            className="w-12 h-12 rounded-full border-2 border-[#5b2cff]"
          />
          {user.is_online && (
            <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#0b0b0f]" />
          )}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1">
            <span className="font-semibold truncate">{user.display_name || user.full_name || user.username}</span>
            {user.is_verified && (
              <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff] flex-shrink-0" />
            )}
          </div>
          <p className="text-sm text-gray-500 truncate">@{user.username || user.email?.split('@')[0]}</p>
          {user.bio && (
            <p className="text-xs text-gray-400 truncate mt-0.5">{user.bio}</p>
          )}
        </div>
      </Link>

      {showFollowButton && currentUser?.id !== user.id && (
        <Button
          size="sm"
          onClick={() => followMutation.mutate()}
          disabled={followMutation.isPending}
          className={cn(
            "ml-3 transition-all",
            isFollowing
              ? "bg-[#1f1f2e] text-white hover:bg-[#8b0000] hover:text-white"
              : "bg-gradient-to-r from-[#5b2cff] to-[#8b0000] hover:opacity-90"
          )}
        >
          {followMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : isFollowing ? (
            <>
              <UserMinus className="w-4 h-4 mr-1" />
              Unfollow
            </>
          ) : (
            <>
              <UserPlus className="w-4 h-4 mr-1" />
              Follow
            </>
          )}
        </Button>
      )}
    </div>
  );
}