const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name:         { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    email:        { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role:         { type: String, enum: ['listener', 'artist', 'admin'], default: 'listener' },

    // ─── Email verification ───────────────────────────────
    isVerified:         { type: Boolean, default: true },
    verificationToken:  { type: String,  default: null },
    verificationExpiry: { type: Date,    default: null },

    // ─── Password reset ───────────────────────────────────
    resetToken:       { type: String, default: null },
    resetTokenExpiry: { type: Date,   default: null },

    // ─── Library ──────────────────────────────────────────
    likedSongs:     [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    likedPlaylists: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Playlist' }],
    followedArtists:[{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // ─── Playback ─────────────────────────────────────────
    recentPlays: [{
      song:     { type: mongoose.Schema.Types.ObjectId, ref: 'Song' },
      playedAt: { type: Date, default: Date.now },
    }],
    queue: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],

    // ─── Profile ──────────────────────────────────────────
    bio:       { type: String, default: '', maxlength: 300 },
    avatarUrl: { type: String, default: '' },

    // ─── Suspend flag ─────────────────────────────────────
    isSuspended: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.models.User || mongoose.model('User', userSchema);