import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion, AnimatePresence } from 'framer-motion';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Search,
  Send,
  Image,
  Smile,
  MoreVertical,
  Phone,
  Video,
  ArrowLeft,
  Check,
  CheckCheck,
  BadgeCheck,
  Loader2,
  MessageCircle,
  PlusCircle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';

export default function Messages() {
  const location = useLocation();
  const urlParams = new URLSearchParams(location.search);
  const targetUserId = urlParams.get('userId');

  const [user, setUser] = useState(null);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const messagesEndRef = useRef(null);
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

  const { data: conversations = [], isLoading: convsLoading } = useQuery({
    queryKey: ['conversations', user?.id],
    queryFn: async () => {
      const allConvs = await base44.entities.Conversation.list('-updated_date', 50);
      return allConvs.filter(c => c.participant_ids?.includes(user?.id));
    },
    enabled: !!user,
  });

  const { data: messages = [], isLoading: msgsLoading, refetch: refetchMessages } = useQuery({
    queryKey: ['messages', selectedConversation?.id],
    queryFn: () => base44.entities.Message.filter(
      { conversation_id: selectedConversation?.id },
      'created_date',
      100
    ),
    enabled: !!selectedConversation,
    refetchInterval: 3000,
  });

  const { data: users = [] } = useQuery({
    queryKey: ['all-users'],
    queryFn: () => base44.entities.User.list(),
    enabled: !!user,
  });

  // Handle direct message from profile
  useEffect(() => {
    if (targetUserId && user && users.length > 0) {
      const targetUser = users.find(u => u.id === targetUserId);
      if (targetUser) {
        const existingConv = conversations.find(c =>
          c.participant_ids?.includes(user.id) && c.participant_ids?.includes(targetUserId)
        );
        if (existingConv) {
          setSelectedConversation(existingConv);
        } else {
          // Create new conversation
          createNewConversation(targetUser);
        }
      }
    }
  }, [targetUserId, user, users, conversations]);

  const createNewConversation = async (otherUser) => {
    const newConv = await base44.entities.Conversation.create({
      participant_ids: [user.id, otherUser.id],
      participant_usernames: [
        user.username || user.email?.split('@')[0],
        otherUser.username || otherUser.email?.split('@')[0]
      ],
      participant_avatars: [
        user.avatar_url,
        otherUser.avatar_url
      ],
      last_message: '',
      last_message_time: new Date().toISOString(),
      unread_count: {}
    });
    setSelectedConversation(newConv);
    queryClient.invalidateQueries(['conversations']);
  };

  const sendMessageMutation = useMutation({
    mutationFn: async () => {
      const otherUserId = selectedConversation.participant_ids?.find(id => id !== user.id);
      
      await base44.entities.Message.create({
        conversation_id: selectedConversation.id,
        sender_id: user.id,
        sender_username: user.username || user.email?.split('@')[0],
        sender_avatar: user.avatar_url,
        recipient_id: otherUserId,
        content: newMessage,
        media_type: 'text',
        is_read: false,
        is_delivered: true
      });

      await base44.entities.Conversation.update(selectedConversation.id, {
        last_message: newMessage,
        last_message_time: new Date().toISOString()
      });

      // Create notification
      await base44.entities.Notification.create({
        user_id: otherUserId,
        type: 'message',
        from_user_id: user.id,
        from_username: user.username,
        from_avatar: user.avatar_url,
        message: `New message: "${newMessage.substring(0, 50)}..."`
      });
    },
    onSuccess: () => {
      setNewMessage('');
      refetchMessages();
      queryClient.invalidateQueries(['conversations']);
    },
  });

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getOtherParticipant = (conv) => {
    const idx = conv.participant_ids?.indexOf(user?.id) === 0 ? 1 : 0;
    return {
      id: conv.participant_ids?.[idx],
      username: conv.participant_usernames?.[idx],
      avatar: conv.participant_avatars?.[idx]
    };
  };

  const filteredConversations = searchQuery
    ? conversations.filter(c => {
        const other = getOtherParticipant(c);
        return other.username?.toLowerCase().includes(searchQuery.toLowerCase());
      })
    : conversations;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  return (
    <div className="h-screen bg-[#0b0b0f] flex">
      {/* Conversations List */}
      <div className={cn(
        "w-full md:w-80 lg:w-96 border-r border-[#1f1f2e] flex flex-col",
        selectedConversation && "hidden md:flex"
      )}>
        {/* Header */}
        <div className="p-4 border-b border-[#1f1f2e]">
          <h1 className="text-xl font-bold mb-4">Messages</h1>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <Input
              placeholder="Search conversations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-[#13131a] border-[#1f1f2e] rounded-xl"
            />
          </div>
        </div>

        {/* Conversations */}
        <ScrollArea className="flex-1">
          {convsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-[#5b2cff]" />
            </div>
          ) : filteredConversations.length === 0 ? (
            <div className="text-center py-12">
              <MessageCircle className="w-12 h-12 mx-auto text-gray-600 mb-3" />
              <p className="text-gray-400">No conversations yet</p>
            </div>
          ) : (
            <div className="p-2">
              {filteredConversations.map((conv) => {
                const other = getOtherParticipant(conv);
                const isSelected = selectedConversation?.id === conv.id;
                
                return (
                  <button
                    key={conv.id}
                    onClick={() => setSelectedConversation(conv)}
                    className={cn(
                      "w-full flex items-center gap-3 p-3 rounded-xl transition-all",
                      isSelected
                        ? "bg-gradient-to-r from-[#5b2cff]/20 to-[#8b0000]/20 border border-[#5b2cff]/30"
                        : "hover:bg-[#1f1f2e]"
                    )}
                  >
                    <div className="relative">
                      <img
                        src={other.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${other.username}`}
                        alt={other.username}
                        className="w-12 h-12 rounded-full"
                      />
                      <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-[#0b0b0f]" />
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold truncate">{other.username}</span>
                        <span className="text-xs text-gray-500">
                          {conv.last_message_time && formatDistanceToNow(new Date(conv.last_message_time), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-400 truncate">{conv.last_message || 'Start a conversation'}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Chat Area */}
      <div className={cn(
        "flex-1 flex flex-col",
        !selectedConversation && "hidden md:flex"
      )}>
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-[#1f1f2e] flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setSelectedConversation(null)}
                  className="md:hidden"
                >
                  <ArrowLeft className="w-5 h-5" />
                </Button>
                <img
                  src={getOtherParticipant(selectedConversation).avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${getOtherParticipant(selectedConversation).username}`}
                  alt=""
                  className="w-10 h-10 rounded-full"
                />
                <div>
                  <p className="font-semibold">{getOtherParticipant(selectedConversation).username}</p>
                  <p className="text-xs text-green-500">Online</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                  <Phone className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                  <Video className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </div>
            </div>

            {/* Messages */}
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {msgsLoading ? (
                  <div className="flex justify-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#5b2cff]" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="text-center text-gray-400 py-8">
                    No messages yet. Say hello! 👋
                  </div>
                ) : (
                  messages.map((msg, idx) => {
                    const isMine = msg.sender_id === user.id;
                    
                    return (
                      <motion.div
                        key={msg.id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={cn("flex", isMine ? "justify-end" : "justify-start")}
                      >
                        <div className={cn(
                          "max-w-[70%] rounded-2xl px-4 py-2.5",
                          isMine
                            ? "bg-gradient-to-r from-[#5b2cff] to-[#8b0000] text-white rounded-br-sm"
                            : "bg-[#1f1f2e] text-white rounded-bl-sm"
                        )}>
                          <p>{msg.content}</p>
                          <div className={cn(
                            "flex items-center gap-1 mt-1",
                            isMine ? "justify-end" : "justify-start"
                          )}>
                            <span className="text-xs opacity-70">
                              {msg.created_date && format(new Date(msg.created_date), 'HH:mm')}
                            </span>
                            {isMine && (
                              msg.is_read
                                ? <CheckCheck className="w-3.5 h-3.5 text-blue-400" />
                                : <Check className="w-3.5 h-3.5 opacity-70" />
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Message Input */}
            <div className="p-4 border-t border-[#1f1f2e]">
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-[#5b2cff]">
                  <Image className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" className="text-gray-400 hover:text-[#d4af37]">
                  <Smile className="w-5 h-5" />
                </Button>
                <Input
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && newMessage.trim()) {
                      sendMessageMutation.mutate();
                    }
                  }}
                  className="flex-1 bg-[#13131a] border-[#1f1f2e] rounded-xl"
                />
                <Button
                  onClick={() => sendMessageMutation.mutate()}
                  disabled={!newMessage.trim() || sendMessageMutation.isPending}
                  className="bg-gradient-to-r from-[#5b2cff] to-[#8b0000] rounded-xl"
                >
                  {sendMessageMutation.isPending ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <Send className="w-5 h-5" />
                  )}
                </Button>
              </div>
            </div>
          </>
        ) : (
          /* No Conversation Selected */
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#5b2cff]/20 to-[#8b0000]/20 flex items-center justify-center mx-auto mb-4">
                <MessageCircle className="w-10 h-10 text-[#5b2cff]" />
              </div>
              <h3 className="text-xl font-semibold mb-2">Your Messages</h3>
              <p className="text-gray-400 mb-4">Send private messages to friends</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}