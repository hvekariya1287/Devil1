import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  User,
  Lock,
  Bell,
  Shield,
  Eye,
  EyeOff,
  Moon,
  Sun,
  Globe,
  LogOut,
  Trash2,
  ChevronRight,
  Loader2,
  Settings as SettingsIcon,
  UserX,
  Heart
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';

export default function Settings() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [settings, setSettings] = useState({
    privateAccount: false,
    showActivityStatus: true,
    emailNotifications: true,
    pushNotifications: true,
    likeNotifications: true,
    commentNotifications: true,
    followNotifications: true,
    messageNotifications: true,
    darkMode: true,
  });
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        setUser(userData);
        setSettings(prev => ({
          ...prev,
          privateAccount: userData.is_private || false,
        }));
      } catch (e) {
        base44.auth.redirectToLogin();
      }
    };
    loadUser();
  }, []);

  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings) => {
      await base44.auth.updateMe({
        is_private: newSettings.privateAccount,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['profile']);
    },
  });

  const handleLogout = async () => {
    await base44.auth.logout();
  };

  const handleSettingChange = (key, value) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    updateSettingsMutation.mutate(newSettings);
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  const settingsSections = [
    {
      title: 'Account',
      icon: User,
      settings: [
        {
          id: 'privateAccount',
          label: 'Private Account',
          description: 'Only approved followers can see your posts',
          type: 'switch',
          value: settings.privateAccount,
        },
        {
          id: 'showActivityStatus',
          label: 'Show Activity Status',
          description: 'Let others see when you\'re online',
          type: 'switch',
          value: settings.showActivityStatus,
        },
      ],
    },
    {
      title: 'Notifications',
      icon: Bell,
      settings: [
        {
          id: 'emailNotifications',
          label: 'Email Notifications',
          description: 'Receive email notifications',
          type: 'switch',
          value: settings.emailNotifications,
        },
        {
          id: 'pushNotifications',
          label: 'Push Notifications',
          description: 'Receive push notifications',
          type: 'switch',
          value: settings.pushNotifications,
        },
        {
          id: 'likeNotifications',
          label: 'Like Notifications',
          description: 'When someone likes your post',
          type: 'switch',
          value: settings.likeNotifications,
        },
        {
          id: 'commentNotifications',
          label: 'Comment Notifications',
          description: 'When someone comments on your post',
          type: 'switch',
          value: settings.commentNotifications,
        },
        {
          id: 'followNotifications',
          label: 'Follow Notifications',
          description: 'When someone follows you',
          type: 'switch',
          value: settings.followNotifications,
        },
        {
          id: 'messageNotifications',
          label: 'Message Notifications',
          description: 'When you receive a new message',
          type: 'switch',
          value: settings.messageNotifications,
        },
      ],
    },
    {
      title: 'Privacy & Security',
      icon: Shield,
      settings: [
        {
          id: 'blockedAccounts',
          label: 'Blocked Accounts',
          description: 'Manage accounts you\'ve blocked',
          type: 'link',
        },
        {
          id: 'loginActivity',
          label: 'Login Activity',
          description: 'Review your login history',
          type: 'link',
        },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#0b0b0f] p-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4 mb-6">
          <SettingsIcon className="w-8 h-8 text-[#5b2cff]" />
          <h1 className="text-2xl font-bold" style={{ fontFamily: 'Cinzel, serif' }}>
            Settings
          </h1>
        </div>

        {/* Profile Summary */}
        <Card className="bg-gradient-to-br from-[#13131a] to-[#0b0b0f] border-[#1f1f2e] mb-6">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <img
                src={user.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`}
                alt={user.username}
                className="w-16 h-16 rounded-full border-2 border-[#5b2cff]"
              />
              <div className="flex-1">
                <h3 className="font-semibold text-lg">{user.display_name || user.full_name}</h3>
                <p className="text-gray-400">@{user.username || user.email?.split('@')[0]}</p>
              </div>
              <Button
                variant="outline"
                onClick={() => navigate(createPageUrl('Profile'))}
                className="border-[#1f1f2e] hover:bg-[#1f1f2e]"
              >
                Edit Profile
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Settings Sections */}
        <div className="space-y-6">
          {settingsSections.map((section) => (
            <motion.div
              key={section.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="bg-[#13131a] border-[#1f1f2e]">
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <section.icon className="w-5 h-5 text-[#5b2cff]" />
                    {section.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  {section.settings.map((setting, idx) => (
                    <div key={setting.id}>
                      {idx > 0 && <Separator className="bg-[#1f1f2e] my-2" />}
                      <div className="flex items-center justify-between py-2">
                        <div className="flex-1">
                          <p className="font-medium">{setting.label}</p>
                          <p className="text-sm text-gray-500">{setting.description}</p>
                        </div>
                        {setting.type === 'switch' ? (
                          <Switch
                            checked={setting.value}
                            onCheckedChange={(checked) => handleSettingChange(setting.id, checked)}
                          />
                        ) : (
                          <ChevronRight className="w-5 h-5 text-gray-500" />
                        )}
                      </div>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </motion.div>
          ))}

          {/* Theme */}
          <Card className="bg-[#13131a] border-[#1f1f2e]">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Moon className="w-5 h-5 text-[#5b2cff]" />
                Appearance
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between py-2">
                <div>
                  <p className="font-medium">Dark Mode</p>
                  <p className="text-sm text-gray-500">Use dark theme</p>
                </div>
                <Switch
                  checked={settings.darkMode}
                  onCheckedChange={(checked) => handleSettingChange('darkMode', checked)}
                />
              </div>
            </CardContent>
          </Card>

          {/* Danger Zone */}
          <Card className="bg-[#13131a] border-[#8b0000]/30">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-lg text-[#8b0000]">
                <Trash2 className="w-5 h-5" />
                Danger Zone
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start border-[#8b0000]/30 text-[#8b0000] hover:bg-[#8b0000]/10"
                  >
                    <LogOut className="w-4 h-4 mr-2" />
                    Log Out
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-[#13131a] border-[#1f1f2e]">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Log Out?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Are you sure you want to log out of DevilGram?
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="bg-[#1f1f2e] border-[#2f2f3e]">Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={handleLogout}
                      className="bg-[#8b0000] hover:bg-[#8b0000]/80"
                    >
                      Log Out
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start border-[#8b0000]/30 text-[#8b0000] hover:bg-[#8b0000]/10"
                  >
                    <UserX className="w-4 h-4 mr-2" />
                    Deactivate Account
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="bg-[#13131a] border-[#1f1f2e]">
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-[#8b0000]">Deactivate Account?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will temporarily disable your account. You can reactivate it by logging in again.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel className="bg-[#1f1f2e] border-[#2f2f3e]">Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-[#8b0000] hover:bg-[#8b0000]/80">
                      Deactivate
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </CardContent>
          </Card>

          {/* App Info */}
          <div className="text-center py-6 text-gray-500 text-sm">
            <p>DevilGram v1.0.0</p>
            <p className="mt-1">© 2024 DevilGram. All rights reserved.</p>
          </div>
        </div>
      </div>
    </div>
  );
}