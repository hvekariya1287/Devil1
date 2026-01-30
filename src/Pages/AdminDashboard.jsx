import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { base44 } from '@/api/base44Client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Users,
  FileImage,
  AlertTriangle,
  BadgeCheck,
  Shield,
  TrendingUp,
  Ban,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  Loader2,
  BarChart3,
  Activity,
  MessageSquare,
  Heart,
  UserCheck,
  Crown,
  Flag,
  Settings
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function AdminDashboard() {
  const [user, setUser] = useState(null);
  const [selectedReport, setSelectedReport] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();

  useEffect(() => {
    const loadUser = async () => {
      try {
        const userData = await base44.auth.me();
        if (userData.role !== 'admin') {
          window.location.href = createPageUrl('Home');
          return;
        }
        setUser(userData);
      } catch (e) {
        base44.auth.redirectToLogin();
      }
    };
    loadUser();
  }, []);

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['admin-users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
    enabled: !!user,
  });

  const { data: posts = [] } = useQuery({
    queryKey: ['admin-posts'],
    queryFn: () => base44.entities.Post.list('-created_date', 200),
    enabled: !!user,
  });

  const { data: reports = [] } = useQuery({
    queryKey: ['admin-reports'],
    queryFn: () => base44.entities.Report.filter({ status: 'pending' }, '-created_date', 100),
    enabled: !!user,
  });

  const verifyUserMutation = useMutation({
    mutationFn: async ({ userId, verified }) => {
      await base44.entities.User.update(userId, { is_verified: verified });
    },
    onSuccess: () => queryClient.invalidateQueries(['admin-users']),
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ userId, banned }) => {
      await base44.entities.User.update(userId, { is_banned: banned });
    },
    onSuccess: () => queryClient.invalidateQueries(['admin-users']),
  });

  const deletePostMutation = useMutation({
    mutationFn: async (postId) => {
      await base44.entities.Post.delete(postId);
    },
    onSuccess: () => queryClient.invalidateQueries(['admin-posts']),
  });

  const resolveReportMutation = useMutation({
    mutationFn: async ({ reportId, status, notes }) => {
      await base44.entities.Report.update(reportId, { status, admin_notes: notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['admin-reports']);
      setSelectedReport(null);
    },
  });

  const stats = {
    totalUsers: users.length,
    verifiedUsers: users.filter(u => u.is_verified).length,
    bannedUsers: users.filter(u => u.is_banned).length,
    totalPosts: posts.length,
    reels: posts.filter(p => p.is_reel).length,
    pendingReports: reports.length,
    totalLikes: posts.reduce((sum, p) => sum + (p.likes_count || 0), 0),
    newUsersToday: users.filter(u => {
      const created = new Date(u.created_date);
      const today = new Date();
      return created.toDateString() === today.toDateString();
    }).length,
  };

  const filteredUsers = searchQuery
    ? users.filter(u =>
        u.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        u.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : users;

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0b0b0f]">
        <Loader2 className="w-8 h-8 animate-spin text-[#5b2cff]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0b0f] p-4 md:p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#5b2cff] to-[#8b0000] flex items-center justify-center">
              <Crown className="w-6 h-6 text-[#d4af37]" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold" style={{ fontFamily: 'Cinzel, serif' }}>
                Admin Dashboard
              </h1>
              <p className="text-gray-400">Manage DevilGram</p>
            </div>
          </div>
          <Badge className="bg-gradient-to-r from-[#d4af37] to-[#8b0000] text-white border-none">
            <Shield className="w-3 h-3 mr-1" />
            Admin
          </Badge>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'from-[#5b2cff] to-blue-600' },
            { label: 'Total Posts', value: stats.totalPosts, icon: FileImage, color: 'from-[#8b0000] to-red-600' },
            { label: 'Verified Users', value: stats.verifiedUsers, icon: BadgeCheck, color: 'from-[#d4af37] to-amber-600' },
            { label: 'Pending Reports', value: stats.pendingReports, icon: AlertTriangle, color: 'from-orange-500 to-red-500' },
          ].map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card className="bg-gradient-to-br from-[#13131a] to-[#0b0b0f] border-[#1f1f2e] overflow-hidden">
                <CardContent className="p-4 md:p-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-gray-400">{stat.label}</p>
                      <p className="text-2xl md:text-3xl font-bold mt-1">{stat.value.toLocaleString()}</p>
                    </div>
                    <div className={cn("p-3 rounded-xl bg-gradient-to-br", stat.color)}>
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Main Tabs */}
        <Tabs defaultValue="users" className="space-y-6">
          <TabsList className="bg-[#13131a] border border-[#1f1f2e] rounded-xl p-1">
            <TabsTrigger
              value="users"
              className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <Users className="w-4 h-4 mr-2" />
              Users
            </TabsTrigger>
            <TabsTrigger
              value="posts"
              className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <FileImage className="w-4 h-4 mr-2" />
              Posts
            </TabsTrigger>
            <TabsTrigger
              value="reports"
              className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <Flag className="w-4 h-4 mr-2" />
              Reports
              {reports.length > 0 && (
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[#8b0000] text-xs">
                  {reports.length}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="rounded-lg data-[state=active]:bg-gradient-to-r data-[state=active]:from-[#5b2cff] data-[state=active]:to-[#8b0000]"
            >
              <BarChart3 className="w-4 h-4 mr-2" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card className="bg-[#13131a] border-[#1f1f2e]">
              <CardHeader className="border-b border-[#1f1f2e]">
                <div className="flex items-center justify-between">
                  <CardTitle>User Management</CardTitle>
                  <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-64 bg-[#1f1f2e] border-[#2f2f3e]"
                  />
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[#1f1f2e]">
                        <TableHead>User</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Joined</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.slice(0, 20).map((u) => (
                        <TableRow key={u.id} className="border-[#1f1f2e]">
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <img
                                src={u.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`}
                                alt={u.username}
                                className="w-10 h-10 rounded-full"
                              />
                              <div>
                                <div className="flex items-center gap-1">
                                  <span className="font-medium">{u.display_name || u.full_name || u.username}</span>
                                  {u.is_verified && <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff]" />}
                                </div>
                                <span className="text-sm text-gray-400">@{u.username || u.email?.split('@')[0]}</span>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-400">{u.email}</TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              {u.is_banned ? (
                                <Badge variant="destructive">Banned</Badge>
                              ) : (
                                <Badge className="bg-green-500/20 text-green-500 border-green-500/30">Active</Badge>
                              )}
                              {u.role === 'admin' && (
                                <Badge className="bg-[#d4af37]/20 text-[#d4af37] border-[#d4af37]/30">Admin</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-gray-400">
                            {u.created_date && format(new Date(u.created_date), 'MMM d, yyyy')}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => verifyUserMutation.mutate({ userId: u.id, verified: !u.is_verified })}
                                className={cn(
                                  "h-8 w-8",
                                  u.is_verified ? "text-[#5b2cff]" : "text-gray-400"
                                )}
                              >
                                <BadgeCheck className="w-4 h-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => banUserMutation.mutate({ userId: u.id, banned: !u.is_banned })}
                                className={cn(
                                  "h-8 w-8",
                                  u.is_banned ? "text-[#8b0000]" : "text-gray-400"
                                )}
                              >
                                <Ban className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Posts Tab */}
          <TabsContent value="posts">
            <Card className="bg-[#13131a] border-[#1f1f2e]">
              <CardHeader className="border-b border-[#1f1f2e]">
                <CardTitle>Content Moderation</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {posts.slice(0, 12).map((post) => (
                    <div key={post.id} className="relative group rounded-xl overflow-hidden">
                      <img
                        src={post.media_urls?.[0] || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=400'}
                        alt="Post"
                        className="w-full aspect-square object-cover"
                      />
                      <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deletePostMutation.mutate(post.id)}
                          className="bg-[#8b0000] hover:bg-[#8b0000]/80"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                      <div className="absolute bottom-2 left-2 right-2 flex items-center gap-2 text-xs">
                        <span className="bg-black/50 px-2 py-1 rounded">
                          <Heart className="w-3 h-3 inline mr-1" />
                          {post.likes_count || 0}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Reports Tab */}
          <TabsContent value="reports">
            <Card className="bg-[#13131a] border-[#1f1f2e]">
              <CardHeader className="border-b border-[#1f1f2e]">
                <CardTitle>Pending Reports</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {reports.length === 0 ? (
                  <div className="text-center py-12">
                    <CheckCircle className="w-12 h-12 mx-auto text-green-500 mb-3" />
                    <p className="text-gray-400">No pending reports</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow className="border-[#1f1f2e]">
                        <TableHead>Reporter</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Reason</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {reports.map((report) => (
                        <TableRow key={report.id} className="border-[#1f1f2e]">
                          <TableCell>{report.reporter_id}</TableCell>
                          <TableCell>
                            {report.reported_post_id ? 'Post' : 'User'}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className="border-[#8b0000] text-[#8b0000]">
                              {report.reason?.replace(/_/g, ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-gray-400">
                            {report.created_date && format(new Date(report.created_date), 'MMM d, yyyy')}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setSelectedReport(report)}
                              className="text-[#5b2cff]"
                            >
                              <Eye className="w-4 h-4 mr-1" />
                              Review
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-[#13131a] border-[#1f1f2e]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="w-5 h-5 text-[#5b2cff]" />
                    Platform Overview
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#1f1f2e]">
                    <span className="text-gray-400">New Users Today</span>
                    <span className="font-bold text-[#5b2cff]">{stats.newUsersToday}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#1f1f2e]">
                    <span className="text-gray-400">Total Reels</span>
                    <span className="font-bold text-[#8b0000]">{stats.reels}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#1f1f2e]">
                    <span className="text-gray-400">Total Likes</span>
                    <span className="font-bold text-[#d4af37]">{stats.totalLikes.toLocaleString()}</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-[#1f1f2e]">
                    <span className="text-gray-400">Banned Users</span>
                    <span className="font-bold text-red-500">{stats.bannedUsers}</span>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-[#13131a] border-[#1f1f2e]">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-[#d4af37]" />
                    Top Verified Users
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {users.filter(u => u.is_verified).slice(0, 5).map((u, idx) => (
                      <div key={u.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-[#1f1f2e]">
                        <span className="text-[#d4af37] font-bold w-6">#{idx + 1}</span>
                        <img
                          src={u.avatar_url || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`}
                          alt={u.username}
                          className="w-8 h-8 rounded-full"
                        />
                        <span className="font-medium">{u.display_name || u.username}</span>
                        <BadgeCheck className="w-4 h-4 text-[#5b2cff] fill-[#5b2cff] ml-auto" />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>

      {/* Report Review Modal */}
      <Dialog open={!!selectedReport} onOpenChange={() => setSelectedReport(null)}>
        <DialogContent className="bg-[#13131a] border-[#1f1f2e] text-white">
          <DialogHeader>
            <DialogTitle>Review Report</DialogTitle>
          </DialogHeader>
          {selectedReport && (
            <div className="space-y-4">
              <div className="p-4 rounded-lg bg-[#1f1f2e]">
                <p className="text-sm text-gray-400 mb-2">Reason</p>
                <Badge variant="outline" className="border-[#8b0000] text-[#8b0000]">
                  {selectedReport.reason?.replace(/_/g, ' ')}
                </Badge>
              </div>
              {selectedReport.description && (
                <div className="p-4 rounded-lg bg-[#1f1f2e]">
                  <p className="text-sm text-gray-400 mb-2">Description</p>
                  <p>{selectedReport.description}</p>
                </div>
              )}
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => resolveReportMutation.mutate({
                    reportId: selectedReport.id,
                    status: 'dismissed',
                    notes: 'No action needed'
                  })}
                  className="border-gray-600"
                >
                  <XCircle className="w-4 h-4 mr-2" />
                  Dismiss
                </Button>
                <Button
                  onClick={() => resolveReportMutation.mutate({
                    reportId: selectedReport.id,
                    status: 'resolved',
                    notes: 'Content removed'
                  })}
                  className="bg-gradient-to-r from-[#5b2cff] to-[#8b0000]"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Take Action
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}