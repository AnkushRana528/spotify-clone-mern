const mongoose = require('mongoose');

const songSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    genre: { type: String, trim: true, default: 'Unknown' },
    audioUrl: { type: String, required: true, trim: true },
    coverImageUrl: { type: String, trim: true, default: '' },
    lyrics: { type: String, trim: true, default: '' },
    artist: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    album: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Album',
      default: null,
    },
    uploadedByRole: {
      type: String,
      enum: ['admin', 'artist'],
      required: true,
    },
    playCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    // Duration in seconds — populated on upload via music-metadata
    duration: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

songSchema.index({ artist: 1, createdAt: -1 });
songSchema.index({ album: 1 });
songSchema.index({ playCount: -1, createdAt: -1 });

module.exports = mongoose.model('Song', songSchema);