# Music Streaming Application – Spotify Clone

Full-stack **Spotify-inspired** music streaming platform built with **MERN stack** (MongoDB, Express.js, React, Node.js) as a major learning & portfolio project.

**GitHub**: https://github.com/AnkushRana528/spotify-clone-mern

## Features

- User authentication & role-based authorization  
  • Listener – browse, like, play, create playlists  
  • Artist – upload songs & manage own content  
  • Admin – moderate users, suspend accounts, view stats
- Song upload with automatic metadata extraction (title, artist, duration, genre)
- Playback controls: queue, recent plays, play/pause/next/previous
- Playlists: personal + public/community playlists
- Like songs, follow artists
- Responsive design (mobile + desktop friendly)
- Cloudinary for audio & cover image storage
- JWT authentication + rate limiting on login

## Tech Stack

**Frontend**  
• React (Vite)  
• Custom CSS / Tailwind (depending on your version)  
• HTML5 `<audio>` element + custom player UI

**Backend**  
• Node.js + Express.js  
• MongoDB (Atlas)  
• Mongoose ODM  
• JWT for authentication  
• Multer + Cloudinary for file uploads  
• music-metadata for ID3 tag parsing

**Other**  
• WebSocket (optional real-time notifications)  
• Express-rate-limit  
• Helmet, CORS, Morgan (logging)

## Project Structure
Music-Streaming-Application/
├── public/                 # static frontend files (index.html, app.js, styles.css)
├── routes/                 # API endpoints
│   ├── auth.js
│   ├── songs.js
│   ├── playlists.js
│   ├── albums.js
│   └── ...
├── models/                 # Mongoose schemas
│   ├── User.js
│   ├── Song.js
│   ├── Playlist.js
│   └── ...
├── middleware/             # auth, validation, rate-limit
├── utils/                  # cloudinary, email, websocket, seedAdmin
├── scripts/                # bulk-upload, migrations, debug tools
└── server.js               # main Express app entry

## Setup Instructions (Local Development)

1. Clone the repository
   ```bash
   git clone https://github.com/AnkushRana528/spotify-clone-mern.git
   cd spotify-clone-mern
2. Install backend dependenciesBash
   npm install
3. Create .env file (use .env.example as template)
   cp .env.example .env
   Fill in:
    MONGODB_URI
    JWT_SECRET
    CLOUDINARY_* keys (cloud_name, api_key, api_secret)
4. Start the serverBash
   npm run dev
   # or node server.js
5. Open frontend (if separate folder or Vite project)
   cd public   # or frontend/
   npm install
   npm run dev
   Visit: http://localhost:5173 (or whatever port Vite uses)
Important Notes

This is a non-commercial, educational / portfolio project
No copyrighted commercial music is included
Uses royalty-free or self-uploaded tracks only
Intended for learning full-stack development, authentication, file handling, and media playback

Future Plans / To-do

Real-time queue sync with WebSocket
Song recommendations based on likes & recent plays
Fuzzy search & better filtering
Dark/Light theme toggle
Mobile app version (React Native)

License
MIT License – feel free to learn from the code.
Do not use for commercial purposes without permission.

Made with ❤️ by Ankush Rana – March 2026
Learning | Full-Stack | Music Streaming | MERN
