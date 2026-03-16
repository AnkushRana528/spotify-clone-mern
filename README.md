# Music-Streaming-Application
Building a Music Streaming Application just like Spotify

A Spotify-style web app with role-based access and MongoDB backend.

## Features

- **Admin panel capabilities**
  - Upload new song files from device.
  - Delete any existing song.
  - Optionally upload songs on behalf of an artist by selecting artist from the list.
- **Artist panel capabilities**
  - Login as artist.
  - Upload own song files.
  - Delete only own uploaded songs.
- **Listener capabilities**
  - Login as listener.
  - Browse songs.
  - Follow artists.
  - Open playable audio links from uploaded files.
- **Backend**
  - Node.js + Express + MongoDB (Mongoose).
  - JWT-based authentication.
  - Role-based authorization.
  - Multipart audio upload with Multer.

## Tech Stack

- Node.js
- Express
- MongoDB + Mongoose
- Multer (file upload)
- Vanilla HTML/CSS/JS frontend

## Project Structure

- `server.js` – app bootstrap, Mongo connection, API + static hosting
- `models/` – MongoDB models (`User`, `Song`)
- `routes/` – auth, songs upload/delete, and artist-follow APIs
- `middleware/` – authentication and role checks
- `uploads/` – local storage for uploaded audio files (auto-created)
- `public/` – frontend UI for registration/login/song management/following

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file:

   ```env
   PORT=3000
   MONGODB_URI=mongodb://127.0.0.1:27017/music_streaming_app
   JWT_SECRET=replace_with_a_long_random_secret
   ```

3. Start the server:

   ```bash
   npm run dev
   ```

4. Open app in browser:

   - `http://localhost:3000`

## API Summary

- `POST /api/auth/register` – register (admin/artist/listener)
- `POST /api/auth/login` – login and receive JWT
- `GET /api/songs` – list songs
- `POST /api/songs` – upload song (admin/artist, multipart field: `audioFile`, optional admin-only `artistId`)
- `DELETE /api/songs/:id` – delete song (admin or owning artist)
- `GET /api/artists` – list artists
- `POST /api/artists/:artistId/follow` – follow artist (listener)

## Notes

- Current implementation stores uploaded audio files on local disk (`uploads/songs`).
- For production, store media in cloud storage (S3/Cloudinary) and keep only metadata in MongoDB.