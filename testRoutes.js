const fs = require('fs');
const content = fs.readFileSync('./server.js', 'utf8');
console.log('\n=== Routes in your server.js ===');
const matches = content.match(/app\.use\(['"\/][^)]+\)/g) || [];
matches.forEach(m => console.log(' ', m));
console.log('\n=== Has playback route:', content.includes('playback'));
console.log('=== Has collaborative route:', content.includes('collaborative'));
console.log('=== Has admin route:', content.includes('adminRoutes'));
console.log('=== Uses http.createServer:', content.includes('http.createServer'));