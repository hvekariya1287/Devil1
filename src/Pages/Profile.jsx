import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings,
  Grid,
  Film,
  Bookmark,
  Heart,
  BadgeCheck,
  UserPlus,
  UserMinus,
  MessageCircle,
  MoreHorizontal,
  Link as LinkIcon,
  MapPin,
  Calendar,
  Loader2,
  Camera,
  Edit2,
  Lock,
  Share2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function Profile() {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const profileUserId = urlParams.get('userId');
  
  const [currentUser, setCurrentUser] = useState(null);
  const [isFollowing, setIsFollowing] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editData, setEditData] = useState({});
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setCurrentUser(userData);
      } catch (e) {
        base44.auth.redirectToLogin();
      }
    };
    loadUser();
  }, []);

  const isOwnProfile = !profileUserId || profileUserId === currentUser?.id;

  const { data: profileUser, isLoading: profileLoading } = useQuery({
    queryKey: ['profile', profileUserId || currentUser?.id],
    queryFn: async () => {
      if (isOwnProfile && currentUser) {
        return currentUser;
      }
      const users = await base44.entities.User.filter({ id: profileUserId });
      return users[0] || null;
    },
    enabled: !!currentUser,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['user-posts', profileUserId || currentUser?.id],
    queryFn: () => base44.entities.Post.filter(
      { author_id: profileUserId || currentUser?.id },
      '-created_date',
      50
    ),
    enabled: !!currentUser,
  });

  const { data: savedPosts = [] } = useQuery({
    queryKey: ['saved-posts', currentUser?.id],
    queryFn: async () => {
      const saved = await base44.entities.SavedPost.filter({ user_id: currentUser?.id });
      const postIds = saved.map(s => s.post_id);
      if (postIds.length === 0) return [];
      const allPosts = await base44.entities.Post.list();
      return allPosts.filter(p => postIds.includes(p.id));
    },
    enabled: !!currentUser && isOwnProfile,
  });

  const { data: followers = [] } = useQuery({
    queryKey: ['followers', profileUserId || currentUser?.id],
    queryFn: () => base44.entities.Follow.filter({ 
      following_id: profileUserId || currentUser?.id,
      status: 'active'
    }),
    enabled: !!currentUser,
  });

  const { data: following = [] } = useQuery({
    queryKey: ['following', profileUserId || currentUser?.id],
    queryFn: () => base44.entities.Follow.filter({ 
      follower_id: profileUserId || currentUser?.id,
      status: 'active'
    }),
    enabled: !!currentUser,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data) => {
      await base44.auth.updateMe(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
      setEditModalOpen(false);
    },
  });

  const followMutation = useMutation({
    mutationFn: async () => {
      if (isFollowing) {
        const existingFollow = await base44.entities.Follow.filter({
          follower_id: currentUser?.id,
          following_id: profileUserId
        });
        if (existingFollow.length > 0) {
          await base44.entities.Follow.delete(existingFollow[0].id);
        }
      } else {
        await base44.entities.Follow.create({
          follower_id: currentUser?.id,
          following_id: profileUserId,
          status: profileUser?.is_private ? 'pending' : 'active'
        });

        await base44.entities.Notification.create({
          user_id: profileUserId,
          type: 'follow',
          from_user_id: currentUser?.id,
          from_username: currentUser?.username,
          from_avatar: currentUser?.avatar_url,
          message: `${currentUser?.username || 'Someone'} started following you`
        });
      }
    },
    onMutate: () => setIsFollowing(!isFollowing),
    onSuccess: () => queryClient.invalidateQueries(['followers', 'following']),
  });

  const handleFileUpload = async (e, type) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    
    const updateData = type === 'avatar' 
      ? { avatar_url: file_url }
      : { cover_url: file_url };
    
    await base44.auth.updateMe(updateData);
    queryClient.invalidateQueries(['profile']);
  };

  const reels = posts.filter(p => p.is_reel);
  const regularPosts = posts.filter(p => !p.is_reel);

  if (!currentUser || profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  const displayUser = profileUser || currentUser;

  return (
    <div className="min-h-screen bg-[#0b0b0f]">
      {/* Cover Photo */}
      <div className="relative h-48 md:h-64 lg:h-80 bg-gradient-to-br from-[#5b2cff]/30 to-[#8b0000]/30">
        {displayUser?.cover_url && (
          <img
            src={displayUser.cover_url}
            alt="Cover"
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0b0f] via-transparent to-transparent" />
        
        {isOwnProfile && (
          <label className="absolute bottom-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/70 cursor-pointer transition-colors">
            <Camera className="w-5 h-5" />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => handleFileUpload(e, 'cover')}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* Profile Info */}
      <div className="max-w-4xl mx-auto px-4 -mt-16 md:-mt-20 relative z-10">
        <div className="flex flex-col md:flex-row gap-6 items-start">
          {/* Avatar */}
          <div className="relative">
            <div className="p-1 rounded-full bg-gradient-to-br from-[#5b2cff] via-[#8b0000] to-[#d4af37]">
              <img
                src={displayUser?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${displayUser?.username}`}
                alt={displayUser?.username}
                className="w-32 h-32 md:w-40 md:h-40 rounded-full border-4 border-[#0b0b0f] object-cover"
              />
            </div>
            {isOwnProfile && (
              <label className="absolute bottom-2 right-2 p-2 rounded-full bg-[#5b2cff] hover:bg-[#5b2cff]/80 cursor-pointer transition-colors">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, 'avatar')}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Info */}
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-4 mb-4">
              <div className="flex items-center gap-2">
                <h1 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: 'Cinzel, serif' }}>
                  {displayUser?.display_name || displayUser?.full_name || displayUser?.username}
                </h1>
                {displayUser?.is_verified && (
                  <BadgeCheck className="w-6 h-6 text-[#5b2cff] fill-[#5b2cff]" />
                )}
                {displayUser?.is_private && (
                  <Lock className="w-5 h-5 text-gray-400" />
                )}
              </div>

              {isOwnProfile ? (
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setEditData({
                        display_name: displayUser?.display_name || '',
                        username: displayUser?.username || '',
                        bio: displayUser?.bio || '',
                        website: displayUser?.website || '',
                        location: displayUser?.location || '',
                        is_private: displayUser?.is_private || false,
                      });
                      setEditModalOpen(true);
                    }}
                    className="border-[#1f1f2e] bg-transparent hover:bg-[#1f1f2e]"
                  >
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit Profile
                  </Button>
                  <Link to={createPageUrl('Settings')}>
                    <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                      <Settings className="w-5 h-5" />
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button
                    onClick={() => followMutation.mutate()}
                    disabled={followMutation.isPending}
                    className={cn(
                      "min-w-[100px]",
                      isFollowing
                        ? "bg-[#1f1f2e] hover:bg-[#8b0000]"
                        : "bg-gradient-to-r from-[#5b2cff] to-[#8b0000]"
                    )}
                  >
                    {followMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : isFollowing ? (
                      <>
                        <UserMinus className="w-4 h-4 mr-2" />
                        Unfollow
                      </>
                    ) : (
                      <>
                        <UserPlus className="w-4 h-4 mr-2" />
                        Follow
                      </>
                    )}
                  </Button>
                  <Link to={createPageUrl(`Messages?userId=${profileUserId}`)}>
                    <Button variant="outline" className="border-[#1f1f2e] bg-transparent hover:bg-[#1f1f2e]">
                      <MessageCircle className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button variant="ghost" size="icon" className="text-gray-400">
                    <Share2 className="w-5 h-5" />
                  </Button>
                </div>
              )}
            </div>

            <p className="text-gray-400 mb-2">@{displayUser?.username || displayUser?.email?.split('@')[0]}</p>

            {/* Stats */}
            <div className="flex gap-6 mb-4">
              <div className="text-center">
                <span className="font-bold text-lg">{posts.length}</span>
                <span className="text-gray-400 ml-1">posts</span>
              </div>
              <div className="text-center cursor-pointer hover:text-[#5b2cff] transition-colors">
                <span className="font-bold text-lg">{followers.length}</span>
                <span className="text-gray-400 ml-1">followers</span>
              </div>
              <div className="text-center cursor-pointer hover:text-[#5b2cff] transition-colors">
                <span className="font-bold text-lg">{following.length}</span>
                <span className="text-gray-400 ml-1">following</span>
              </div>
            </div>

            {/* Bio */}
            {displayUser?.bio && (
              <p className="text-gray-300 mb-3 whitespace-pre-line">{displayUser.bio}</p>
            )}

            {/* Meta Info */}
            <div className="flex flex-wrap gap-4 text-sm text-gray-400">
              {displayUser?.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" />
                  {displayUser.location}
                </span>
              )}
              {displayUser?.website && (
                <a
                  href={displayUser.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[#5b2cff] hover:underline"
                >
                  <LinkIcon className="w-4 h-4" />
                  {displayUser.website.replace(/^https?:\/\//, '')}
                </a>
              )}
              {displayUser?.created_date && (
                <span className="flex items-center gap-1">
                  <Calendar className="w-4 h-4" />
                  Joined {format(new Date(displayUser.created_date), 'MMMM yyyy')}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="posts" className="mt-8">
          <TabsList className="w-full bg-transparent border-b border-[#1f1f2e] rounded-none p-0 h-auto">
            <TabsTrigger
              value="posts"
              className="flex-1 py-4 rounded-none border-b-2 border-transparent data-[state=active]:border-[#5b2cff] data-[state=active]:bg-transparent"
            >
              <Grid className="w-5 h-5 mr-2" />
              Posts
            </TabsTrigger>
            <TabsTrigger
              value="reels"
              className="flex-1 py-4 rounded-none border-b-2 border-transparent data-[state=active]:border-[#5b2cff] data-[state=active]:bg-transparent"
            >
              <Film className="w-5 h-5 mr-2" />
              Reels
            </TabsTrigger>
            {isOwnProfile && (
              <TabsTrigger
                value="saved"
                className="flex-1 py-4 rounded-none border-b-2 border-transparent data-[state=active]:border-[#5b2cff] data-[state=active]:bg-transparent"
              >
                <Bookmark className="w-5 h-5 mr-2" />
                Saved
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="posts" className="mt-6">
            {regularPosts.length === 0 ? (
              <div className="text-center py-12">
                <Grid className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400">No posts yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 md:gap-3">
                {regularPosts.map((post) => (
                  <motion.div
                    key={post.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="aspect-square relative group cursor-pointer overflow-hidden rounded-lg"
                  >
                    <img
                      src={post.media_urls?.[0] || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'}
                      alt="Post"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6">
                      <span className="flex items-center gap-1 text-white font-semibold">
                        <Heart className="w-5 h-5 fill-white" />
                        {post.likes_count || 0}
                      </span>
                      <span className="flex items-center gap-1 text-white font-semibold">
                        <MessageCircle className="w-5 h-5 fill-white" />
                        {post.comments_count || 0}
                      </span>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reels" className="mt-6">
            {reels.length === 0 ? (
              <div className="text-center py-12">
                <Film className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                <p className="text-gray-400">No reels yet</p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-1 md:gap-3">
                {reels.map((reel) => (
                  <motion.div
                    key={reel.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="aspect-[9/16] relative group cursor-pointer overflow-hidden rounded-lg"
                  >
                    <video
                      src={reel.media_urls?.[0]}
                      className="w-full h-full object-cover"
                      muted
                    />
                    <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors flex items-center justify-center">
                      <Film className="w-8 h-8 text-white opacity-50 group-hover:opacity-100" />
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </TabsContent>

          {isOwnProfile && (
            <TabsContent value="saved" className="mt-6">
              {savedPosts.length === 0 ? (
                <div className="text-center py-12">
                  <Bookmark className="w-16 h-16 mx-auto text-gray-600 mb-4" />
                  <p className="text-gray-400">No saved posts</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-1 md:gap-3">
                  {savedPosts.map((post) => (
                    <motion.div
                      key={post.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="aspect-square relative group cursor-pointer overflow-hidden rounded-lg"
                    >
                      <img
                        src={post.media_urls?.[0] || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'}
                        alt="Saved post"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </motion.div>
                  ))}
                </div>
              )}
            </TabsContent>
          )}
        </Tabs>
      </div>

      {/* Edit Profile Modal */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="bg-[#13131a] border-[#1f1f2e] text-white max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Display Name</Label>
              <Input
                value={editData.display_name || ''}
                onChange={(e) => setEditData({ ...editData, display_name: e.target.value })}
                className="bg-[#1f1f2e] border-[#2f2f3e] mt-1"
              />
            </div>
            <div>
              <Label>Username</Label>
              <Input
                value={editData.username || ''}
                onChange={(e) => setEditData({ ...editData, username: e.target.value })}
                className="bg-[#1f1f2e] border-[#2f2f3e] mt-1"
              />
            </div>
            <div>
              <Label>Bio</Label>
              <Textarea
                value={editData.bio || ''}
                onChange={(e) => setEditData({ ...editData, bio: e.target.value })}
                className="bg-[#1f1f2e] border-[#2f2f3e] mt-1 min-h-[100px]"
              />
            </div>
            <div>
              <Label>Website</Label>
              <Input
                value={editData.website || ''}
                onChange={(e) => setEditData({ ...editData, website: e.target.value })}
                className="bg-[#1f1f2e] border-[#2f2f3e] mt-1"
              />
            </div>
            <div>
              <Label>Location</Label>
              <Input
                value={editData.location || ''}
                onChange={(e) => setEditData({ ...editData, location: e.target.value })}
                className="bg-[#1f1f2e] border-[#2f2f3e] mt-1"
              />
            </div>
            <div className="flex items-center justify-between py-2">
              <Label>Private Account</Label>
              <Switch
                checked={editData.is_private}
                onCheckedChange={(checked) => setEditData({ ...editData, is_private: checked })}
              />
            </div>
            <Button
              onClick={() => updateProfileMutation.mutate(editData)}
              disabled={updateProfileMutation.isPending}
              className="w-full bg-gradient-to-r from-[#5b2cff] to-[#8b0000]"
            >
              {updateProfileMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                'Save Changes'
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}