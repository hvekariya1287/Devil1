import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { Plus, BadgeCheck } from 'lucide-react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export default function StoriesBar({ currentUser }) {
  const { data: stories = [] } = useQuery({
    queryKey: ['stories'],
    queryFn: async () => {
      const allStories = await base44.entities.Story.list('-created_date', 50);
      const now = new Date();
      // Filter stories that haven't expired (24 hours)
      return allStories.filter(story => {
        const createdAt = new Date(story.created_date);
        const hoursDiff = (now - createdAt) / (1000 * 60 * 60);
        return hoursDiff < 24;
      });
    },
    refetchInterval: 60000,
  });

  // Group stories by user
  const userStories = stories.reduce((acc, story) => {
    if (!acc[story.author_id]) {
      acc[story.author_id] = {
        user: {
          id: story.author_id,
          username: story.author_username,
          avatar: story.author_avatar,
          verified: story.author_verified,
        },
        stories: [],
      };
    }
    acc[story.author_id].stories.push(story);
    return acc;
  }, {});

  const storyUsers = Object.values(userStories);

  return (
    <div className="w-full overflow-x-auto hide-scrollbar">
      <div className="flex gap-4 p-4">
        {/* Add Story */}
        <Link
          to={createPageUrl('CreateStory')}
          className="flex flex-col items-center gap-2 flex-shrink-0"
        >
          <div className="relative">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#1f1f2e] to-[#13131a] border-2 border-dashed border-[#5b2cff] flex items-center justify-center">
              <Plus className="w-6 h-6 text-[#5b2cff]" />
            </div>
            <img
              src={currentUser?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser?.username}`}
              alt="Your story"
              className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full border-2 border-[#0b0b0f]"
            />
          </div>
          <span className="text-xs text-gray-400">Add Story</span>
        </Link>

        {/* Story circles */}
        {storyUsers.map((userStory, idx) => (
          <motion.div
            key={userStory.user.id}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Link
              to={createPageUrl(`ViewStory?userId=${userStory.user.id}`)}
              className="flex flex-col items-center gap-2 flex-shrink-0"
            >
              <div className="p-0.5 rounded-full bg-gradient-to-br from-[#5b2cff] via-[#8b0000] to-[#d4af37]">
                <div className="p-0.5 rounded-full bg-[#0b0b0f]">
                  <img
                    src={userStory.user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${userStory.user.username}`}
                    alt={userStory.user.username}
                    className="w-14 h-14 rounded-full object-cover"
                  />
                </div>
              </div>
              <div className="flex items-center gap-0.5">
                <span className="text-xs text-gray-300 max-w-[60px] truncate">
                  {userStory.user.username}
                </span>
                {userStory.user.verified && (
                  <BadgeCheck className="w-3 h-3 text-[#5b2cff] fill-[#5b2cff]" />
                )}
              </div>
            </Link>
          </motion.div>
        ))}
      </div>

      <style>{`
        .hide-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .hide-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}