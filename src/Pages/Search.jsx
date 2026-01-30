import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Search as SearchIcon,
  Users,
  Hash,
  FileImage,
  Loader2,
  X
} from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import UserCard from '@/components/ui/UserCard';
import PostCard from '@/components/posts/PostCard';
import { Button } from '@/components/ui/button';

export default function Search() {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const initialQuery = urlParams.get('q') || '';
  
  const [user, setUser] = useState(null);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);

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

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['search-users', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery || debouncedQuery.startsWith('#')) return [];
      const allUsers = await base44.entities.User.list();
      const query = debouncedQuery.toLowerCase().replace('@', '');
      return allUsers.filter(u =>
        u.username?.toLowerCase().includes(query) ||
        u.display_name?.toLowerCase().includes(query) ||
        u.full_name?.toLowerCase().includes(query)
      );
    },
    enabled: !!user && !!debouncedQuery,
  });

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ['search-posts', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery) return [];
      const allPosts = await base44.entities.Post.list('-created_date', 100);
      const query = debouncedQuery.toLowerCase().replace('#', '');
      return allPosts.filter(p =>
        p.content?.toLowerCase().includes(query) ||
        p.hashtags?.some(tag => tag.toLowerCase().includes(query))
      );
    },
    enabled: !!user && !!debouncedQuery,
  });

  const { data: hashtags = [] } = useQuery({
    queryKey: ['search-hashtags', debouncedQuery],
    queryFn: async () => {
      if (!debouncedQuery) return [];
      const allPosts = await base44.entities.Post.list('-created_date', 200);
      const query = debouncedQuery.toLowerCase().replace('#', '');
      const tagCounts = {};
      
      allPosts.forEach(post => {
        (post.hashtags || []).forEach(tag => {
          if (tag.toLowerCase().includes(query)) {
            tagCounts[tag] = (tagCounts[tag] || 0) + 1;
          }
        });
      });

      return Object.entries(tagCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 20)
        .map(([tag, count]) => ({ tag, count }));
    },
    enabled: !!user && !!debouncedQuery,
  });

  const recentSearches = ['photography', 'travel', 'design', 'tech'];

  return (
    <div className="min-h-screen bg-[#0b0b0f] p-4">
      <div className="max-w-2xl mx-auto">
        {/* Search Header */}
        <div className="sticky top-0 bg-[#0b0b0f]/95 backdrop-blur-xl py-4 z-10">
          <div className="relative">
            <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Input
              placeholder="Search users, posts, hashtags..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              autoFocus
              className="pl-12 pr-12 h-14 bg-[#13131a] border-[#1f1f2e] rounded-2xl text-lg focus:border-[#5b2cff]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-4 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[#1f1f2e]"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            )}
          </div>
        </div>

        {!debouncedQuery ? (
          /* Recent Searches */
          <div className="mt-6">
            <h2 className="text-lg font-semibold mb-4">Recent Searches</h2>
            <div className="space-y-2">
              {recentSearches.map((term) => (
                <button
                  key={term}
                  onClick={() => setSearchQuery(term)}
                  className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-[#1f1f2e] transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-[#1f1f2e] flex items-center justify-center">
                    <SearchIcon className="w-5 h-5 text-gray-400" />
                  </div>
                  <span>{term}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          /* Search Results */
          <Tabs defaultValue="all" className="mt-4">
            <TabsList className="w-full bg-[#13131a] border border-[#1f1f2e] rounded-xl p-1">
              <TabsTrigger
                value="all"
                className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
              >
                All
              </TabsTrigger>
              <TabsTrigger
                value="users"
                className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
              >
                <Users className="w-4 h-4 mr-1" />
                Users
              </TabsTrigger>
              <TabsTrigger
                value="hashtags"
                className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
              >
                <Hash className="w-4 h-4 mr-1" />
                Tags
              </TabsTrigger>
              <TabsTrigger
                value="posts"
                className="flex-1 rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
              >
                <FileImage className="w-4 h-4 mr-1" />
                Posts
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="mt-4 space-y-6">
              {/* Users Section */}
              {users.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">People</h3>
                  <div className="space-y-2">
                    {users.slice(0, 3).map((searchUser) => (
                      <UserCard
                        key={searchUser.id}
                        user={searchUser}
                        currentUser={user}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Hashtags Section */}
              {hashtags.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">Hashtags</h3>
                  <div className="space-y-2">
                    {hashtags.slice(0, 5).map((item) => (
                      <button
                        key={item.tag}
                        onClick={() => setSearchQuery('#' + item.tag)}
                        className="flex items-center gap-3 w-full p-3 rounded-xl hover:bg-[#1f1f2e] transition-colors"
                      >
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5b2cff]/20 to-[#8b0000]/20 flex items-center justify-center">
                          <Hash className="w-5 h-5 text-[#5b2cff]" />
                        </div>
                        <div className="text-left">
                          <p className="font-medium">#{item.tag}</p>
                          <p className="text-sm text-gray-400">{item.count} posts</p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Posts Section */}
              {posts.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-400 mb-3">Posts</h3>
                  <div className="space-y-4">
                    {posts.slice(0, 5).map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        currentUser={user}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* No Results */}
              {!usersLoading && !postsLoading && users.length === 0 && hashtags.length === 0 && posts.length === 0 && (
                <div className="text-center py-12">
                  <SearchIcon className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                  <p className="text-gray-400">No results found for "{debouncedQuery}"</p>
                </div>
              )}

              {(usersLoading || postsLoading) && (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
                </div>
              )}
            </TabsContent>

            <TabsContent value="users" className="mt-4">
              {usersLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
                </div>
              ) : users.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                  <p className="text-gray-400">No users found</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {users.map((searchUser) => (
                    <UserCard
                      key={searchUser.id}
                      user={searchUser}
                      currentUser={user}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="hashtags" className="mt-4">
              {hashtags.length === 0 ? (
                <div className="text-center py-12">
                  <Hash className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                  <p className="text-gray-400">No hashtags found</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {hashtags.map((item) => (
                    <motion.button
                      key={item.tag}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      onClick={() => setSearchQuery('#' + item.tag)}
                      className="flex items-center gap-3 w-full p-4 rounded-xl bg-[#13131a] hover:bg-[#1f1f2e] border border-[#1f1f2e] transition-colors"
                    >
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#5b2cff]/20 to-[#8b0000]/20 flex items-center justify-center">
                        <Hash className="w-6 h-6 text-[#5b2cff]" />
                      </div>
                      <div className="text-left flex-1">
                        <p className="font-semibold">#{item.tag}</p>
                        <p className="text-sm text-gray-400">{item.count} posts</p>
                      </div>
                    </motion.button>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="posts" className="mt-4">
              {postsLoading ? (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
                </div>
              ) : posts.length === 0 ? (
                <div className="text-center py-12">
                  <FileImage className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                  <p className="text-gray-400">No posts found</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      currentUser={user}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}