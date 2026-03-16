const mongoose = require('mongoose');

const collaborativePlaylistSchema = new mongoose.Schema(
  {
    name:        { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: '', maxlength: 300 },
    owner:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    collaborators: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    inviteCode:  { type: String, unique: true },
    songs: [{
      song:     { type: mongoose.Schema.Types.ObjectId, ref: 'Song' },
      addedBy:  { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      addedAt:  { type: Date, default: Date.now },
    }],
    isPublic:   { type: Boolean, default: false },
    coverUrl:   { type: String, default: '' },
  },
  { timestamps: true }
);

// Generate unique invite code before save
collaborativePlaylistSchema.pre('save', function (next) {
  if (!this.inviteCode) {
    this.inviteCode = Math.random().toString(36).substring(2, 10).toUpperCase();
  }
  next();
});

module.exports = mongoose.models.CollaborativePlaylist ||
  mongoose.model('CollaborativePlaylist', collaborativePlaylistSchema);