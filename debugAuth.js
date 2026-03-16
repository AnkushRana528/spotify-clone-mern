// Quick test — shows exactly what error the routes are throwing
// Place in project root and run: node debugAuth.js
require('dotenv').config();
const mongoose = require('mongoose');

async function test() {
  await mongoose.connect(process.env.MONGODB_URI);
  const User = require('./models/User');
  
  const users = await User.find({}).select('-passwordHash').limit(3);
  console.log('\n=== User fields check ===');
  users.forEach(u => {
    console.log(`\nUser: ${u.name} (${u.role})`);
    console.log('  followedArtists:', Array.isArray(u.followedArtists) ? '✓ array[' + u.followedArtists.length + ']' : '✗ ' + typeof u.followedArtists);
    console.log('  likedSongs:     ', Array.isArray(u.likedSongs) ? '✓ array[' + u.likedSongs.length + ']' : '✗ ' + typeof u.likedSongs);
    console.log('  likedPlaylists: ', Array.isArray(u.likedPlaylists) ? '✓ array[' + u.likedPlaylists.length + ']' : '✗ ' + typeof u.likedPlaylists);
    console.log('  recentPlays:    ', Array.isArray(u.recentPlays) ? '✓ array[' + u.recentPlays.length + ']' : '✗ ' + typeof u.recentPlays);
    console.log('  queue:          ', Array.isArray(u.queue) ? '✓ array[' + u.queue.length + ']' : '✗ ' + typeof u.queue);
    console.log('  isVerified:     ', u.isVerified);
  });

  // Test the actual failing route — playback/queue
  console.log('\n=== Testing populate (like playback/queue route does) ===');
  try {
    const u = users[0];
    const populated = await User.findById(u._id)
      .populate({ path: 'queue', populate: { path: 'artist', select: 'name' } })
      .select('queue');
    console.log('populate queue: ✓', populated.queue?.length, 'items');
  } catch(e) {
    console.log('populate queue: ✗', e.message);
  }

  // Test recommendations
  console.log('\n=== Testing recommendations populate ===');
  try {
    const u = users.find(u => u.role === 'listener') || users[0];
    const populated = await User.findById(u._id)
      .select('likedSongs recentPlays')
      .populate('likedSongs', 'genre')
      .populate('recentPlays.song', 'genre');
    console.log('recommendations populate: ✓');
    console.log('  likedSongs:', populated.likedSongs?.length);
    console.log('  recentPlays:', populated.recentPlays?.length);
  } catch(e) {
    console.log('recommendations populate: ✗', e.message);
  }

  await mongoose.disconnect();
  console.log('\nDone. Share this output to diagnose the issue.');
}

test().catch(e => { console.error('Fatal:', e.message); process.exit(1); });