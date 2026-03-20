# 😈 MrDevilEx Social — Setup & Deployment Guide

## 🔧 Prerequisites
- Node.js 18+
- MongoDB Atlas account (free) → https://mongodb.com/atlas
- Cloudinary account (free) → https://cloudinary.com
- Gmail account (for email OTP)
- Render account → https://render.com

---

## ⚡ Local Development

### 1. Clone / Extract the project
```bash
cd mrdevilex
```

### 2. Install all dependencies
```bash
cd server && npm install
cd ../client && npm install
cd ..
```

### 3. Configure environment
```bash
cp server/.env.example server/.env
# Edit server/.env with your credentials
```

### 4. Run locally
```bash
# Terminal 1 - Backend
cd server && npm run dev

# Terminal 2 - Frontend
cd client && npm run dev
```

App runs at → http://localhost:5173

---

## 🚀 Deploy on Render (Free)

### Step 1: Push to GitHub
```bash
git init && git add . && git commit -m "MrDevilEx Social"
git remote add origin https://github.com/YOUR_USER/mrdevilex.git
git push -u origin main
```

### Step 2: Create Web Service on Render
1. Go to https://render.com → New → Web Service
2. Connect your GitHub repo
3. Set these settings:
   - **Name:** mrdevilex-social
   - **Root Directory:** (leave blank)
   - **Build Command:** `cd client && npm install && npm run build && cd ../server && npm install`
   - **Start Command:** `cd server && node server.js`
   - **Node Version:** 18

### Step 3: Add Environment Variables on Render
Go to Environment tab and add:

```
NODE_ENV=production
MONGO_URI=mongodb+srv://...your atlas uri...
JWT_SECRET=your_very_long_random_secret_here
JWT_EXPIRE=30d
COOKIE_EXPIRE=30
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_EMAIL=your@gmail.com
SMTP_PASSWORD=your_app_password
FROM_NAME=MrDevilEx Social
FROM_EMAIL=noreply@mrdevilex.com
CLIENT_URL=https://mrdevilex-social.onrender.com
SUPER_ADMIN_EMAIL=admin@mrdevilex.com
SUPER_ADMIN_USERNAME=mrdevilex_admin
SUPER_ADMIN_PASSWORD=Admin@MrDevil2024!
```

### Step 4: Deploy!
Click **Deploy** — Render builds & starts automatically.

---

## 🔑 First Login (Admin)
After deployment, open your app URL and login:
- **Email:** admin@mrdevilex.com (or your SUPER_ADMIN_EMAIL)
- **Password:** Admin@MrDevil2024! (or your SUPER_ADMIN_PASSWORD)
- Go to `/admin` for the admin panel

---

## 📧 Gmail App Password Setup
1. Go to Google Account → Security → 2-Step Verification (enable)
2. Go to App Passwords → Select app: Mail → Generate
3. Copy the 16-character password → use as SMTP_PASSWORD

---

## ☁️ MongoDB Atlas Setup
1. Create free cluster at mongodb.com/atlas
2. Create database user (username + password)
3. Whitelist IP: 0.0.0.0/0 (allow all for Render)
4. Copy connection string → replace <user> and <password>

---

## 🌤 Cloudinary Setup
1. Create free account at cloudinary.com
2. Dashboard → copy Cloud Name, API Key, API Secret

---

## 🏗 Project Structure
```
mrdevilex/
├── server/                  # Backend (Node.js + Express)
│   ├── config/              # DB + Cloudinary config
│   ├── controllers/         # Business logic
│   ├── middleware/          # Auth middleware
│   ├── models/              # MongoDB schemas
│   ├── routes/              # API routes
│   ├── socket/              # Socket.io
│   ├── utils/               # Email + Seed
│   └── server.js            # Entry point
├── client/                  # Frontend (React + Vite)
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── context/         # Auth + Socket context
│   │   ├── pages/           # All pages + Admin pages
│   │   └── utils/           # API utility
│   └── index.html
└── package.json
```

---

## 🔒 Default Roles
| Role        | Access |
|-------------|--------|
| user        | Normal app features |
| moderator   | Admin panel (reports, users) |
| admin       | + Ads management, logs |
| super_admin | Full access + Scripts |

---

## 📡 API Endpoints (Quick Reference)
```
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me

GET  /api/posts/feed
POST /api/posts
GET  /api/posts/explore
POST /api/posts/:id/like
POST /api/posts/:id/comment

GET  /api/reels/feed
POST /api/reels

GET  /api/stories/feed
POST /api/stories

GET  /api/messages/conversations
POST /api/messages/:convId

GET  /api/notifications
GET  /api/admin/dashboard
```

---

## ⚡ Tech Stack
- **Frontend:** React 18 + Vite + Tailwind CSS + Framer Motion
- **Backend:** Node.js + Express.js
- **Database:** MongoDB (Mongoose)
- **Real-time:** Socket.io
- **Storage:** Cloudinary
- **Auth:** JWT + HTTP Cookies

---

*Built with 😈 by MrDevilEx*
