const mongoose = require('mongoose');

const albumSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    description: { type: String, trim: true, default: '' },
    coverImageUrl: { type: String, trim: true, default: '' },
    artist: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    songs: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Song' }],
    isPublished: { type: Boolean, default: true },
  },
  { timestamps: true }
);

albumSchema.index({ artist: 1, createdAt: -1 });

module.exports = mongoose.model('Album', albumSchema);
