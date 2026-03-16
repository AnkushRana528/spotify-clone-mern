const cloudinary = require('cloudinary').v2;
const streamifier = require('streamifier');

// ─── Configure Cloudinary ─────────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Upload buffer to Cloudinary ──────────────────────────
function uploadToCloudinary(buffer, folder, resourceType = 'auto') {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        use_filename: true,
        unique_filename: true,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(stream);
  });
}

// ─── Upload audio file ────────────────────────────────────
async function uploadAudio(buffer, originalName) {
  const result = await uploadToCloudinary(
    buffer,
    'spotifyclone/songs',
    'video' // Cloudinary uses 'video' type for audio files
  );
  return {
    url:       result.secure_url,
    publicId:  result.public_id,
    duration:  Math.round(result.duration || 0),
  };
}

// ─── Upload cover image ───────────────────────────────────
async function uploadCover(buffer, originalName) {
  const result = await uploadToCloudinary(
    buffer,
    'spotifyclone/covers',
    'image'
  );
  return {
    url:      result.secure_url,
    publicId: result.public_id,
  };
}

// ─── Delete asset from Cloudinary ────────────────────────
async function deleteFromCloudinary(publicIdOrUrl, resourceType = 'image') {
  try {
    let publicId = publicIdOrUrl;
    // If it's a URL, extract the public ID
    if (publicIdOrUrl.startsWith('http')) {
      // e.g. https://res.cloudinary.com/cloud/video/upload/v123/spotifyclone/songs/file.mp3
      const match = publicIdOrUrl.match(/\/upload\/(?:v\d+\/)?(.+?)(?:\.\w+)?$/);
      if (match) publicId = match[1];
    }
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    console.log('[Cloudinary] Deleted:', publicId);
  } catch (err) {
    console.warn('[Cloudinary] Delete failed:', err.message);
  }
}

// ─── Check if Cloudinary is configured ───────────────────
function isCloudinaryConfigured() {
  return !!(
    process.env.CLOUDINARY_CLOUD_NAME &&
    process.env.CLOUDINARY_API_KEY &&
    process.env.CLOUDINARY_API_SECRET
  );
}

module.exports = {
  uploadAudio,
  uploadCover,
  deleteFromCloudinary,
  isCloudinaryConfigured,
};