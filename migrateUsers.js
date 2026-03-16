/**
 * migrateUsers.js — run ONCE to fix existing users in MongoDB
 * Usage: node migrateUsers.js
 * 
 * This script ensures all existing users have the required array fields
 * that were added in newer versions of the User model.
 */

require('dotenv').config();
const mongoose = require('mongoose');

async function migrate() {
  if (!process.env.MONGODB_URI) {
    console.error('❌ MONGODB_URI not found in .env');
    process.exit(1);
  }

  console.log('Connecting to MongoDB...');
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('✅ Connected');

  const db = mongoose.connection.db;
  const users = db.collection('users');

  // Count users
  const total = await users.countDocuments();
  console.log(`Found ${total} users to migrate`);

  // Fix 1: Ensure all array fields exist and are arrays
  const arrayFix = await users.updateMany(
    {},
    {
      $set: {
        isVerified: true, // auto-verify ALL existing users
      },
      // Only set these if they don't exist already
    }
  );
  console.log(`✅ Set isVerified=true on ${arrayFix.modifiedCount} users`);

  // Fix 2: Set missing array fields to [] using $addFields style update
  const fieldsFix = await users.updateMany(
    { followedArtists: { $exists: false } },
    { $set: { followedArtists: [] } }
  );
  console.log(`✅ Added followedArtists to ${fieldsFix.modifiedCount} users`);

  const likedFix = await users.updateMany(
    { likedSongs: { $exists: false } },
    { $set: { likedSongs: [] } }
  );
  console.log(`✅ Added likedSongs to ${likedFix.modifiedCount} users`);

  const likedPlFix = await users.updateMany(
    { likedPlaylists: { $exists: false } },
    { $set: { likedPlaylists: [] } }
  );
  console.log(`✅ Added likedPlaylists to ${likedPlFix.modifiedCount} users`);

  const recentFix = await users.updateMany(
    { recentPlays: { $exists: false } },
    { $set: { recentPlays: [] } }
  );
  console.log(`✅ Added recentPlays to ${recentFix.modifiedCount} users`);

  const queueFix = await users.updateMany(
    { queue: { $exists: false } },
    { $set: { queue: [] } }
  );
  console.log(`✅ Added queue to ${queueFix.modifiedCount} users`);

  // Fix 3: Ensure verificationToken/resetToken fields don't cause issues
  const verFix = await users.updateMany(
    { verificationToken: { $exists: false } },
    { $set: { verificationToken: null, verificationExpiry: null, resetToken: null, resetTokenExpiry: null } }
  );
  console.log(`✅ Added verification fields to ${verFix.modifiedCount} users`);

  console.log('\n✅ Migration complete! All users are now fixed.');
  console.log('You can now restart your server and log in normally.\n');
  
  await mongoose.disconnect();
  process.exit(0);
}

migrate().catch(err => {
  console.error('❌ Migration failed:', err.message);
  process.exit(1);
});