/**
 * testPlayback.js — run: node testPlayback.js
 * Tests the playback routes directly against your DB
 */
require('dotenv').config();
const mongoose = require('mongoose');

async function test() {
  console.log('\n=== Playback Route Diagnostics ===\n');

  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✓ MongoDB connected');

  // Test User model fields
  const User = require('./models/User');
  const users = await User.find({}).select('name role queue recentPlays').limit(3);
  
  console.log('\nUser field check:');
  users.forEach(u => {
    console.log(`  ${u.name} (${u.role}):`);
    console.log(`    queue type: ${typeof u.queue} isArray: ${Array.isArray(u.queue)} length: ${u.queue?.length}`);
    console.log(`    recentPlays type: ${typeof u.recentPlays} isArray: ${Array.isArray(u.recentPlays)} length: ${u.recentPlays?.length}`);
  });

  // Simulate what /api/playback/queue does
  console.log('\nSimulating /api/playback/queue:');
  try {
    const u = users[0];
    const populated = await User.findById(u._id)
      .populate({ path: 'queue', populate: { path: 'artist', select: 'name email role' } })
      .select('queue');
    console.log('  ✓ populate queue worked, items:', populated?.queue?.length);
  } catch(e) {
    console.log('  ✗ populate queue FAILED:', e.message);
  }

  // Simulate what /api/playback/recent does  
  console.log('\nSimulating /api/playback/recent:');
  try {
    const u = users[0];
    const populated = await User.findById(u._id)
      .populate({ path: 'recentPlays.song', populate: { path: 'artist', select: 'name email role' } })
      .select('recentPlays');
    console.log('  ✓ populate recentPlays worked, items:', populated?.recentPlays?.length);
  } catch(e) {
    console.log('  ✗ populate recentPlays FAILED:', e.message);
  }

  // Check Song model
  console.log('\nSong model check:');
  try {
    const Song = require('./models/Song');
    const count = await Song.countDocuments();
    console.log('  ✓ Songs in DB:', count);
  } catch(e) {
    console.log('  ✗ Song model FAILED:', e.message);
  }

  await mongoose.disconnect();
  console.log('\n=== Done ===\n');
}

test().catch(e => { console.error('Fatal:', e.message); process.exit(1); });