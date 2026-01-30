import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { motion } from 'framer-motion';
import {
  X,
  Image,
  Video,
  Type,
  Loader2,
  Upload,
  Sparkles,
  Camera
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

export default function CreateStory() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState('image');
  const [caption, setCaption] = useState('');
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
    const file = e.target.files[0];
    if (!file) return;

    setIsUploading(true);
    const isVideo = file.type.startsWith('video');
    setMediaType(isVideo ? 'video' : 'image');

    // Preview
    const reader = new FileReader();
    reader.onload = (ev) => {
      setMediaPreview(ev.target.result);
    };
    reader.readAsDataURL(file);

    // Upload
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    setMediaFile(file_url);
    setIsUploading(false);
  };

  const handlePost = async () => {
    if (!mediaFile) return;

    setIsPosting(true);

    // Calculate expiry (24 hours from now)
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 24);

    await base44.entities.Story.create({
      author_id: user.id,
      author_username: user.username || user.email?.split('@')[0],
      author_avatar: user.avatar_url,
      author_verified: user.is_verified || false,
      media_url: mediaFile,
      media_type: mediaType,
      caption,
      views_count: 0,
      viewers: [],
      expires_at: expiresAt.toISOString(),
    });

    setIsPosting(false);
    navigate(createPageUrl('Home'));
  };

  return (
    <div className="min-h-screen bg-black">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 h-16 bg-black/80 backdrop-blur-xl z-50 flex items-center justify-between px-4">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => navigate(-1)}
          className="text-white"
        >
          <X className="w-6 h-6" />
        </Button>
        <h1 className="font-semibold">Add to Story</h1>
        <Button
          onClick={handlePost}
          disabled={!mediaFile || isPosting}
          className="bg-gradient-to-r from-[#5b2cff] to-[#8b0000]"
        >
          {isPosting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Share
            </>
          )}
        </Button>
      </div>

      <div className="pt-16 pb-24 px-4 flex flex-col items-center justify-center min-h-screen">
        {!mediaPreview ? (
          /* Upload Area */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm aspect-[9/16] rounded-3xl border-2 border-dashed border-[#5b2cff]/50 flex flex-col items-center justify-center bg-[#13131a] cursor-pointer hover:border-[#5b2cff] transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileSelect}
              accept="image/*,video/*"
              className="hidden"
            />
            
            {isUploading ? (
              <div className="text-center">
                <Loader2 className="w-12 h-12 animate-spin text-[#5b2cff] mx-auto" />
                <p className="mt-4 text-gray-400">Uploading...</p>
              </div>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#5b2cff] to-[#8b0000] flex items-center justify-center mb-6">
                  <Camera className="w-10 h-10 text-white" />
                </div>
                <p className="text-lg font-medium mb-2">Add to your story</p>
                <p className="text-gray-500 text-sm text-center px-4">
                  Share a photo or video that disappears in 24 hours
                </p>
                <div className="flex gap-4 mt-6">
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 rounded-full bg-[#1f1f2e]">
                      <Image className="w-6 h-6 text-[#5b2cff]" />
                    </div>
                    <span className="text-xs text-gray-400">Photo</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="p-3 rounded-full bg-[#1f1f2e]">
                      <Video className="w-6 h-6 text-[#8b0000]" />
                    </div>
                    <span className="text-xs text-gray-400">Video</span>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        ) : (
          /* Preview */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-sm aspect-[9/16] rounded-3xl overflow-hidden relative bg-black"
          >
            {mediaType === 'video' ? (
              <video
                src={mediaPreview}
                className="w-full h-full object-cover"
                autoPlay
                loop
                muted
                playsInline
              />
            ) : (
              <img
                src={mediaPreview}
                alt="Story preview"
                className="w-full h-full object-cover"
              />
            )}

            {/* Caption Input */}
            <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent">
              <Input
                placeholder="Add a caption..."
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
              />
            </div>

            {/* Change Media Button */}
            <button
              onClick={() => {
                setMediaPreview(null);
                setMediaFile(null);
              }}
              className="absolute top-4 right-4 p-2 rounded-full bg-black/50 hover:bg-black/70"
            >
              <X className="w-5 h-5 text-white" />
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
}