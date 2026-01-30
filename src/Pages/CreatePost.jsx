import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Image,
  Video,
  X,
  Loader2,
  Upload,
  Hash,
  AtSign,
  MapPin,
  Smile,
  Globe,
  Users,
  Lock,
  Film,
  Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';

export default function CreatePost() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [content, setContent] = useState('');
  const [mediaFiles, setMediaFiles] = useState([]);
  const [mediaPreview, setMediaPreview] = useState([]);
  const [isReel, setIsReel] = useState(false);
  const [visibility, setVisibility] = useState('public');
  const [isUploading, setIsUploading] = useState(false);
  const [isPosting, setIsPosting] = useState(false);
  const fileInputRef = useRef(null);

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

  const handleFileSelect = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    
    const previews = [];
    const uploadedUrls = [];

    for (const file of files) {
      // Create preview
      const reader = new FileReader();
      reader.onload = (ev) => {
        previews.push({
          url: ev.target.result,
          type: file.type.startsWith('video') ? 'video' : 'image'
        });
        setMediaPreview([...previews]);
      };
      reader.readAsDataURL(file);

      // Upload file
      const { file_url } = await base44.integrations.Core.UploadFile({ file });
      uploadedUrls.push(file_url);
    }

    setMediaFiles(uploadedUrls);
    setIsUploading(false);
  };

  const removeMedia = (index) => {
    setMediaPreview(prev => prev.filter((_, i) => i !== index));
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  const extractHashtags = (text) => {
    const matches = text.match(/#[\w]+/g);
    return matches ? matches.map(tag => tag.substring(1)) : [];
  };

  const extractMentions = (text) => {
    const matches = text.match(/@[\w]+/g);
    return matches ? matches.map(mention => mention.substring(1)) : [];
  };

  const handlePost = async () => {
    if (!content.trim() && mediaFiles.length === 0) return;

    setIsPosting(true);

    const hashtags = extractHashtags(content);
    const mentions = extractMentions(content);
    const mediaType = mediaPreview[0]?.type || 'text';

    await base44.entities.Post.create({
      author_id: user.id,
      author_name: user.display_name || user.full_name,
      author_username: user.username || user.email?.split('@')[0],
      author_avatar: user.avatar_url,
      author_verified: user.is_verified || false,
      content,
      media_urls: mediaFiles,
      media_type: mediaType,
      hashtags,
      mentions,
      is_reel: isReel,
      visibility,
      likes_count: 0,
      comments_count: 0,
      shares_count: 0,
      saves_count: 0,
    });

    // Create notifications for mentions
    for (const username of mentions) {
      const mentionedUsers = await base44.entities.User.filter({ username });
      if (mentionedUsers.length > 0) {
        await base44.entities.Notification.create({
          user_id: mentionedUsers[0].id,
          type: 'mention',
          from_user_id: user.id,
          from_username: user.username,
          from_avatar: user.avatar_url,
          message: `${user.username || 'Someone'} mentioned you in a post`
        });
      }
    }

    setIsPosting(false);
    navigate(createPageUrl('Home'));
  };

  const visibilityIcons = {
    public: Globe,
    followers: Users,
    private: Lock,
  };

  const VisibilityIcon = visibilityIcons[visibility];

  return (
    <div className="min-h-screen bg-[#0b0b0f] p-4">
      <div className="max-w-2xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-br from-[#13131a] to-[#0b0b0f] border border-[#1f1f2e] rounded-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-[#1f1f2e]">
            <Button
              variant="ghost"
              onClick={() => navigate(-1)}
              className="text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </Button>
            <h1 className="text-lg font-semibold">Create Post</h1>
            <Button
              onClick={handlePost}
              disabled={isPosting || (!content.trim() && mediaFiles.length === 0)}
              className="bg-gradient-to-r from-[#5b2cff] to-[#8b0000] hover:opacity-90"
            >
              {isPosting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-2" />
                  Post
                </>
              )}
            </Button>
          </div>

          <div className="p-4 space-y-4">
            {/* User Info */}
            <div className="flex items-center gap-3">
              <img
                src={user?.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username}`}
                alt={user?.username}
                className="w-12 h-12 rounded-full border-2 border-[#5b2cff]"
              />
              <div>
                <p className="font-semibold">{user?.display_name || user?.full_name}</p>
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <VisibilityIcon className="w-4 h-4" />
                  <Select value={visibility} onValueChange={setVisibility}>
                    <SelectTrigger className="h-6 bg-transparent border-none p-0 w-auto">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#1f1f2e] border-[#2f2f3e]">
                      <SelectItem value="public">Public</SelectItem>
                      <SelectItem value="followers">Followers</SelectItem>
                      <SelectItem value="private">Only Me</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Content */}
            <Textarea
              placeholder="What's on your mind? Use #hashtags and @mentions"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              className="min-h-[150px] bg-transparent border-none resize-none text-lg placeholder:text-gray-600 focus-visible:ring-0"
            />

            {/* Media Preview */}
            <AnimatePresence>
              {mediaPreview.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="grid grid-cols-2 gap-2"
                >
                  {mediaPreview.map((media, idx) => (
                    <div key={idx} className="relative aspect-square rounded-xl overflow-hidden">
                      {media.type === 'video' ? (
                        <video
                          src={media.url}
                          className="w-full h-full object-cover"
                          controls
                        />
                      ) : (
                        <img
                          src={media.url}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      )}
                      <button
                        onClick={() => removeMedia(idx)}
                        className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-black transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Upload Loading */}
            {isUploading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
                <span className="ml-3 text-gray-400">Uploading media...</span>
              </div>
            )}

            {/* Reel Toggle */}
            {mediaPreview.some(m => m.type === 'video') && (
              <div className="flex items-center justify-between p-4 rounded-xl bg-[#1f1f2e]/50">
                <div className="flex items-center gap-3">
                  <Film className="w-5 h-5 text-[#5b2cff]" />
                  <div>
                    <p className="font-medium">Post as Reel</p>
                    <p className="text-sm text-gray-400">Short video for the Reels feed</p>
                  </div>
                </div>
                <Switch
                  checked={isReel}
                  onCheckedChange={setIsReel}
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center gap-2 pt-4 border-t border-[#1f1f2e]">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileSelect}
                accept="image/*,video/*"
                multiple
                className="hidden"
              />
              <Button
                variant="ghost"
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="text-gray-400 hover:text-[#5b2cff]"
              >
                <Image className="w-5 h-5 mr-2" />
                Photo
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  fileInputRef.current.accept = 'video/*';
                  fileInputRef.current?.click();
                }}
                disabled={isUploading}
                className="text-gray-400 hover:text-[#8b0000]"
              >
                <Video className="w-5 h-5 mr-2" />
                Video
              </Button>
              <Button
                variant="ghost"
                onClick={() => setContent(prev => prev + ' #')}
                className="text-gray-400 hover:text-[#d4af37]"
              >
                <Hash className="w-5 h-5" />
              </Button>
              <Button
                variant="ghost"
                onClick={() => setContent(prev => prev + ' @')}
                className="text-gray-400 hover:text-[#5b2cff]"
              >
                <AtSign className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}