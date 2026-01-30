import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  ChevronLeft,
  ChevronRight,
  Heart,
  Send,
  Pause,
  Play,
  Volume2,
  VolumeX,
  BadgeCheck,
  Loader2,
  Eye
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

export default function ViewStory() {
  const navigate = useNavigate();
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const authorId = urlParams.get('userId');

  const [user, setUser] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [reply, setReply] = useState('');
  const progressInterval = useRef(null);
  const videoRef = useRef(null);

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

  const { data: stories = [], isLoading } = useQuery({
    queryKey: ['user-stories', authorId],
    queryFn: async () => {
      const allStories = await base44.entities.Story.filter({ author_id: authorId }, '-created_date', 20);
      const now = new Date();
      return allStories.filter(story => {
        const createdAt = new Date(story.created_date);
        const hoursDiff = (now - createdAt) / (1000 * 60 * 60);
        return hoursDiff < 24;
      });
    },
    enabled: !!user && !!authorId,
  });

  const viewMutation = useMutation({
    mutationFn: async (storyId) => {
      const story = stories.find(s => s.id === storyId);
      if (story && !story.viewers?.includes(user?.id)) {
        await base44.entities.Story.update(storyId, {
          views_count: (story.views_count || 0) + 1,
          viewers: [...(story.viewers || []), user?.id]
        });
      }
    },
  });

  const currentStory = stories[currentIndex];

  // Progress timer
  useEffect(() => {
    if (isPaused || !currentStory) return;

    setProgress(0);
    const duration = currentStory.media_type === 'video' ? 15000 : 5000;
    const increment = 100 / (duration / 100);

    progressInterval.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          nextStory();
          return 0;
        }
        return prev + increment;
      });
    }, 100);

    return () => clearInterval(progressInterval.current);
  }, [currentIndex, isPaused, currentStory]);

  // Mark as viewed
  useEffect(() => {
    if (currentStory && user) {
      viewMutation.mutate(currentStory.id);
    }
  }, [currentIndex, currentStory, user]);

  const nextStory = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex(prev => prev + 1);
    } else {
      navigate(-1);
    }
  };

  const prevStory = () => {
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1);
    }
  };

  const handleTouchStart = (e) => {
    const x = e.touches[0].clientX;
    const width = window.innerWidth;
    if (x < width / 3) {
      prevStory();
    } else if (x > (width * 2) / 3) {
      nextStory();
    } else {
      setIsPaused(true);
    }
  };

  const handleTouchEnd = () => {
    setIsPaused(false);
  };

  if (!user || isLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  if (stories.length === 0) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-400">No stories available</p>
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mt-4 text-[#5b2cff]"
          >
            Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div
        className="relative w-full h-screen max-w-lg mx-auto"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {/* Progress Bars */}
        <div className="absolute top-0 left-0 right-0 z-20 flex gap-1 p-2">
          {stories.map((_, idx) => (
            <div
              key={idx}
              className="flex-1 h-0.5 rounded-full bg-white/30 overflow-hidden"
            >
              <motion.div
                className="h-full bg-white"
                style={{
                  width: idx < currentIndex ? '100%' : idx === currentIndex ? `${progress}%` : '0%'
                }}
              />
            </div>
          ))}
        </div>

        {/* Header */}
        <div className="absolute top-6 left-0 right-0 z-20 flex items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <img
              src={currentStory?.author_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentStory?.author_username}`}
              alt={currentStory?.author_username}
              className="w-10 h-10 rounded-full border-2 border-white"
            />
            <div>
              <div className="flex items-center gap-1">
                <span className="font-semibold text-white">{currentStory?.author_username}</span>
                {currentStory?.author_verified && (
                  <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff]" />
                )}
              </div>
              <span className="text-xs text-white/70">
                {currentStory?.created_date && formatDistanceToNow(new Date(currentStory.created_date), { addSuffix: true })}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsPaused(!isPaused)}
              className="text-white hover:bg-white/20"
            >
              {isPaused ? <Play className="w-5 h-5" /> : <Pause className="w-5 h-5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsMuted(!isMuted)}
              className="text-white hover:bg-white/20"
            >
              {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(-1)}
              className="text-white hover:bg-white/20"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        </div>

        {/* Story Content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="w-full h-full"
          >
            {currentStory?.media_type === 'video' ? (
              <video
                ref={videoRef}
                src={currentStory.media_url}
                className="w-full h-full object-cover"
                autoPlay
                loop
                muted={isMuted}
                playsInline
              />
            ) : (
              <img
                src={currentStory?.media_url}
                alt="Story"
                className="w-full h-full object-cover"
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Gradient Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/50 pointer-events-none" />

        {/* Caption */}
        {currentStory?.caption && (
          <div className="absolute bottom-24 left-4 right-4 z-10">
            <p className="text-white text-center">{currentStory.caption}</p>
          </div>
        )}

        {/* Views Count (for own stories) */}
        {currentStory?.author_id === user?.id && (
          <div className="absolute bottom-24 left-4 flex items-center gap-2 text-white/70">
            <Eye className="w-4 h-4" />
            <span className="text-sm">{currentStory.views_count || 0} views</span>
          </div>
        )}

        {/* Reply */}
        {currentStory?.author_id !== user?.id && (
          <div className="absolute bottom-6 left-4 right-4 z-20">
            <div className="flex items-center gap-2">
              <Input
                placeholder="Send a reply..."
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                onFocus={() => setIsPaused(true)}
                onBlur={() => setIsPaused(false)}
                className="flex-1 bg-white/10 border-white/20 text-white placeholder:text-white/60"
              />
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
              >
                <Heart className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-white hover:bg-white/20"
              >
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </div>
        )}

        {/* Navigation Arrows - Desktop */}
        <div className="hidden md:flex absolute inset-y-0 left-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={prevStory}
            disabled={currentIndex === 0}
            className="ml-2 text-white hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronLeft className="w-8 h-8" />
          </Button>
        </div>
        <div className="hidden md:flex absolute inset-y-0 right-0 items-center">
          <Button
            variant="ghost"
            size="icon"
            onClick={nextStory}
            disabled={currentIndex === stories.length - 1}
            className="mr-2 text-white hover:bg-white/20 disabled:opacity-30"
          >
            <ChevronRight className="w-8 h-8" />
          </Button>
        </div>
      </div>
    </div>
  );
}