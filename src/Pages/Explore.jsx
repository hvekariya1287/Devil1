import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Search,
  TrendingUp,
  Hash,
  Heart,
  MessageCircle,
  Film,
  Loader2,
  Compass
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

export default function Explore() {
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');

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

  const { data: posts = [], isLoading } = useQuery({
    queryKey: ['explore-posts'],
    queryFn: () => base44.entities.Post.list('-likes_count', 100),
    enabled: !!user,
  });

  const { data: trendingTags = [] } = useQuery({
    queryKey: ['trending-tags'],
    queryFn: async () => {
      const allPosts = await base44.entities.Post.list('-created_date', 200);
      const tagCounts = {};
      allPosts.forEach(post => {
        (post.hashtags || []).forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      });
      return Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .map(([tag, count]) => ({ tag, count }));
    },
    enabled: !!user,
  });

  const filteredPosts = searchQuery
    ? posts.filter(p => 
        p.content?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.hashtags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    : posts;

  const reels = filteredPosts.filter(p => p.is_reel);
  const regularPosts = filteredPosts.filter(p => !p.is_reel);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0f] p-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <Compass className="w-8 h-8 text-[#5b2cff]" />
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Cinzel, serif' }}>
            Explore
          </h1>
        </div>

        {/* Search */}
        <div className="relative mb-6">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
          <Input
            placeholder="Search posts, hashtags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-12 h-12 bg-[#13131a] border-[#1f1f2e] rounded-xl focus:border-[#5b2cff]"
          />
        </div>

        {/* Trending Tags */}
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp className="w-5 h-5 text-[#d4af37]" />
            <h2 className="font-semibold text-gray-300">Trending</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {trendingTags.map((item, idx) => (
              <Link
                key={item.tag}
                to={createPageUrl(`Search?q=${encodeURIComponent('#' + item.tag)}`)}
              >
                <Badge
                  variant="secondary"
                  className={cn(
                    "px-3 py-1.5 cursor-pointer transition-all hover:scale-105",
                    idx === 0 && "bg-gradient-to-r from-[#5b2cff] to-[#8b0000] text-white border-none",
                    idx === 1 && "bg-[#d4af37]/20 text-[#d4af37] border-[#d4af37]/30",
                    idx === 2 && "bg-[#8b0000]/20 text-[#8b0000] border-[#8b0000]/30",
                    idx > 2 && "bg-[#1f1f2e] text-gray-300 border-[#2f2f3e]"
                  )}
                >
                  <Hash className="w-3 h-3 mr-1" />
                  {item.tag}
                  <span className="ml-2 text-xs opacity-70">{item.count}</span>
                </Badge>
              </Link>
            ))}
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="all">
          <TabsList className="bg-[#13131a] border border-[#1f1f2e] rounded-xl p-1 mb-6">
            <TabsTrigger
              value="all"
              className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              All
            </TabsTrigger>
            <TabsTrigger
              value="reels"
              className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <Film className="w-4 h-4 mr-1" />
              Reels
            </TabsTrigger>
          </TabsList>

          <TabsContent value="all">
            {isLoading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 md:gap-2">
                {regularPosts.map((post, idx) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.02 }}
                    className={cn(
                      "relative group cursor-pointer overflow-hidden rounded-lg",
                      idx % 10 === 0 && "col-span-2 row-span-2"
                    )}
                  >
                    <div className={cn(
                      "w-full",
                      idx % 10 === 0 ? "aspect-square" : "aspect-square"
                    )}>
                      <img
                        src={post.media_urls?.[0] || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'}
                        alt="Post"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                      <span className="flex items-center gap-1 text-white font-semibold">
                        <Heart className="w-5 h-5 fill-white" />
                        {post.likes_count || 0}
                      </span>
                      <span className="flex items-center gap-1 text-white font-semibold">
                        <MessageCircle className="w-5 h-5 fill-white" />
                        {post.comments_count || 0}
                      </span>
                    </div>
                    {post.is_reel && (
                      <div className="absolute top-2 right-2">
                        <Film className="w-5 h-5 text-white drop-shadow-lg" />
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reels">
            <div className="grid grid-cols-3 md:grid-cols-4 gap-1 md:gap-2">
              {reels.map((reel, idx) => (
                <motion.div
                  key={reel.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.02 }}
                  className="aspect-[9/16] relative group cursor-pointer overflow-hidden rounded-xl"
                >
                  <video
                    src={reel.media_urls?.[0]}
                    className="w-full h-full object-cover"
                    muted
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                  <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2 text-sm">
                    <Heart className="w-4 h-4" />
                    {reel.likes_count || 0}
                  </div>
                </motion.div>
              ))}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}