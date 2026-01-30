import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  MessageCircle,
  Share2,
  Volume2,
  VolumeX,
  Bookmark,
  BadgeCheck,
  MoreHorizontal,
  ChevronUp,
  ChevronDown,
  Loader2,
  Film,
  Play,
  Pause
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

export default function Reels() {
  const [user, setUser] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRefs = useRef({});
  const containerRef = useRef(null);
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

  const { data: reels = [], isLoading } = useQuery({
    queryKey: ['reels'],
    queryFn: async () => {
      const posts = await base44.entities.Post.filter({ is_reel: true }, '-created_date', 50);
      return posts.filter(p => p.media_urls?.length > 0);
    },
    enabled: !!user,
  });

  const [likedReels, setLikedReels] = useState({});
  const [savedReels, setSavedReels] = useState({});

  const likeMutation = useMutation({
    mutationFn: async (reel) => {
      const isLiked = likedReels[reel.id];
      if (isLiked) {
        const likes = await base44.entities.Like.filter({ user_id: user?.id, post_id: reel.id });
        if (likes.length > 0) {
          await base44.entities.Like.delete(likes[0].id);
        }
        await base44.entities.Post.update(reel.id, { likes_count: Math.max(0, (reel.likes_count || 0) - 1) });
      } else {
        await base44.entities.Like.create({ user_id: user?.id, post_id: reel.id, type: 'post' });
        await base44.entities.Post.update(reel.id, { likes_count: (reel.likes_count || 0) + 1 });
      }
    },
    onMutate: (reel) => {
      setLikedReels(prev => ({ ...prev, [reel.id]: !prev[reel.id] }));
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (reel) => {
      const isSaved = savedReels[reel.id];
      if (isSaved) {
        const saved = await base44.entities.SavedPost.filter({ user_id: user?.id, post_id: reel.id });
        if (saved.length > 0) {
          await base44.entities.SavedPost.delete(saved[0].id);
        }
      } else {
        await base44.entities.SavedPost.create({ user_id: user?.id, post_id: reel.id });
      }
    },
    onMutate: (reel) => {
      setSavedReels(prev => ({ ...prev, [reel.id]: !prev[reel.id] }));
    },
  });

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const scrollTop = containerRef.current.scrollTop;
      const height = containerRef.current.clientHeight;
      const newIndex = Math.round(scrollTop / height);
      
      if (newIndex !== currentIndex) {
        setCurrentIndex(newIndex);
        // Pause previous video
        Object.values(videoRefs.current).forEach(video => {
          if (video) video.pause();
        });
        // Play current video
        if (videoRefs.current[newIndex]) {
          videoRefs.current[newIndex].play();
        }
      }
    };

    containerRef.current?.addEventListener('scroll', handleScroll);
    return () => containerRef.current?.removeEventListener('scroll', handleScroll);
  }, [currentIndex]);

  const navigateReel = (direction) => {
    const newIndex = direction === 'up' 
      ? Math.max(0, currentIndex - 1)
      : Math.min(reels.length - 1, currentIndex + 1);
    
    containerRef.current?.scrollTo({
      top: newIndex * containerRef.current.clientHeight,
      behavior: 'smooth'
    });
  };

  const togglePlayPause = (idx) => {
    const video = videoRefs.current[idx];
    if (video) {
      if (video.paused) {
        video.play();
        setIsPlaying(true);
      } else {
        video.pause();
        setIsPlaying(false);
      }
    }
  };

  if (!user || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  if (reels.length === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <div className="text-center">
          <Film className="w-16 h-16 mx-auto text-gray-600 mb-4" />
          <h2 className="text-xl font-semibold mb-2">No Reels Yet</h2>
          <p className="text-gray-400">Be the first to share a reel!</p>
          <Link to={createPageUrl('CreatePost')}>
            <Button className="mt-4 bg-gradient-to-r from-[#5b2cff] to-[#8b0000]">
              Create Reel
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-black overflow-hidden">
      {/* Reels Container */}
      <div
        ref={containerRef}
        className="h-full w-full overflow-y-scroll snap-y snap-mandatory scrollbar-hide"
        style={{ scrollSnapType: 'y mandatory' }}
      >
        {reels.map((reel, idx) => (
          <div
            key={reel.id}
            className="h-full w-full snap-start relative flex items-center justify-center"
            style={{ scrollSnapAlign: 'start' }}
          >
            {/* Video */}
            <div 
              className="relative w-full h-full md:w-auto md:h-full md:aspect-[9/16] max-w-lg mx-auto"
              onClick={() => togglePlayPause(idx)}
            >
              <video
                ref={(el) => videoRefs.current[idx] = el}
                src={reel.media_urls?.[0]}
                className="w-full h-full object-cover"
                loop
                muted={isMuted}
                playsInline
                autoPlay={idx === 0}
              />

              {/* Gradient Overlay */}
              <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/60 pointer-events-none" />

              {/* Play/Pause Indicator */}
              <AnimatePresence>
                {!isPlaying && idx === currentIndex && (
                  <motion.div
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0, opacity: 0 }}
                    className="absolute inset-0 flex items-center justify-center pointer-events-none"
                  >
                    <div className="w-20 h-20 rounded-full bg-black/50 flex items-center justify-center">
                      <Play className="w-10 h-10 text-white ml-1" />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* User Info */}
              <div className="absolute bottom-20 left-4 right-16 z-10">
                <Link
                  to={createPageUrl(`Profile?userId=${reel.author_id}`)}
                  className="flex items-center gap-3 mb-3"
                >
                  <img
                    src={reel.author_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${reel.author_username}`}
                    alt={reel.author_username}
                    className="w-10 h-10 rounded-full border-2 border-white"
                  />
                  <div>
                    <div className="flex items-center gap-1">
                      <span className="font-semibold text-white">{reel.author_username}</span>
                      {reel.author_verified && (
                        <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff]" />
                      )}
                    </div>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="ml-2 border-white/50 bg-transparent text-white hover:bg-white/20"
                  >
                    Follow
                  </Button>
                </Link>
                
                {reel.content && (
                  <p className="text-white text-sm line-clamp-2">
                    {reel.content}
                  </p>
                )}

                {/* Hashtags */}
                {reel.hashtags?.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {reel.hashtags.slice(0, 3).map((tag) => (
                      <span key={tag} className="text-xs text-[#5b2cff]">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Right Actions */}
              <div className="absolute right-3 bottom-32 flex flex-col items-center gap-6 z-10">
                {/* Like */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    likeMutation.mutate(reel);
                  }}
                  className="flex flex-col items-center gap-1"
                >
                  <div className={cn(
                    "p-3 rounded-full transition-all",
                    likedReels[reel.id] ? "bg-[#8b0000]" : "bg-black/50"
                  )}>
                    <Heart className={cn(
                      "w-7 h-7",
                      likedReels[reel.id] ? "fill-white text-white" : "text-white"
                    )} />
                  </div>
                  <span className="text-xs text-white font-medium">
                    {(reel.likes_count || 0) + (likedReels[reel.id] ? 1 : 0)}
                  </span>
                </button>

                {/* Comment */}
                <button className="flex flex-col items-center gap-1">
                  <div className="p-3 rounded-full bg-black/50">
                    <MessageCircle className="w-7 h-7 text-white" />
                  </div>
                  <span className="text-xs text-white font-medium">
                    {reel.comments_count || 0}
                  </span>
                </button>

                {/* Share */}
                <button className="flex flex-col items-center gap-1">
                  <div className="p-3 rounded-full bg-black/50">
                    <Share2 className="w-6 h-6 text-white" />
                  </div>
                  <span className="text-xs text-white font-medium">Share</span>
                </button>

                {/* Save */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    saveMutation.mutate(reel);
                  }}
                >
                  <div className={cn(
                    "p-3 rounded-full transition-all",
                    savedReels[reel.id] ? "bg-[#d4af37]" : "bg-black/50"
                  )}>
                    <Bookmark className={cn(
                      "w-6 h-6",
                      savedReels[reel.id] ? "fill-white text-white" : "text-white"
                    )} />
                  </div>
                </button>

                {/* Mute Toggle */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsMuted(!isMuted);
                  }}
                >
                  <div className="p-3 rounded-full bg-black/50">
                    {isMuted ? (
                      <VolumeX className="w-6 h-6 text-white" />
                    ) : (
                      <Volume2 className="w-6 h-6 text-white" />
                    )}
                  </div>
                </button>
              </div>

              {/* Progress Bar */}
              <div className="absolute bottom-0 left-0 right-0 h-1 bg-white/20">
                <div className="h-full bg-gradient-to-r from-[#5b2cff] to-[#8b0000] animate-pulse" style={{ width: '50%' }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Navigation Arrows - Desktop */}
      <div className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 flex-col gap-2 z-20">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigateReel('up')}
          disabled={currentIndex === 0}
          className="bg-black/50 hover:bg-black/70 text-white disabled:opacity-30"
        >
          <ChevronUp className="w-6 h-6" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigateReel('down')}
          disabled={currentIndex === reels.length - 1}
          className="bg-black/50 hover:bg-black/70 text-white disabled:opacity-30"
        >
          <ChevronDown className="w-6 h-6" />
        </Button>
      </div>

      {/* Reel Counter */}
      <div className="absolute top-4 right-4 px-3 py-1.5 rounded-full bg-black/50 text-sm font-medium z-20">
        {currentIndex + 1} / {reels.length}
      </div>

      <style>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}