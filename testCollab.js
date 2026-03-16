/**
 * testCollab.js — run from project root: node testCollab.js
 * Diagnoses the collaborative playlist 500 error
 */
require('dotenv').config();
const mongoose = require('mongoose');

async function test() {
  console.log('\n=== Collaborative Playlist Diagnostics ===\n');
  
  // Test 1: Model
  try {
    const CP = require('./models/CollaborativePlaylist');
    console.log('✓ CollaborativePlaylist model loaded');
    console.log('  Fields:', Object.keys(CP.schema.paths).filter(f => !f.startsWith('_')).join(', '));
  } catch(e) {
    console.log('✗ Model FAILED:', e.message);
    console.log('  → Check that models/CollaborativePlaylist.js exists');
    return;
  }

  // Test 2: Route file
  try {
    // Just check the auth import line
    const fs = require('fs');
    const routeContent = fs.readFileSync('./routes/collaborative.js', 'utf8');
    const authLine = routeContent.split('\n').find(l => l.includes('middleware/auth'));
    console.log('✓ Route file exists');
    console.log('  Auth import:', authLine?.trim());
    if (authLine?.includes('auth-shim')) {
      console.log('  ✗ ERROR: Still using auth-shim! Replace routes/collaborative.js with the new file.');
    } else {
      console.log('  ✓ Auth import looks correct');
    }
  } catch(e) {
    console.log('✗ Route FAILED:', e.message);
    return;
  }

  // Test 3: DB connection + create test
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✓ MongoDB connected');
    
    const CP = require('./models/CollaborativePlaylist');
    const count = await CP.countDocuments();
    console.log(`✓ CollaborativePlaylist collection has ${count} documents`);
    
  } catch(e) {
    console.log('✗ DB test FAILED:', e.message);
  }

  await mongoose.disconnect();
  console.log('\n=== Done ===\n');
}

test().catch(e => { console.error('Fatal:', e.message); process.exit(1); });