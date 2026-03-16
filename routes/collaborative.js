const express = require('express');
const { authRequired: authenticate, requireRole } = require('../middleware/auth');
const CollaborativePlaylist = require('../models/CollaborativePlaylist');
let sendToUser = () => {}; // safe noop fallback
try {
  const ws = require('../utils/websocket');
  if (ws.sendToUser) sendToUser = ws.sendToUser;
} catch { /* websocket module not loaded yet */ }

const router = express.Router();

// ─── Create collaborative playlist ───────────────────────
router.post('/', authenticate, async (req, res) => {
  try {
    const { name, description, isPublic } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: 'Name is required.' });

    const ownerId = req.user._id || req.user.userId;
    if (!ownerId) return res.status(400).json({ message: 'Could not identify user. Please log in again.' });

    const playlist = await CollaborativePlaylist.create({
      name: name.trim(),
      description: description?.trim() || '',
      owner: ownerId,
      isPublic: Boolean(isPublic),
    });

    await playlist.populate('owner', 'name email');
    return res.status(201).json(playlist);
  } catch (error) {
    console.error('[Collaborative] Create error:', error.message, error.stack?.split('\n')[1]);
    return res.status(500).json({ message: 'Could not create playlist.', error: error.message });
  }
});

// ─── Get my collaborative playlists ──────────────────────
router.get('/mine', authenticate, async (req, res) => {
  try {
    const userId = req.user._id || req.user.userId;
    const playlists = await CollaborativePlaylist.find({
      $or: [{ owner: userId }, { collaborators: userId }],
    })
      .populate('owner', 'name')
      .populate('collaborators', 'name')
      .populate({ path: 'songs.song', select: 'title artist genre coverImageUrl audioUrl duration' })
      .populate({ path: 'songs.addedBy', select: 'name' })
      .sort('-updatedAt');

    return res.json(playlists);
  } catch (error) {
    console.error('[Collaborative] Mine error:', error.message);
    return res.status(500).json({ message: 'Could not load playlists.', error: error.message });
  }
});

// ─── Get single playlist by ID ────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const playlist = await CollaborativePlaylist.findById(req.params.id)
      .populate('owner', 'name email')
      .populate('collaborators', 'name email')
      .populate({ path: 'songs.song', populate: { path: 'artist', select: 'name' } })
      .populate({ path: 'songs.addedBy', select: 'name' });

    if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
    return res.json(playlist);
  } catch (error) {
    return res.status(500).json({ message: 'Could not load playlist.', error: error.message });
  }
});

// ─── Join via invite code ─────────────────────────────────
router.post('/join/:code', authenticate, async (req, res) => {
  try {
    const playlist = await CollaborativePlaylist.findOne({
      inviteCode: req.params.code.toUpperCase(),
    });

    if (!playlist) return res.status(404).json({ message: 'Invalid invite code.' });

    const userId = req.user._id || req.user.userId;
    const isOwner = String(playlist.owner) === String(userId);
    const isCollaborator = playlist.collaborators.some(c => String(c) === String(userId));

    if (isOwner || isCollaborator) {
      return res.json({ message: 'Already a member.', playlist });
    }

    playlist.collaborators.push(userId);
    await playlist.save();

    // Notify owner via WebSocket
    sendToUser(String(playlist.owner), {
      type: 'notification',
      data: { message: `Someone joined your playlist "${playlist.name}"` },
    });

    await playlist.populate('owner', 'name');
    return res.json({ message: `Joined "${playlist.name}"!`, playlist });
  } catch (error) {
    return res.status(500).json({ message: 'Could not join playlist.', error: error.message });
  }
});

// ─── Add song ─────────────────────────────────────────────
router.post('/:id/songs/:songId', authenticate, async (req, res) => {
  try {
    const playlist = await CollaborativePlaylist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });

    const userId = req.user._id || req.user.userId;
    const isMember =
      String(playlist.owner) === String(userId) ||
      playlist.collaborators.some(c => String(c) === String(userId));

    if (!isMember) return res.status(403).json({ message: 'Not a member of this playlist.' });

    const alreadyAdded = playlist.songs.some(s => String(s.song) === String(req.params.songId));
    if (alreadyAdded) return res.status(409).json({ message: 'Song already in playlist.' });

    playlist.songs.push({ song: req.params.songId, addedBy: userId });
    await playlist.save();

    // Notify all members via WebSocket
    const allMembers = [String(playlist.owner), ...playlist.collaborators.map(String)];
    allMembers.filter(id => id !== String(userId)).forEach(memberId => {
      sendToUser(memberId, {
        type: 'collab_update',
        data: { playlistId: playlist._id, playlistName: playlist.name, action: 'song_added' },
      });
    });

    return res.json({ message: 'Song added.', songCount: playlist.songs.length });
  } catch (error) {
    return res.status(500).json({ message: 'Could not add song.', error: error.message });
  }
});

// ─── Remove song ──────────────────────────────────────────
router.delete('/:id/songs/:songId', authenticate, async (req, res) => {
  try {
    const playlist = await CollaborativePlaylist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });

    const userId = req.user._id || req.user.userId;
    const isMember =
      String(playlist.owner) === String(userId) ||
      playlist.collaborators.some(c => String(c) === String(userId));
    if (!isMember) return res.status(403).json({ message: 'Not a member.' });

    playlist.songs = playlist.songs.filter(s => String(s.song) !== String(req.params.songId));
    await playlist.save();
    return res.json({ message: 'Song removed.', songCount: playlist.songs.length });
  } catch (error) {
    return res.status(500).json({ message: 'Could not remove song.', error: error.message });
  }
});

// ─── Leave playlist ───────────────────────────────────────
router.delete('/:id/leave', authenticate, async (req, res) => {
  try {
    const playlist = await CollaborativePlaylist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });

    if (String(playlist.owner) === String(req.user.userId)) {
      return res.status(400).json({ message: 'Owner cannot leave. Delete the playlist instead.' });
    }

    playlist.collaborators = playlist.collaborators.filter(c => String(c) !== String(req.user.userId));
    await playlist.save();
    return res.json({ message: 'Left playlist.' });
  } catch (error) {
    return res.status(500).json({ message: 'Could not leave playlist.', error: error.message });
  }
});

// ─── Delete playlist ──────────────────────────────────────
router.delete('/:id', authenticate, async (req, res) => {
  try {
    const playlist = await CollaborativePlaylist.findById(req.params.id);
    if (!playlist) return res.status(404).json({ message: 'Playlist not found.' });
    if (String(playlist.owner) !== String(req.user.userId)) {
      return res.status(403).json({ message: 'Only the owner can delete this playlist.' });
    }
    await playlist.deleteOne();
    return res.json({ message: 'Playlist deleted.' });
  } catch (error) {
    return res.status(500).json({ message: 'Could not delete playlist.', error: error.message });
  }
});

module.exports = router;