// src/api/base44Client.js

/**
 * base44Client
 * This acts as the API bridge for DevilGram.
 * It provides mock data to bypass CORS issues and allow the UI to render in VS Code.
 */

const mockUser = {
  id: "user_123",
  username: "DevilAdmin",
  full_name: "Devil Gram Admin",
  display_name: "DevilAdmin",
  email: "admin@devilgram.com",
  avatar_url: "https://api.dicebear.com/7.x/avataaars/svg?seed=DevilAdmin",
  cover_url: "https://images.unsplash.com/photo-1614850523296-d8c1af93d400?w=1000",
  role: "admin", // Crucial for Admin Dashboard access
  is_verified: true,
  is_private: false,
  is_banned: false,
  bio: "Running the underworld of social media. 🔥",
  location: "Hell's Kitchen",
  website: "https://devilgram.com",
  created_date: new Date().toISOString(),
  is_online: true
};

const mockPost = {
  id: "post_1",
  author_id: "user_123",
  author_username: "DevilAdmin",
  author_name: "Devil Gram Admin",
  author_avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=DevilAdmin",
  author_verified: true,
  content: "Welcome to the new DevilGram! The underworld has never looked so good. #DevilGram #SocialMedia #Fire",
  media_urls: ["https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800"],
  media_type: "image",
  likes_count: 666,
  comments_count: 13,
  is_reel: false,
  created_date: new Date().toISOString(),
  hashtags: ["DevilGram", "SocialMedia", "Fire"]
};

const mockStory = {
  id: "story_1",
  author_id: "user_123",
  author_username: "DevilAdmin",
  author_avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=DevilAdmin",
  author_verified: true,
  media_url: "https://images.unsplash.com/photo-1614850523296-d8c1af93d400?w=400",
  media_type: "image",
  created_date: new Date().toISOString(),
  expires_at: new Date(Date.now() + 86400000).toISOString(),
  views_count: 42
};

export const base44 = {
  auth: {
    // Returns the admin user for session validation
    me: async () => {
      console.log("API Call: auth.me()");
      return mockUser;
    },
    updateMe: async (data) => {
      console.log("API Call: auth.updateMe()", data);
      return { ...mockUser, ...data };
    },
    logout: async () => {
      console.log("API Call: auth.logout()");
      window.location.href = '/';
    },
    redirectToLogin: () => {
      window.location.href = '/login';
    }
  },

  entities: {
    // Automatically generates list, filter, create, update, and delete for all entities
    ...['User', 'Post', 'Report', 'Notification', 'Story', 'Comment', 'Follow', 'Conversation', 'Message', 'SavedPost'].reduce((acc, name) => {
      acc[name] = {
        list: async (sort, limit) => {
          console.log(`API Call: entities.${name}.list()`);
          if (name === 'User') return [mockUser];
          if (name === 'Post') return [mockPost, { ...mockPost, id: "post_2", is_reel: true }];
          if (name === 'Story') return [mockStory];
          return [];
        },
        filter: async (params) => {
          console.log(`API Call: entities.${name}.filter()`, params);
          if (name === 'Post') return [mockPost];
          if (name === 'User') return [mockUser];
          return [];
        },
        create: async (data) => {
          console.log(`API Call: entities.${name}.create()`, data);
          return { id: Math.random().toString(36).substr(2, 9), ...data };
        },
        update: async (id, data) => {
          console.log(`API Call: entities.${name}.update()`, id, data);
          return { id, ...data };
        },
        delete: async (id) => {
          console.log(`API Call: entities.${name}.delete()`, id);
          return true;
        }
      };
      return acc;
    }, {})
  },

  integrations: {
    Core: {
      // Mocks file upload by creating a local blob URL
      UploadFile: async ({ file }) => {
        console.log("API Call: integrations.Core.UploadFile()");
        return { file_url: URL.createObjectURL(file) };
      }
    }
  }
};