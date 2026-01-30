import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  MoreHorizontal,
  BadgeCheck,
  Play,
  Volume2,
  VolumeX,
  Send
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function PostCard({ post, currentUser, onDelete }) {
  const [isLiked, setIsLiked] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [comment, setComment] = useState('');
  const [likesCount, setLikesCount] = useState(post.likes_count || 0);
  const [isMuted, setIsMuted] = useState(true);
  const [showHeart, setShowHeart] = useState(false);
  const queryClient = useQueryClient();

  const likeMutation = useMutation({
    mutationFn: async () => {
      if (isLiked) {
        const likes = await base44.entities.Like.filter({ user_id: currentUser?.id, post_id: post.id });
        if (likes.length > 0) {
          await base44.entities.Like.delete(likes[0].id);
        }
        await base44.entities.Post.update(post.id, { likes_count: Math.max(0, likesCount - 1) });
      } else {
        await base44.entities.Like.create({ user_id: currentUser?.id, post_id: post.id, type: 'post' });
        await base44.entities.Post.update(post.id, { likes_count: likesCount + 1 });
        
        // Create notification
        if (post.author_id !== currentUser?.id) {
          await base44.entities.Notification.create({
            user_id: post.author_id,
            type: 'like',
            from_user_id: currentUser?.id,
            from_username: currentUser?.username,
            from_avatar: currentUser?.avatar_url,
            post_id: post.id,
            message: `${currentUser?.username || 'Someone'} liked your post`
          });
        }
      }
    },
    onMutate: () => {
      setIsLiked(!isLiked);
      setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
      if (!isLiked) {
        setShowHeart(true);
        setTimeout(() => setShowHeart(false), 1000);
      }
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (isSaved) {
        const saved = await base44.entities.SavedPost.filter({ user_id: currentUser?.id, post_id: post.id });
        if (saved.length > 0) {
          await base44.entities.SavedPost.delete(saved[0].id);
        }
      } else {
        await base44.entities.SavedPost.create({ user_id: currentUser?.id, post_id: post.id });
      }
    },
    onMutate: () => setIsSaved(!isSaved),
  });

  const commentMutation = useMutation({
    mutationFn: async () => {
      await base44.entities.Comment.create({
        post_id: post.id,
        author_id: currentUser?.id,
        author_username: currentUser?.username,
        author_avatar: currentUser?.avatar_url,
        author_verified: currentUser?.is_verified,
        content: comment,
      });
      await base44.entities.Post.update(post.id, { comments_count: (post.comments_count || 0) + 1 });
      
      if (post.author_id !== currentUser?.id) {
        await base44.entities.Notification.create({
          user_id: post.author_id,
          type: 'comment',
          from_user_id: currentUser?.id,
          from_username: currentUser?.username,
          from_avatar: currentUser?.avatar_url,
          post_id: post.id,
          message: `${currentUser?.username || 'Someone'} commented: "${comment.substring(0, 50)}..."`
        });
      }
    },
    onSuccess: () => {
      setComment('');
      queryClient.invalidateQueries(['comments', post.id]);
    },
  });

  const handleDoubleClick = () => {
    if (!isLiked) {
      likeMutation.mutate();
    }
  };

  const renderContent = () => {
    const text = post.content || '';
    const words = text.split(' ');
    
    return words.map((word, idx) => {
      if (word.startsWith('#')) {
        return (
          <Link
            key={idx}
            to={createPageUrl(`Search?q=${encodeURIComponent(word)}`)}
            className="text-[#5b2cff] hover:underline"
          >
            {word}{' '}
          </Link>
        );
      }
      if (word.startsWith('@')) {
        return (
          <Link
            key={idx}
            to={createPageUrl(`Profile?username=${word.substring(1)}`)}
            className="text-[#d4af37] hover:underline"
          >
            {word}{' '}
          </Link>
        );
      }
      return word + ' ';
    });
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-gradient-to-br from-[#13131a] to-[#0b0b0f] border border-[#1f1f2e] rounded-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4">
        <Link
          to={createPageUrl(`Profile?userId=${post.author_id}`)}
          className="flex items-center gap-3"
        >
          <div className="relative">
            <img
              src={post.author_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.author_username}`}
              alt={post.author_username}
              className="w-10 h-10 rounded-full border-2 border-[#5b2cff]"
            />
            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-[#0b0b0f]" />
          </div>
          <div>
            <div className="flex items-center gap-1">
              <span className="font-semibold hover:underline">{post.author_name || post.author_username}</span>
              {post.author_verified && (
                <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff]" />
              )}
            </div>
            <p className="text-xs text-gray-500">
              {post.created_date ? formatDistanceToNow(new Date(post.created_date), { addSuffix: true }) : 'Just now'}
            </p>
          </div>
        </Link>
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
              <MoreHorizontal className="w-5 h-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-[#1f1f2e] border-[#2f2f3e] text-white">
            {currentUser?.id === post.author_id && (
              <DropdownMenuItem onClick={() => onDelete?.(post.id)} className="text-[#8b0000] focus:text-[#8b0000]">
                Delete Post
              </DropdownMenuItem>
            )}
            <DropdownMenuItem>Report Post</DropdownMenuItem>
            <DropdownMenuItem>Copy Link</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Media */}
      {post.media_urls?.length > 0 && (
        <div
          className="relative aspect-square bg-black cursor-pointer"
          onDoubleClick={handleDoubleClick}
        >
          {post.media_type === 'video' ? (
            <div className="relative w-full h-full">
              <video
                src={post.media_urls[0]}
                className="w-full h-full object-cover"
                loop
                muted={isMuted}
                autoPlay
                playsInline
              />
              <button
                onClick={() => setIsMuted(!isMuted)}
                className="absolute bottom-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/70 transition-colors"
              >
                {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </button>
            </div>
          ) : (
            <img
              src={post.media_urls[0]}
              alt="Post content"
              className="w-full h-full object-cover"
            />
          )}
          
          <AnimatePresence>
            {showHeart && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                <Heart className="w-24 h-24 text-[#8b0000] fill-[#8b0000]" />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Actions */}
      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              onClick={() => likeMutation.mutate()}
              className="group"
            >
              <Heart
                className={cn(
                  "w-7 h-7 transition-all group-hover:scale-110",
                  isLiked ? "text-[#8b0000] fill-[#8b0000]" : "text-white"
                )}
              />
            </button>
            <button onClick={() => setShowComments(!showComments)} className="group">
              <MessageCircle className="w-7 h-7 transition-all group-hover:scale-110 group-hover:text-[#5b2cff]" />
            </button>
            <button className="group">
              <Share2 className="w-6 h-6 transition-all group-hover:scale-110 group-hover:text-[#d4af37]" />
            </button>
          </div>
          <button onClick={() => saveMutation.mutate()} className="group">
            <Bookmark
              className={cn(
                "w-7 h-7 transition-all group-hover:scale-110",
                isSaved ? "text-[#d4af37] fill-[#d4af37]" : "text-white"
              )}
            />
          </button>
        </div>

        {/* Likes count */}
        <p className="font-semibold">{likesCount.toLocaleString()} likes</p>

        {/* Caption */}
        {post.content && (
          <p className="text-sm">
            <Link
              to={createPageUrl(`Profile?userId=${post.author_id}`)}
              className="font-semibold hover:underline mr-2"
            >
              {post.author_username}
            </Link>
            {renderContent()}
          </p>
        )}

        {/* Comments preview */}
        {post.comments_count > 0 && (
          <button
            onClick={() => setShowComments(!showComments)}
            className="text-sm text-gray-500 hover:text-gray-400"
          >
            View all {post.comments_count} comments
          </button>
        )}

        {/* Add comment */}
        <div className="flex items-center gap-2 pt-2 border-t border-[#1f1f2e]">
          <Input
            placeholder="Add a comment..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="flex-1 bg-transparent border-none focus-visible:ring-0 px-0 placeholder:text-gray-600"
          />
          {comment && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => commentMutation.mutate()}
              disabled={commentMutation.isPending}
              className="text-[#5b2cff] hover:text-[#5b2cff]/80"
            >
              <Send className="w-5 h-5" />
            </Button>
          )}
        </div>
      </div>
    </motion.article>
  );
}