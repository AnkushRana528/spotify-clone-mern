// SpotifyClone — Full Featured App
// ─── DOM refs ────────────────────────────────────────────────
const logEl = document.getElementById('log');
const whoamiEl = document.getElementById('whoami');
const songGridEl = document.getElementById('songGrid');
const trendingGridEl = document.getElementById('trendingGrid');
const searchInputEl = document.getElementById('searchInput');
const genreFilterEl = document.getElementById('genreFilter');
const sortFilterEl = document.getElementById('sortFilter');
const songsPageInfoEl = document.getElementById('songsPageInfo');
const likedSongGridEl = document.getElementById('likedSongGrid');
const followingFeedGridEl = document.getElementById('followingFeedGrid');
const playlistGridEl = document.getElementById('playlistGrid');
const publicPlaylistGridEl = document.getElementById('publicPlaylistGrid');
const likedPublicPlaylistGridEl = document.getElementById('likedPublicPlaylistGrid');
const publicPlaylistDetailCardEl = document.getElementById('publicPlaylistDetailCard');
const publicPlaylistSearchEl = document.getElementById('publicPlaylistSearch');
const publicPlaylistSortEl = document.getElementById('publicPlaylistSort');
const albumGridEl = document.getElementById('albumGrid');
const recentGridEl = document.getElementById('recentGrid');
const recommendGridEl = document.getElementById('recommendGrid');
const queueGridEl = document.getElementById('queueGrid');
const queueCountLabelEl = document.getElementById('queueCountLabel');
const footerQueueCountEl = document.getElementById('footerQueueCount');
const artistListEl = document.getElementById('artistList');
const artistProfileCardEl = document.getElementById('artistProfileCard');
const artistStatsCardsEl = document.getElementById('artistStatsCards');
const artistTopSongsEl = document.getElementById('artistTopSongs');
const artistUploadSelect = document.getElementById('artistId');
const albumArtistSelect = document.getElementById('albumArtistId');
const nowPlayingTitleEl = document.getElementById('nowPlayingTitle');
const nowPlayingMetaEl = document.getElementById('nowPlayingMeta');
const nowPlayingCoverEl = document.getElementById('nowPlayingCover');
const nowCardTitleEl = document.getElementById('nowCardTitle');
const nowCardMetaEl = document.getElementById('nowCardMeta');
const nowCardStatsEl = document.getElementById('nowCardStats');
const audioPlayerEl = document.getElementById('audioPlayer');
const logoutBtnEl = document.getElementById('logoutBtn');
const globalSearchInputEl = document.getElementById('globalSearchInput');
const searchSongsGridEl = document.getElementById('searchSongsGrid');
const searchArtistsListEl = document.getElementById('searchArtistsList');
const searchAlbumsListEl = document.getElementById('searchAlbumsList');
const searchPlaylistsListEl = document.getElementById('searchPlaylistsList');
const lyricsPanelEl = document.getElementById('lyricsPanel');
const lyricsTitleEl = document.getElementById('lyricsTitle');
const lyricsContentEl = document.getElementById('lyricsContent');

// ─── App State ───────────────────────────────────────────────
const state = {
  token: localStorage.getItem('token') || null,
  user: (() => { try { return JSON.parse(localStorage.getItem('user') || 'null'); } catch { return null; } })(),
  likedSongIds: new Set(),
  playlists: [],
  albums: [],
  songFilters: { q: '', genre: '', sort: 'newest' },
  songsPagination: { page: 1, totalPages: 1 },
  followedArtistIds: new Set(),
  queue: [],
  publicPlaylists: [],
  likedPublicPlaylists: [],
  likedPlaylistIds: new Set(),
  currentSong: null,
  notifications: [],
  radioMode: false,
  playHistory: [],
};

// ─── Player State ────────────────────────────────────────────
const playerState = {
  queue: [], idx: 0, playing: false, shuffle: false,
  repeat: 'none', muted: false, volume: 0.8, liked: new Set(), seeking: false,
};

// ─── Helpers ─────────────────────────────────────────────────
const log = (message, payload) => {
  if (!logEl) return;
  const line = `[${new Date().toLocaleTimeString()}] ${message}`;
  logEl.textContent = `${line}\n${payload ? JSON.stringify(payload, null, 2) : ''}\n\n${logEl.textContent}`;
};

const persistAuth = () => {
  if (state.token && state.user) {
    localStorage.setItem('token', state.token);
    localStorage.setItem('user', JSON.stringify(state.user));
  }
};

const clearAuth = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  state.token = null;
  state.user = null;
};

const request = async (url, options = {}) => {
  const headers = { ...(options.headers || {}) };
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  const response = await fetch(url, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || 'Request failed');
  return data;
};

const applyRoleBasedUI = () => {
  const role = state.user?.role;
  const targetsByRole = {
    listener: ['discover', 'search', 'browse', 'explore', 'liked', 'followingFeed', 'artists', 'albums', 'playlists', 'collabPlaylists', 'recent', 'queue', 'recommend', 'radio', 'history', 'charts', 'analytics', 'dailyMix', 'profilePage', 'settings', 'artistPage', 'playlistPage', 'albumPage'],
    artist:   ['discover', 'search', 'browse', 'explore', 'artists', 'artistStudio', 'artistStats', 'scheduled', 'albums', 'playlists', 'collabPlaylists', 'recent', 'queue', 'upload', 'radio', 'charts', 'analytics', 'profilePage', 'settings', 'artistPage', 'albumPage'],
    admin:    ['discover', 'search', 'browse', 'explore', 'artists', 'albums', 'playlists', 'collabPlaylists', 'recent', 'queue', 'upload', 'admin', 'radio', 'charts', 'analytics', 'artistStats', 'scheduled', 'profilePage', 'settings', 'artistPage', 'albumPage'],
  };
  const allowed = new Set(targetsByRole[role] || []);
  document.querySelectorAll('.nav-btn[data-target]').forEach(btn => {
    btn.style.display = allowed.has(btn.dataset.target) ? '' : 'none';
  });
  document.querySelectorAll('.view').forEach(section => {
    if (!section.id) return;
    if (allowed.has(section.id) || section.id === 'discover') {
      section.dataset.roleHidden = '0';
    } else {
      section.dataset.roleHidden = '1';
      section.classList.remove('active');
    }
  });
};

const updateWhoAmI = () => {
  if (!state.user) { if (whoamiEl) whoamiEl.textContent = 'Not logged in'; document.body.removeAttribute('data-role'); return; }
  if (whoamiEl) whoamiEl.textContent = `Logged in as ${state.user.name} (${state.user.role})`;
  document.body.setAttribute('data-role', state.user.role);
  const h = new Date().getHours();
  const greeting = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const pageTitleEl = document.getElementById('pageTitle');
  if (pageTitleEl) pageTitleEl.textContent = `${greeting}, ${state.user.name.split(' ')[0]} 👋`;
};

const switchView = (viewId) => {
  document.querySelectorAll('.view').forEach(section => {
    if (section.dataset.roleHidden === '1') { section.classList.remove('active'); return; }
    section.classList.toggle('active', section.id === viewId);
  });
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.target === viewId);
  });
  // Mobile bottom nav sync
  document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.target === viewId);
  });
};

// ─── Notifications ───────────────────────────────────────────
async function loadNotifications() {
  if (!state.user) return;
  try {
    const payload = await request('/api/library/following-feed');
    const songs = (payload.items || []).slice(0, 8);
    state.notifications = songs;
    renderNotificationBell();
  } catch { /* silent fail */ }
}

function renderNotificationBell() {
  const badge = document.getElementById('notif-badge');
  const count = state.notifications.length;
  if (badge) {
    badge.textContent = count > 9 ? '9+' : count;
    badge.style.display = count > 0 ? 'flex' : 'none';
  }
}

function toggleNotifications() {
  const panel = document.getElementById('notif-panel');
  if (!panel) return;
  const isOpen = panel.classList.contains('open');
  panel.classList.toggle('open', !isOpen);
  if (!isOpen) renderNotificationsPanel();
}

function renderNotificationsPanel() {
  const list = document.getElementById('notif-list');
  if (!list) return;
  if (!state.notifications.length) {
    list.innerHTML = '<div class="notif-empty">No new releases from artists you follow.</div>';
    return;
  }
  list.innerHTML = state.notifications.map(song => `
    <div class="notif-item" data-id="${song._id}">
      <div class="notif-art">${song.coverImageUrl ? `<img src="${song.coverImageUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:4px">` : '🎵'}</div>
      <div class="notif-info">
        <div class="notif-title">${song.title}</div>
        <div class="notif-meta">New from ${song.artist?.name || 'Unknown'}</div>
      </div>
      <button class="notif-play-btn">▶</button>
    </div>
  `).join('');
  list.querySelectorAll('.notif-item').forEach((el, i) => {
    el.querySelector('.notif-play-btn').addEventListener('click', () => {
      playSong(state.notifications[i]);
      toggleNotifications();
    });
  });
}

// ─── Play History (analytics) ────────────────────────────────
function trackHistory(song) {
  state.playHistory.unshift({ song, playedAt: new Date() });
  if (state.playHistory.length > 50) state.playHistory.pop();
  renderPlayHistory();
}

function renderPlayHistory() {
  const el = document.getElementById('historyGrid');
  if (!el) return;
  if (!state.playHistory.length) { el.innerHTML = '<p style="color:var(--text-3)">No play history yet. Start listening!</p>'; return; }
  el.innerHTML = state.playHistory.slice(0, 20).map((entry, i) => {
    const s = entry.song;
    const ago = formatAgo(entry.playedAt);
    return `<div class="history-row">
      <div class="history-num">${i + 1}</div>
      <div class="qi-art">${s.coverImageUrl ? `<img src="${s.coverImageUrl}" style="width:34px;height:34px;object-fit:cover;border-radius:4px">` : '🎵'}</div>
      <div class="history-info">
        <div class="history-title">${s.title}</div>
        <div class="history-meta">${s.artist?.name || 'Unknown'} • ${ago}</div>
      </div>
      <div class="history-plays">▶ ${s.playCount || 0}</div>
    </div>`;
  }).join('');
  el.querySelectorAll('.history-row').forEach((row, i) => {
    row.style.cursor = 'pointer';
    row.addEventListener('click', () => playSong(state.playHistory[i].song));
  });
}

function formatAgo(date) {
  const s = Math.floor((Date.now() - date) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s/60)}m ago`;
  if (s < 86400) return `${Math.floor(s/3600)}h ago`;
  return `${Math.floor(s/86400)}d ago`;
}

// ─── Radio Mode ──────────────────────────────────────────────
async function startRadio(seedSong) {
  if (!state.user) { playerToast('Login to use radio'); return; }
  state.radioMode = true;
  updateRadioUI();
  playerToast(`📻 Radio started from "${seedSong.title}"`);
  try {
    // Get songs with same genre or artist for radio queue
    const params = new URLSearchParams({ limit: '20', sort: 'mostPlayed' });
    if (seedSong.genre) params.set('genre', seedSong.genre);
    const payload = await request(`/api/songs?${params}`);
    const radioSongs = (payload.items || [])
      .filter(s => s._id !== seedSong._id)
      .sort(() => Math.random() - 0.5)
      .slice(0, 15)
      .map(s => ({ _id: s._id, title: s.title, artist: s.artist?.name || 'Unknown', src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0 }));
    if (radioSongs.length) {
      playerState.queue = [
        { _id: seedSong._id, title: seedSong.title, artist: seedSong.artist?.name || 'Unknown', src: seedSong.audioUrl, cover: seedSong.coverImageUrl || null, duration: seedSong.duration || 0 },
        ...radioSongs
      ];
      playerState.idx = 0;
      playerState.shuffle = true;
      document.getElementById('btn-shuffle')?.classList.add('active');
      loadTrack(0, true);
      renderPlayerQueue();
    }
    // Update radio view
    const radioInfo = document.getElementById('radio-now-info');
    if (radioInfo) radioInfo.innerHTML = `
      <div class="radio-seed-art">${seedSong.coverImageUrl ? `<img src="${seedSong.coverImageUrl}" style="width:100%;height:100%;object-fit:cover">` : '🎵'}</div>
      <div>
        <div class="radio-seed-title">${seedSong.title}</div>
        <div class="radio-seed-sub">Radio • ${seedSong.genre || 'Mixed'} • ${radioSongs.length + 1} tracks queued</div>
      </div>
    `;
  } catch (err) {
    playerToast(`Radio error: ${err.message}`);
  }
}

function stopRadio() {
  state.radioMode = false;
  playerState.shuffle = false;
  document.getElementById('btn-shuffle')?.classList.remove('active');
  updateRadioUI();
  playerToast('📻 Radio stopped');
}

function updateRadioUI() {
  const btn = document.getElementById('radio-toggle-btn');
  if (btn) {
    btn.textContent = state.radioMode ? '⏹ Stop Radio' : '📻 Start Radio';
    btn.className = state.radioMode ? 'danger' : 'primary';
  }
}

// ─── Genre Browse ────────────────────────────────────────────
async function loadGenreBrowse() {
  const el = document.getElementById('genre-browse-grid');
  if (!el) return;
  try {
    const payload = await request('/api/songs?limit=100');
    const songs = payload.items || [];
    const genreMap = {};
    songs.forEach(s => {
      const g = s.genre || 'Unknown';
      if (!genreMap[g]) genreMap[g] = { count: 0, cover: null, color: genreColor(g) };
      genreMap[g].count++;
      if (s.coverImageUrl && !genreMap[g].cover) genreMap[g].cover = s.coverImageUrl;
    });
    const genres = Object.entries(genreMap).sort((a, b) => b[1].count - a[1].count);
    el.innerHTML = genres.map(([name, info]) => `
      <div class="genre-card" style="background:${info.color}" data-genre="${name}">
        ${info.cover ? `<img src="${info.cover}" class="genre-cover" alt="">` : ''}
        <div class="genre-name">${name}</div>
        <div class="genre-count">${info.count} songs</div>
      </div>
    `).join('');
    el.querySelectorAll('.genre-card').forEach(card => {
      card.addEventListener('click', () => {
        state.songFilters.genre = card.dataset.genre;
        genreFilterEl.value = card.dataset.genre;
        switchView('discover');
        loadSongs();
        playerToast(`Browsing ${card.dataset.genre}`);
      });
    });
  } catch (err) { log(`Genre browse error: ${err.message}`); }
}

function genreColor(genre) {
  const colors = {
    'Pop': 'linear-gradient(135deg,#e91e8c,#8b00ff)',
    'Hip-Hop': 'linear-gradient(135deg,#ff6b00,#ff0080)',
    'Rock': 'linear-gradient(135deg,#1a1a2e,#e94560)',
    'Electronic': 'linear-gradient(135deg,#0f3460,#533483)',
    'R&B': 'linear-gradient(135deg,#6a0572,#ab47bc)',
    'Jazz': 'linear-gradient(135deg,#1b4332,#40916c)',
    'Classical': 'linear-gradient(135deg,#2d2d2d,#7b7b7b)',
    'Country': 'linear-gradient(135deg,#7b4f12,#d4a017)',
    'Reggae': 'linear-gradient(135deg,#006400,#ffd700)',
    'Metal': 'linear-gradient(135deg,#1a1a1a,#4a0000)',
    'Punjabi': 'linear-gradient(135deg,#ff6b00,#ff4081)',
    'Bollywood': 'linear-gradient(135deg,#ff1744,#ff9100)',
  };
  return colors[genre] || `linear-gradient(135deg,hsl(${Math.abs(genre.charCodeAt(0)*7)%360},60%,35%),hsl(${Math.abs(genre.charCodeAt(0)*13)%360},50%,25%))`;
}

// ─── Artist Profile Page ─────────────────────────────────────
async function openArtistPage(artistId) {
  switchView('artistPage');
  const container = document.getElementById('artist-page-container');
  if (!container) return;
  container.innerHTML = '<div style="padding:40px;color:var(--text-3)">Loading artist...</div>';
  try {
    const payload = await request(`/api/artists/${artistId}/profile`);
    const artist = payload.artist || {};
    const songs = payload.latestSongs || [];
    const albums = payload.latestAlbums || [];
    const isFollowing = payload.isFollowing;
    if (isFollowing) state.followedArtistIds.add(artistId);
    else state.followedArtistIds.delete(artistId);

    container.innerHTML = `
      <div class="artist-page-hero">
        <div class="artist-page-avatar">${artist.name?.[0] || '🎤'}</div>
        <div class="artist-page-info">
          <div class="artist-page-verified">✓ Verified Artist</div>
          <h1 class="artist-page-name">${artist.name || 'Unknown Artist'}</h1>
          <div class="artist-page-stats">
            <span><strong>${payload.followerCount || 0}</strong> followers</span>
            <span><strong>${songs.length}</strong> songs</span>
            <span><strong>${albums.length}</strong> albums</span>
          </div>
          <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
            ${state.user?.role === 'listener' ? `<button id="ap-follow-btn" class="${isFollowing ? 'follow-btn following' : 'follow-btn'}">${isFollowing ? 'Following' : 'Follow'}</button>` : ''}
            <button id="ap-radio-btn" class="secondary" style="border-radius:20px;padding:8px 18px;font-size:13px">📻 Artist Radio</button>
          </div>
        </div>
      </div>
      <div style="padding:0 28px 32px">
        <h3 style="margin:24px 0 12px">🎵 Popular Songs</h3>
        <div id="ap-songs"></div>
        <h3 style="margin:24px 0 12px">💿 Albums</h3>
        <div id="ap-albums" class="song-grid"></div>
      </div>
    `;

    // Render songs as rows
    const apSongs = document.getElementById('ap-songs');
    if (songs.length) {
      apSongs.innerHTML = `<div class="song-list">${songs.map((s, i) => `
        <div class="song-row" data-idx="${i}">
          <div class="song-row-num">${i + 1}</div>
          <div class="song-row-art">${s.coverImageUrl ? `<img src="${s.coverImageUrl}" style="width:48px;height:48px;object-fit:cover">` : '🎵'}</div>
          <div class="song-row-info">
            <div class="song-row-title">${s.title}</div>
            <div class="song-row-artist">${s.genre || 'Unknown'} • ▶ ${s.playCount || 0}</div>
          </div>
          <div class="song-row-actions">
            <button class="icon-btn ap-play" title="Play">▶</button>
            <button class="icon-btn ap-queue" title="Add to queue">+Q</button>
          </div>
        </div>
      `).join('')}</div>`;
      apSongs.querySelectorAll('.song-row').forEach((row, i) => {
        row.querySelector('.ap-play').addEventListener('click', () => playSong(songs[i]));
        row.querySelector('.ap-queue').addEventListener('click', () => addSongToQueue(songs[i]._id));
        row.addEventListener('dblclick', () => playSong(songs[i]));
      });
    } else {
      apSongs.innerHTML = '<p style="color:var(--text-3)">No songs yet.</p>';
    }

    // Albums grid
    const apAlbums = document.getElementById('ap-albums');
    if (albums.length) {
      apAlbums.innerHTML = albums.map(a => `
        <div class="song-card">
          <div class="song-card-art">💿</div>
          <div class="song-card-title">${a.title}</div>
          <div class="song-card-meta">${a.trackCount || 0} tracks</div>
        </div>
      `).join('');
    } else {
      apAlbums.innerHTML = '<p style="color:var(--text-3)">No albums yet.</p>';
    }

    // Follow button
    const followBtn = document.getElementById('ap-follow-btn');
    if (followBtn) {
      followBtn.addEventListener('click', async () => {
        const isNowFollowing = state.followedArtistIds.has(artistId);
        try {
          const data = await request(`/api/artists/${artistId}/follow`, { method: isNowFollowing ? 'DELETE' : 'POST' });
          if (data.isFollowing) { state.followedArtistIds.add(artistId); followBtn.textContent = 'Following'; followBtn.className = 'follow-btn following'; }
          else { state.followedArtistIds.delete(artistId); followBtn.textContent = 'Follow'; followBtn.className = 'follow-btn'; }
          playerToast(data.message);
        } catch (err) { playerToast(err.message); }
      });
    }

    // Radio button
    document.getElementById('ap-radio-btn')?.addEventListener('click', () => {
      if (songs.length) startRadio(songs[0]);
      else playerToast('No songs available for radio');
    });

  } catch (err) {
    container.innerHTML = `<div style="padding:40px;color:var(--text-3)">Error: ${err.message}</div>`;
  }
}

// ─── Playback ────────────────────────────────────────────────
const trackPlayback = async (songId) => {
  if (!state.user || !songId) return;
  // Strip any non-hex chars and source map artifacts like ":1"
  const id = String(songId).split(':')[0].trim().replace(/[^a-f0-9]/gi, '');
  if (id.length !== 24) return; // must be valid MongoDB ObjectId
  try { await request(`/api/playback/played/${id}`, { method: 'POST' }); } catch {}
};

const playSong = (song) => {
  state.currentSong = song;
  const audio = document.getElementById('audio-el');
  if (audio) { audio.src = song.audioUrl; audio.load(); audio.play().catch(() => {}); }
  if (nowPlayingTitleEl) nowPlayingTitleEl.textContent = song.title;
  if (nowPlayingMetaEl) nowPlayingMetaEl.textContent = `${song.artist?.name || 'Unknown'} • ${song.genre || 'Unknown'}`;
  if (nowPlayingCoverEl) nowPlayingCoverEl.src = song.coverImageUrl || '';
  if (nowCardTitleEl) nowCardTitleEl.textContent = song.title;
  if (nowCardMetaEl) nowCardMetaEl.textContent = `${song.artist?.name || 'Unknown'} • ${song.genre || 'Unknown'}`;
  if (nowCardStatsEl) nowCardStatsEl.textContent = `Plays: ${song.playCount || 0}${song.album?.title ? ` • Album: ${song.album.title}` : ''}`;
  trackPlayback(String(song._id || '').split(':')[0]);
  trackHistory(song);
  const artEl = document.getElementById('p-art');
  if (artEl) artEl.innerHTML = song.coverImageUrl ? `<img src="${song.coverImageUrl}" alt="${song.title}" style="width:100%;height:100%;object-fit:cover">` : '🎵';
  const pTitle = document.getElementById('p-title');
  const pArtist = document.getElementById('p-artist');
  if (pTitle) pTitle.textContent = song.title || 'Unknown';
  if (pArtist) pArtist.textContent = song.artist?.name || 'Unknown';
  const existingIdx = playerState.queue.findIndex(t => t._id === song._id);
  if (existingIdx >= 0) { playerState.idx = existingIdx; }
  else {
    playerState.queue.push({ _id: song._id, title: song.title, artist: song.artist?.name || 'Unknown', src: song.audioUrl, cover: song.coverImageUrl || null, duration: song.duration || 0 });
    playerState.idx = playerState.queue.length - 1;
  }
  setPlaying(true);
  renderPlayerQueue();
};

const addSongToPlaylist = async (songId, playlistId) => {
  if (!playlistId) return;
  try { const data = await request(`/api/playlists/${playlistId}/songs/${songId}`, { method: 'POST' }); log('Playlist updated', data.message); await loadPlaylists(); await loadPublicPlaylists(); await loadLikedPublicPlaylists(); }
  catch (error) { log(`Add to playlist error: ${error.message}`); }
};

const addSongToAlbum = async (songId, albumId) => {
  if (!albumId) return;
  try { const data = await request(`/api/albums/${albumId}/songs/${songId}`, { method: 'POST' }); log('Album updated', data.message); await loadAlbums(); await loadSongs(); }
  catch (error) { log(`Add to album error: ${error.message}`); }
};

const toggleLikeSong = async (song) => {
  if (state.user?.role !== 'listener') { log('Like action is only available for listener accounts.'); return; }
  try {
    const isLiked = state.likedSongIds.has(song._id);
    if (isLiked) { await request(`/api/library/liked/${song._id}`, { method: 'DELETE' }); state.likedSongIds.delete(song._id); }
    else { await request(`/api/library/liked/${song._id}`, { method: 'POST' }); state.likedSongIds.add(song._id); }
    await loadSongs(); await loadLikedSongs(); await loadFollowingFeed();
  } catch (error) { log(`Like song error: ${error.message}`); }
};

const updateQueueLabels = () => {
  const label = `Queue: ${state.queue.length}`;
  if (queueCountLabelEl) queueCountLabelEl.textContent = label;
  if (footerQueueCountEl) footerQueueCountEl.textContent = label;
};

const loadAppQueue = async () => {
  if (!state.user) { state.queue = []; if (queueGridEl) queueGridEl.innerHTML = '<p>Login to use queue.</p>'; updateQueueLabels(); return; }
  try {
    const payload = await request('/api/playback/queue');
    state.queue = payload.items || [];
    if (queueGridEl) {
      renderSongs(state.queue, queueGridEl);
      queueGridEl.querySelectorAll('.song-card').forEach((card, index) => {
        const song = state.queue[index];
        const removeBtn = document.createElement('button');
        removeBtn.textContent = 'Remove'; removeBtn.className = 'secondary';
        removeBtn.addEventListener('click', async () => { await removeFromQueue(song._id); });
        card.querySelector('.row-actions')?.appendChild(removeBtn);
      });
    }
    updateQueueLabels();
  } catch (error) { log(`Load queue error: ${error.message}`); }
};

const addSongToQueue = async (songId) => {
  if (!state.user) { log('Login first to add songs to queue.'); return; }
  try { const data = await request(`/api/playback/queue/${songId}`, { method: 'POST' }); log(data.message); await loadAppQueue(); }
  catch (error) { log(`Add to queue error: ${error.message}`); }
};

const removeFromQueue = async (songId) => {
  try { const data = await request(`/api/playback/queue/${songId}`, { method: 'DELETE' }); log(data.message); await loadAppQueue(); }
  catch (error) { log(`Remove from queue error: ${error.message}`); }
};

const clearQueue = async () => {
  if (!state.user) { log('Login first to clear queue.'); return; }
  try { const data = await request('/api/playback/queue/clear', { method: 'POST' }); log(data.message); await loadAppQueue(); }
  catch (error) { log(`Clear queue error: ${error.message}`); }
};

const playNextFromQueue = async () => {
  if (!state.user) { log('Login first.'); return; }
  try {
    const payload = await request('/api/playback/queue/next', { method: 'POST' });
    if (payload.song) { playSong(payload.song); }
    await loadAppQueue();
  } catch (error) { log(`Play next queue error: ${error.message}`); }
};

const showLyricsForCurrentSong = async () => {
  if (!state.currentSong?._id) { if (lyricsTitleEl) lyricsTitleEl.textContent = 'Lyrics'; if (lyricsContentEl) lyricsContentEl.textContent = 'Play a song first.'; if (lyricsPanelEl) lyricsPanelEl.classList.remove('hidden'); return; }
  try {
    const payload = await request(`/api/songs/${state.currentSong._id}/lyrics`);
    if (lyricsTitleEl) lyricsTitleEl.textContent = `${payload.title} • ${payload.artist?.name || 'Unknown'}`;
    if (lyricsContentEl) lyricsContentEl.textContent = payload.hasLyrics ? payload.lyrics : 'No lyrics available.';
    if (lyricsPanelEl) lyricsPanelEl.classList.remove('hidden');
  } catch (error) { if (lyricsContentEl) lyricsContentEl.textContent = `Error: ${error.message}`; if (lyricsPanelEl) lyricsPanelEl.classList.remove('hidden'); }
};

const renderPublicPlaylistDetail = (playlist) => {
  if (!playlist) { publicPlaylistDetailCardEl.innerHTML = '<h3>Playlist Detail</h3><p>Select a playlist.</p>'; return; }
  const songsHtml = (playlist.songs || []).map(s => `<li><strong>${s.title}</strong> • ${s.artist?.name || 'Unknown'} • ▶ ${s.playCount || 0}</li>`).join('');
  publicPlaylistDetailCardEl.innerHTML = `<h3>${playlist.name}</h3><p>By ${playlist.owner?.name || 'Unknown'} • ${playlist.songCount || 0} songs • ❤️ ${playlist.likeCount || 0}</p><ul class="compact-list">${songsHtml || '<li>No songs yet.</li>'}</ul>`;
};

const toggleLikePlaylist = async (playlist) => {
  if (!state.user) { log('Login first.'); return; }
  const isLiked = state.likedPlaylistIds.has(playlist._id);
  try {
    const data = await request(`/api/playlists/${playlist._id}/like`, { method: isLiked ? 'DELETE' : 'POST' });
    if (data.isLiked) state.likedPlaylistIds.add(playlist._id); else state.likedPlaylistIds.delete(playlist._id);
    await loadPublicPlaylists(); await loadLikedPublicPlaylists(); await loadPublicPlaylistDetail(playlist._id);
  } catch (error) { log(`Playlist like error: ${error.message}`); }
};

const renderPublicPlaylists = (playlists) => {
  publicPlaylistGridEl.innerHTML = '';
  if (!playlists.length) { publicPlaylistGridEl.innerHTML = '<p>No public playlists found.</p>'; return; }
  playlists.forEach(playlist => {
    const card = document.createElement('article'); card.className = 'song-card';
    const songsHtml = (playlist.songs || []).slice(0, 4).map(s => `<li>${s.title} • ${s.artist?.name || 'Unknown'}</li>`).join('');
    card.innerHTML = `<h3>${playlist.name}</h3><p>By ${playlist.owner?.name || 'Unknown'} • ${playlist.songCount || 0} songs • ❤️ ${playlist.likeCount || 0}</p><ul>${songsHtml || '<li>No songs yet.</li>'}</ul><div class="row-actions"><button class="view-btn secondary">View</button><button class="like-btn secondary">${state.likedPlaylistIds.has(playlist._id) ? 'Unlike' : 'Like'}</button></div>`;
    card.querySelector('.view-btn').addEventListener('click', () => openPlaylistPage(playlist._id, playlist.name));
    card.querySelector('.like-btn').addEventListener('click', () => toggleLikePlaylist(playlist));
    publicPlaylistGridEl.appendChild(card);
  });
};

const renderLikedPublicPlaylists = (playlists) => {
  likedPublicPlaylistGridEl.innerHTML = '';
  if (!playlists.length) { likedPublicPlaylistGridEl.innerHTML = '<p>No liked playlists yet.</p>'; return; }
  playlists.forEach(playlist => {
    const card = document.createElement('article'); card.className = 'song-card';
    card.innerHTML = `<h3>${playlist.name}</h3><p>By ${playlist.owner?.name || 'Unknown'} • ${playlist.songCount || 0} songs</p><div class="row-actions"><button class="view-liked-btn secondary">View</button></div>`;
    card.querySelector('.view-liked-btn').addEventListener('click', () => openPlaylistPage(playlist._id, playlist.name));
    likedPublicPlaylistGridEl.appendChild(card);
  });
};

const loadPublicPlaylistDetail = async (playlistId) => {
  try { const payload = await request(`/api/playlists/public/${playlistId}`); renderPublicPlaylistDetail(payload); }
  catch (error) { log(`Load public playlist detail error: ${error.message}`); }
};

const loadPublicPlaylists = async () => {
  try {
    const params = new URLSearchParams();
    const q = publicPlaylistSearchEl?.value.trim(); const sort = publicPlaylistSortEl?.value;
    if (q) params.set('q', q); if (sort) params.set('sort', sort);
    const playlists = await request(`/api/playlists/public${params.toString() ? `?${params}` : ''}`);
    state.publicPlaylists = playlists; renderPublicPlaylists(playlists);
  } catch (error) { log(`Load public playlists error: ${error.message}`); }
};

const loadLikedPublicPlaylists = async () => {
  if (!state.user) { if (likedPublicPlaylistGridEl) likedPublicPlaylistGridEl.innerHTML = '<p>Login to view liked playlists.</p>'; return; }
  try {
    const playlists = await request('/api/playlists/liked');
    state.likedPublicPlaylists = playlists; state.likedPlaylistIds = new Set(playlists.map(p => p._id)); renderLikedPublicPlaylists(playlists);
  } catch (error) { log(`Load liked public playlists error: ${error.message}`); }
};

const runGlobalSearch = async () => {
  const q = globalSearchInputEl?.value.trim();
  if (!q) { if (searchSongsGridEl) searchSongsGridEl.innerHTML = '<p>Enter a search keyword.</p>'; return; }
  try {
    const payload = await request(`/api/songs/search/all?q=${encodeURIComponent(q)}`);
    renderSongs(payload.songs || [], searchSongsGridEl);
    if (searchArtistsListEl) searchArtistsListEl.innerHTML = (payload.artists || []).length ? payload.artists.map(a => `<li class="search-artist-item" data-id="${a._id}" style="cursor:pointer"><strong>${a.name}</strong> <span style="color:var(--text-3)">${a.email}</span></li>`).join('') : '<li>No artists found.</li>';
    if (searchAlbumsListEl) searchAlbumsListEl.innerHTML = (payload.albums || []).length ? payload.albums.map(a => `<li><strong>${a.title}</strong> • ${a.artist?.name || 'Unknown'}</li>`).join('') : '<li>No albums found.</li>';
    if (searchPlaylistsListEl) searchPlaylistsListEl.innerHTML = (payload.playlists || []).length ? payload.playlists.map(p => `<li><strong>${p.name}</strong> • ${p.songCount || 0} songs</li>`).join('') : '<li>No playlists found.</li>';
    // Wire artist click → artist page
    searchArtistsListEl?.querySelectorAll('.search-artist-item').forEach(li => {
      li.addEventListener('click', () => openArtistPage(li.dataset.id));
    });
    log('Search done', { q, songs: payload.songs?.length || 0 });
  } catch (error) { log(`Search error: ${error.message}`); }
};

const renderSongs = (songs, targetEl) => {
  if (!targetEl) return;
  targetEl.innerHTML = '';
  if (!songs.length) { targetEl.innerHTML = '<p style="color:var(--text-3);padding:12px 0">No songs found.</p>'; return; }
  songs.forEach(song => {
    const card = document.createElement('article'); card.className = 'song-card';
    const isLiked = state.likedSongIds.has(song._id);
    const isCurrent = state.currentSong?._id === song._id;
    card.innerHTML = `
      <div class="song-card-art${isCurrent ? ' playing' : ''}">
        ${song.coverImageUrl ? `<img src="${song.coverImageUrl}" alt="${song.title}">` : '<span style="font-size:48px">🎵</span>'}
        <div class="play-overlay"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></div>
      </div>
      <div class="song-card-title">${song.title}</div>
      <div class="song-card-meta">${song.artist?.name || 'Unknown'} • ${song.genre || 'Unknown'}</div>
      <div class="row-actions" style="margin-top:8px">
        <button class="primary play-btn" style="padding:6px 12px;font-size:12px">▶ Play</button>
        <button class="secondary radio-btn" style="padding:6px 10px;font-size:11px">📻</button>
      </div>
    `;
    card.querySelector('.play-btn').addEventListener('click', e => { e.stopPropagation(); playSong(song); });
    card.querySelector('.radio-btn').addEventListener('click', e => { e.stopPropagation(); startRadio(song); switchView('radio'); });
    card.querySelector('.song-card-art').addEventListener('click', () => playSong(song));

    if (state.user?.role === 'listener') {
      const likeBtn = document.createElement('button');
      likeBtn.className = isLiked ? 'icon-btn liked' : 'icon-btn';
      likeBtn.textContent = isLiked ? '♥' : '♡'; likeBtn.title = isLiked ? 'Unlike' : 'Like';
      likeBtn.addEventListener('click', () => toggleLikeSong(song));
      card.querySelector('.row-actions').appendChild(likeBtn);
    }
    if (state.user) {
      const qBtn = document.createElement('button'); qBtn.className = 'icon-btn'; qBtn.title = 'Add to queue'; qBtn.textContent = '+';
      qBtn.addEventListener('click', () => addSongToQueue(song._id));
      card.querySelector('.row-actions').appendChild(qBtn);
      const sel = document.createElement('select');
      sel.innerHTML = '<option value="">+ Playlist</option>';
      state.playlists.forEach(p => { const o = document.createElement('option'); o.value = p._id; o.textContent = p.name; sel.appendChild(o); });
      sel.addEventListener('change', () => addSongToPlaylist(song._id, sel.value));
      card.querySelector('.row-actions').appendChild(sel);

      // ✅ Add to Collaborative Playlist dropdown
      if (state.collabPlaylists?.length) {
        const collabSel = document.createElement('select');
        collabSel.innerHTML = '<option value="">🤝 Collab</option>';
        state.collabPlaylists.forEach(p => {
          const o = document.createElement('option');
          o.value = p._id; o.textContent = p.name;
          collabSel.appendChild(o);
        });
        collabSel.addEventListener('change', async () => {
          if (!collabSel.value) return;
          try {
            await request(`/api/collaborative/${collabSel.value}/songs/${song._id}`, { method: 'POST' });
            playerToast(`Added to "${collabSel.options[collabSel.selectedIndex].text}" 🤝`);
          } catch (err) { playerToast(err.message); }
          collabSel.value = '';
        });
        card.querySelector('.row-actions').appendChild(collabSel);
      }
    }
    if (state.user && (state.user.role === 'admin' || state.user.role === 'artist')) {
      const albumSel = document.createElement('select');
      albumSel.innerHTML = '<option value="">+ Album</option>';
      state.albums.forEach(a => { const o = document.createElement('option'); o.value = a._id; o.textContent = a.title; albumSel.appendChild(o); });
      albumSel.addEventListener('change', () => addSongToAlbum(song._id, albumSel.value));
      card.querySelector('.row-actions').appendChild(albumSel);
    }
    if (state.user?.role === 'admin' || (state.user?.role === 'artist' && song.artist?._id === state.user.id)) {
      const del = document.createElement('button'); del.className = 'danger'; del.textContent = 'Delete'; del.style.cssText = 'padding:6px 10px;font-size:11px';
      del.addEventListener('click', async () => {
        if (!confirm(`Delete "${song.title}"?`)) return;
        try { await request(`/api/songs/${song._id}`, { method: 'DELETE' }); await loadSongs(); await loadLikedSongs(); await loadAlbums(); await loadAppQueue(); }
        catch (error) { log(`Delete error: ${error.message}`); }
      });
      card.querySelector('.row-actions').appendChild(del);
    }
    // Artist name click → artist page
    if (song.artist?._id) {
      const meta = card.querySelector('.song-card-meta');
      if (meta) { meta.style.cursor = 'pointer'; meta.addEventListener('click', e => { e.stopPropagation(); openArtistPage(song.artist._id); }); }
    }
    targetEl.appendChild(card);
  });
};

const renderPlaylists = (playlists) => {
  if (!playlistGridEl) return;
  playlistGridEl.innerHTML = '';
  if (!playlists.length) { playlistGridEl.innerHTML = '<p>No playlists yet.</p>'; return; }
  playlists.forEach(playlist => {
    const card = document.createElement('article'); card.className = 'song-card';
    const songs = playlist.songs || [];
    const songsHtml = songs.map((s, i) => `
      <li style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 0">
        <span style="font-size:12px;color:var(--text-3)">${i+1}. ${s.title}</span>
        <div style="display:flex;gap:4px">
          <button class="play-song-btn icon-btn" data-idx="${i}" title="Play from here" style="font-size:11px">▶</button>
          <button class="remove-song-btn icon-btn" data-song-id="${s._id}" data-playlist-id="${playlist._id}" style="font-size:11px">✕</button>
        </div>
      </li>`).join('');

    card.innerHTML = `
      <div class="song-card-art" style="font-size:40px">🎵</div>
      <div class="song-card-title">${playlist.name}</div>
      <div class="song-card-meta">${playlist.isPublic ? 'Public' : 'Private'} • ${songs.length} songs</div>
      <div class="row-actions" style="margin:8px 0 4px">
        <button class="primary pl-play-all-btn" style="padding:6px 14px;font-size:12px;border-radius:20px">▶ Play All</button>
        <button class="secondary pl-shuffle-btn" style="padding:6px 12px;font-size:12px;border-radius:20px">🔀</button>
      </div>
      <ul style="padding:4px 0;list-style:none;margin:0">${songsHtml || '<li style="font-size:12px;color:var(--text-3)">Empty playlist</li>'}</ul>`;

    // Play All — serial order
    card.querySelector('.pl-play-all-btn')?.addEventListener('click', () => {
      if (!songs.length) { playerToast('Playlist is empty'); return; }
      playerState.queue = songs.map(s => ({
        _id: s._id, title: s.title,
        artist: s.artist?.name || 'Unknown',
        src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0,
      }));
      playerState.idx = 0;
      playerState.shuffle = false;
      document.getElementById('btn-shuffle')?.classList.remove('active');
      loadTrack(0, true);
      renderPlayerQueue();
      playerToast(`Playing ${playlist.name} ▶`);
    });

    // Shuffle
    card.querySelector('.pl-shuffle-btn')?.addEventListener('click', () => {
      if (!songs.length) { playerToast('Playlist is empty'); return; }
      const shuffled = [...songs].sort(() => Math.random() - 0.5);
      playerState.queue = shuffled.map(s => ({
        _id: s._id, title: s.title,
        artist: s.artist?.name || 'Unknown',
        src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0,
      }));
      playerState.idx = 0; playerState.shuffle = true;
      document.getElementById('btn-shuffle')?.classList.add('active');
      loadTrack(0, true); renderPlayerQueue();
      playerToast(`Shuffling ${playlist.name} 🔀`);
    });

    // Play from specific song index
    card.querySelectorAll('.play-song-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!songs.length) return;
        const idx = Number(btn.dataset.idx);
        playerState.queue = songs.map(s => ({
          _id: s._id, title: s.title,
          artist: s.artist?.name || 'Unknown',
          src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0,
        }));
        playerState.idx = idx;
        playerState.shuffle = false;
        document.getElementById('btn-shuffle')?.classList.remove('active');
        loadTrack(idx, true);
        renderPlayerQueue();
      });
    });

    // Remove song
    card.querySelectorAll('.remove-song-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await request(`/api/playlists/${btn.dataset.playlistId}/songs/${btn.dataset.songId}`, { method: 'DELETE' }); await loadPlaylists(); await loadPublicPlaylists(); }
        catch (error) { log(`Remove from playlist error: ${error.message}`); }
      });
    });

    playlistGridEl.appendChild(card);
  });
};

const renderAlbums = (albums) => {
  if (!albumGridEl) return;
  albumGridEl.innerHTML = '';
  if (!albums.length) { albumGridEl.innerHTML = '<p>No albums yet.</p>'; return; }
  albums.forEach(album => {
    const card = document.createElement('article'); card.className = 'song-card';
    const songsHtml = (album.songs || []).map(s => `<li>${s.title} <button class="remove-album-song-btn icon-btn" data-song-id="${s._id}" data-album-id="${album._id}" style="font-size:11px">✕</button></li>`).join('');
    card.innerHTML = `<div class="song-card-art" style="font-size:40px">💿</div><div class="song-card-title">${album.title}</div><div class="song-card-meta">${album.artist?.name || 'Unknown'} • ${(album.songs || []).length} tracks</div><ul style="padding:8px 0;font-size:12px;color:var(--text-3)">${songsHtml || '<li>Empty</li>'}</ul>`;
    card.querySelectorAll('.remove-album-song-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try { await request(`/api/albums/${btn.dataset.albumId}/songs/${btn.dataset.songId}`, { method: 'DELETE' }); await loadAlbums(); await loadSongs(); }
        catch (error) { log(`Remove from album error: ${error.message}`); }
      });
    });
    albumGridEl.appendChild(card);
  });
};

// ─────────────────────────────────────────────────────────────
// PUBLIC PLAYLIST DETAIL VIEW (Community + Liked)
// ─────────────────────────────────────────────────────────────
function showPublicPlaylistDetail(playlist) {
  const detailEl = document.getElementById('publicPlaylistDetailCard');
  if (!detailEl) return;

  detailEl.innerHTML = `
    <h3 style="margin-bottom:8px">${playlist.name}</h3>
    <p style="color:var(--text-3);margin-bottom:16px">
      by ${playlist.owner?.name || 'Unknown'} • ${playlist.songCount || (playlist.songs?.length || 0)} songs
    </p>

    <div class="song-list" style="max-height:420px;overflow-y:auto">
      ${(playlist.songs || []).map((song, i) => `
        <div class="song-row" data-song-id="${song._id}" style="cursor:pointer">
          <div class="song-row-num">${i + 1}</div>
          <div class="song-row-art">
            ${song.coverImageUrl 
              ? `<img src="${song.coverImageUrl}" style="width:48px;height:48px;object-fit:cover;border-radius:4px">` 
              : '🎵'}
          </div>
          <div class="song-row-info">
            <div class="song-row-title">${song.title}</div>
            <div class="song-row-artist">${song.artist?.name || 'Unknown'}</div>
          </div>
          <button class="icon-btn play-btn" title="Play this song">▶</button>
        </div>
      `).join('')}
    </div>

    <div class="row-actions" style="margin-top:16px">
      <button class="primary" id="play-all-public-btn">▶ Play All</button>
    </div>
  `;

  // Play single song
  detailEl.querySelectorAll('.play-btn').forEach((btn, i) => {
    btn.addEventListener('click', (e) => {
      e.stopImmediatePropagation();
      playSong(playlist.songs[i]);
    });
  });

  // Play All button
  const playAllBtn = detailEl.querySelector('#play-all-public-btn');
  if (playAllBtn) {
    playAllBtn.addEventListener('click', () => {
      if (!playlist.songs?.length) return playerToast('No songs in this playlist');
      playerState.queue = playlist.songs.map(s => ({
        _id: s._id,
        title: s.title,
        artist: s.artist?.name || 'Unknown',
        src: s.audioUrl,
        cover: s.coverImageUrl || null,
        duration: s.duration || 0
      }));
      playerState.idx = 0;
      loadTrack(0, true);
      renderPlayerQueue();
      playerToast(`Now playing: ${playlist.name}`);
    });
  }

  // Optional: highlight the card
  document.querySelectorAll('#publicPlaylistGrid .song-card').forEach(c => {
    c.classList.toggle('active', c.dataset.id === playlist._id);
  });
}

const loadPlaylists = async () => {
  if (!state.user) { if (playlistGridEl) playlistGridEl.innerHTML = '<p>Login to use playlists.</p>'; state.playlists = []; return; }
  try { const playlists = await request('/api/playlists'); state.playlists = playlists; renderPlaylists(playlists); } catch (error) { log(`Load playlists error: ${error.message}`); }
};

const loadAlbums = async () => {
  try { const albums = await request('/api/albums'); state.albums = albums; renderAlbums(albums); } catch (error) { log(`Load albums error: ${error.message}`); }
};

const updateGenreOptions = (genres = []) => {
  if (!genreFilterEl) return;
  const selected = state.songFilters.genre || '';
  genreFilterEl.innerHTML = '<option value="">All genres</option>';
  genres.forEach(genre => { const o = document.createElement('option'); o.value = genre; o.textContent = genre; genreFilterEl.appendChild(o); });
  genreFilterEl.value = selected;
};

const updateSongsPageInfo = () => { if (songsPageInfoEl) songsPageInfoEl.textContent = `Page ${state.songsPagination.page} of ${state.songsPagination.totalPages}`; };

const loadTrendingSongs = async () => {
  try { const payload = await request('/api/songs/trending'); renderSongs(payload.items || [], trendingGridEl); } catch (error) { log(`Load trending error: ${error.message}`); }
};

const loadSongs = async () => {
  try {
    const params = new URLSearchParams({ page: String(state.songsPagination.page), limit: '12', sort: state.songFilters.sort });
    if (state.songFilters.q) params.set('q', state.songFilters.q);
    if (state.songFilters.genre) params.set('genre', state.songFilters.genre);
    const payload = await request(`/api/songs?${params}`);
    renderSongs(payload.items || [], songGridEl);
    state.songsPagination.totalPages = payload.totalPages || 1;
    updateSongsPageInfo(); updateGenreOptions(payload.genres || []);
  } catch (error) { log(`Load songs error: ${error.message}`); }
};

const loadLikedSongs = async () => {
  if (state.user?.role !== 'listener') { if (likedSongGridEl) likedSongGridEl.innerHTML = '<p style="color:var(--text-3)">Liked songs are for listener accounts.</p>'; return; }
  try { const songs = await request('/api/library/liked'); state.likedSongIds = new Set(songs.map(s => s._id)); renderSongs(songs, likedSongGridEl); } catch (error) { log(`Load liked songs error: ${error.message}`); }
};

const loadRecent = async () => {
  if (!state.user) { if (recentGridEl) recentGridEl.innerHTML = '<p>Login to see recent plays.</p>'; return; }
  try { const songs = await request('/api/playback/recent'); renderSongs(songs, recentGridEl); } catch (error) { log(`Load recent error: ${error.message}`); }
};

const loadFollowingFeed = async () => {
  if (state.user?.role !== 'listener') { if (followingFeedGridEl) followingFeedGridEl.innerHTML = '<p style="color:var(--text-3)">Following feed is for listener accounts.</p>'; return; }
  try { const payload = await request('/api/library/following-feed'); renderSongs(payload.items || [], followingFeedGridEl); } catch (error) { log(`Load following feed error: ${error.message}`); }
};

const loadRecommendations = async () => {
  if (!state.user) { if (recommendGridEl) recommendGridEl.innerHTML = '<p>Login to see recommendations.</p>'; return; }
  try { const payload = await request('/api/playback/recommendations'); renderSongs(payload.items || [], recommendGridEl); } catch (error) { log(`Load recommendations error: ${error.message}`); }
};

const loadArtistStats = async () => {
  if (state.user?.role !== 'artist') { if (artistStatsCardsEl) artistStatsCardsEl.innerHTML = '<p>Artist studio is for artist accounts.</p>'; return; }
  try {
    const payload = await request('/api/artists/me/stats');
    const stats = payload.overview || {};
    if (artistStatsCardsEl) artistStatsCardsEl.innerHTML = `
      <div class="stat-card green"><div class="stat-label">Songs</div><div class="stat-value">${stats.songCount || 0}</div></div>
      <div class="stat-card blue"><div class="stat-label">Albums</div><div class="stat-value">${stats.albumCount || 0}</div></div>
      <div class="stat-card pink"><div class="stat-label">Followers</div><div class="stat-value">${stats.followerCount || 0}</div></div>
      <div class="stat-card amber"><div class="stat-label">Uploads (30d)</div><div class="stat-value">${stats.recentUploads || 0}</div></div>
    `;
    if (artistTopSongsEl) artistTopSongsEl.innerHTML = (payload.topLikedSongs || []).length
      ? payload.topLikedSongs.map(s => `<li><strong>${s.title}</strong> • ❤️ ${s.likes}</li>`).join('')
      : '<li>No data yet.</li>';
  } catch (error) { log(`Load artist stats error: ${error.message}`); }
};

const loadArtistProfile = async (artistId) => {
  if (!state.user) { if (artistProfileCardEl) artistProfileCardEl.innerHTML = '<p>Login to view profiles.</p>'; return; }
  try {
    const payload = await request(`/api/artists/${artistId}/profile`);
    if (payload.isFollowing) state.followedArtistIds.add(artistId); else state.followedArtistIds.delete(artistId);
    if (artistProfileCardEl) artistProfileCardEl.innerHTML = `
      <div class="artist-profile-hero">
        <div class="artist-avatar">${payload.artist?.name?.[0] || '🎤'}</div>
        <div class="artist-name">${payload.artist?.name || 'Unknown'}</div>
        <div class="artist-followers">${payload.followerCount || 0} followers</div>
        ${state.user?.role === 'listener' ? `<button id="inline-follow-btn" class="${payload.isFollowing ? 'follow-btn following' : 'follow-btn'}" data-id="${artistId}">${payload.isFollowing ? 'Following' : 'Follow'}</button>` : ''}
        <button id="view-artist-page-btn" data-id="${artistId}" class="secondary" style="margin-top:8px;border-radius:20px">View Full Profile →</button>
      </div>
      <div style="margin-top:12px">
        <strong style="font-size:13px;color:var(--text-3)">Latest Songs</strong>
        <ul class="compact-list">${(payload.latestSongs || []).map(s => `<li>${s.title} • ▶ ${s.playCount || 0}</li>`).join('') || '<li>None yet</li>'}</ul>
      </div>
    `;
    document.getElementById('inline-follow-btn')?.addEventListener('click', async (e) => {
      const id = e.target.dataset.id;
      const isNow = state.followedArtistIds.has(id);
      try {
        const data = await request(`/api/artists/${id}/follow`, { method: isNow ? 'DELETE' : 'POST' });
        if (data.isFollowing) { state.followedArtistIds.add(id); e.target.textContent = 'Following'; e.target.className = 'follow-btn following'; }
        else { state.followedArtistIds.delete(id); e.target.textContent = 'Follow'; e.target.className = 'follow-btn'; }
        await loadFollowingFeed();
      } catch (err) { playerToast(err.message); }
    });
    document.getElementById('view-artist-page-btn')?.addEventListener('click', e => openArtistPage(e.target.dataset.id));
  } catch (error) { log(`Load artist profile error: ${error.message}`); }
};

const loadArtists = async () => {
  if (!artistListEl) return;
  try {
    const artists = await request('/api/artists');
    artistListEl.innerHTML = '';
    artists.forEach(artist => {
      const li = document.createElement('li');
      li.className = 'artist-list-item';
      li.innerHTML = `<div class="artist-list-avatar">${artist.name?.[0] || '🎤'}</div><div class="artist-list-info"><strong>${artist.name}</strong><span>${artist.followerCount || 0} followers</span></div>`;
      const actions = document.createElement('div'); actions.style.cssText = 'display:flex;gap:6px;margin-left:auto';
      const viewBtn = document.createElement('button'); viewBtn.className = 'secondary'; viewBtn.textContent = 'Profile'; viewBtn.style.cssText = 'padding:5px 10px;font-size:12px;border-radius:20px';
      viewBtn.addEventListener('click', () => { loadArtistProfile(artist._id); });
      const pageBtn = document.createElement('button'); pageBtn.className = 'primary'; pageBtn.textContent = 'View Page'; pageBtn.style.cssText = 'padding:5px 10px;font-size:12px;border-radius:20px';
      pageBtn.addEventListener('click', () => openArtistPage(artist._id));
      actions.appendChild(viewBtn); actions.appendChild(pageBtn);
      if (state.user?.role === 'listener') {
        const followBtn = document.createElement('button');
        followBtn.textContent = state.followedArtistIds.has(artist._id) ? 'Following' : 'Follow';
        followBtn.className = state.followedArtistIds.has(artist._id) ? 'follow-btn following' : 'follow-btn';
        followBtn.style.cssText = 'padding:5px 14px;font-size:12px';
        followBtn.addEventListener('click', async () => {
          const isNow = state.followedArtistIds.has(artist._id);
          try {
            const data = await request(`/api/artists/${artist._id}/follow`, { method: isNow ? 'DELETE' : 'POST' });
            if (data.isFollowing) { state.followedArtistIds.add(artist._id); followBtn.textContent = 'Following'; followBtn.className = 'follow-btn following'; }
            else { state.followedArtistIds.delete(artist._id); followBtn.textContent = 'Follow'; followBtn.className = 'follow-btn'; }
            await loadFollowingFeed();
          } catch (err) { playerToast(err.message); }
        });
        actions.appendChild(followBtn);
      }
      li.appendChild(actions); artistListEl.appendChild(li);
    });
    if (!artists.length) artistListEl.innerHTML = '<li>No artists found.</li>';
  } catch (error) { log(`Load artists error: ${error.message}`); }
};

const populateArtistSelect = async (targetSelect) => {
  if (!targetSelect) return;
  try { const artists = await request('/api/artists'); targetSelect.innerHTML = '<option value="">Me</option>'; artists.forEach(a => { const o = document.createElement('option'); o.value = a._id; o.textContent = `${a.name} (${a.email})`; targetSelect.appendChild(o); }); }
  catch (error) { log(`Load artist options error: ${error.message}`); }
};

const applySongFilters = async () => {
  if (searchInputEl) state.songFilters.q = searchInputEl.value.trim();
  if (genreFilterEl) state.songFilters.genre = genreFilterEl.value;
  if (sortFilterEl) state.songFilters.sort = sortFilterEl.value;
  state.songsPagination.page = 1; await loadSongs();
};

const clearSongFilters = async () => {
  state.songFilters = { q: '', genre: '', sort: 'newest' }; state.songsPagination.page = 1;
  if (searchInputEl) searchInputEl.value = ''; if (genreFilterEl) genreFilterEl.value = ''; if (sortFilterEl) sortFilterEl.value = 'newest';
  await loadSongs();
};

// ─── Admin Dashboard ─────────────────────────────────────────
async function loadAdminDashboard() {
  if (state.user?.role !== 'admin') return;
  try {
    const [songsData, artistsData] = await Promise.all([request('/api/songs?limit=100'), request('/api/artists')]);
    const allSongs = songsData.items || []; const allArtists = artistsData || [];
    const totalPlays = allSongs.reduce((s, song) => s + (song.playCount || 0), 0);
    const statSongs = document.getElementById('stat-songs'); const statArtists = document.getElementById('stat-artists'); const statPlays = document.getElementById('stat-plays');
    if (statSongs) statSongs.textContent = songsData.total || allSongs.length;
    if (statArtists) statArtists.textContent = allArtists.length;
    if (statPlays) statPlays.textContent = totalPlays.toLocaleString();
    try {
      const usersRes = await request('/api/admin/users');
      const statUsers = document.getElementById('stat-users'); if (statUsers) statUsers.textContent = usersRes.total || usersRes.length || '—';
      const tbody = document.getElementById('dashboard-users-body');
      if (tbody) {
        const users = (usersRes.items || usersRes || []);
        tbody.innerHTML = users.map(u => {
          const isAdmin = u.role === 'admin';
          const active = u.isVerified !== false;
          return '<tr data-id="' + u._id + '">' +
            '<td><strong>' + (u.name||'—') + '</strong></td>' +
            '<td style="color:var(--text-3);font-size:12px">' + (u.email||'—') + '</td>' +
            '<td><span class="role-badge ' + u.role + '">' + u.role + '</span></td>' +
            '<td style="color:var(--text-3);font-size:12px">' + (u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—') + '</td>' +
            '<td><span style="font-size:11px;color:' + (active ? 'var(--green)' : 'var(--accent-amber)') + '">' + (active ? '✓ Active' : '⚠ Suspended') + '</span></td>' +
            '<td>' + (isAdmin ? '<span style="font-size:11px;color:var(--text-4)">Protected</span>' :
              '<div style="display:flex;gap:4px;flex-wrap:wrap">' +
                '<select class="adm-role" data-id="' + u._id + '" style="padding:3px 6px;font-size:11px;border-radius:6px">' +
                  '<option value="listener"' + (u.role==='listener'?' selected':'') + '>Listener</option>' +
                  '<option value="artist"' + (u.role==='artist'?' selected':'') + '>Artist</option>' +
                '</select>' +
                '<button class="adm-suspend secondary" data-id="' + u._id + '" data-name="' + u.name + '" data-active="' + active + '" style="padding:3px 8px;font-size:11px;border-radius:6px">' + (active?'🔒 Suspend':'✓ Restore') + '</button>' +
                '<button class="adm-delete danger" data-id="' + u._id + '" data-name="' + u.name + '" style="padding:3px 8px;font-size:11px;border-radius:6px">🗑 Delete</button>' +
              '</div>') +
            '</td></tr>';
        }).join('');

        tbody.querySelectorAll('.adm-delete').forEach(btn => {
          btn.addEventListener('click', async () => {
            if (!confirm('Delete user "' + btn.dataset.name + '"?\n\nThis permanently deletes their account and all their content.')) return;
            try { const d = await request('/api/admin/users/' + btn.dataset.id, { method: 'DELETE' }); playerToast('✅ ' + d.message); loadAdminDashboard(); }
            catch (err) { playerToast('❌ ' + err.message); }
          });
        });

        tbody.querySelectorAll('.adm-role').forEach(sel => {
          sel.addEventListener('change', async () => {
            try { const d = await request('/api/admin/users/' + sel.dataset.id + '/role', { method: 'PATCH', body: JSON.stringify({ role: sel.value }) }); playerToast('✅ ' + d.message); }
            catch (err) { playerToast('❌ ' + err.message); }
          });
        });

        tbody.querySelectorAll('.adm-suspend').forEach(btn => {
          btn.addEventListener('click', async () => {
            const isActive = btn.dataset.active === 'true';
            if (!confirm((isActive ? 'Suspend' : 'Restore') + ' user "' + btn.dataset.name + '"?')) return;
            try { const d = await request('/api/admin/users/' + btn.dataset.id + '/suspend', { method: 'PATCH' }); playerToast('✅ ' + d.message); loadAdminDashboard(); }
            catch (err) { playerToast('❌ ' + err.message); }
          });
        });
      }
    } catch { const s = document.getElementById('stat-users'); if (s) s.textContent = '—'; }
    const topTracks = [...allSongs].sort((a, b) => (b.playCount || 0) - (a.playCount || 0)).slice(0, 8);
    const topTracksEl = document.getElementById('dashboard-top-tracks');
    if (topTracksEl) topTracksEl.innerHTML = topTracks.map((song, i) => `<div class="top-track"><div class="top-track-rank">${i + 1}</div><div class="qi-art" style="width:40px;height:40px;border-radius:6px;overflow:hidden;flex-shrink:0">${song.coverImageUrl ? `<img src="${song.coverImageUrl}" style="width:40px;height:40px;object-fit:cover">` : '🎵'}</div><div class="top-track-info"><div class="top-track-title">${song.title}</div><div class="top-track-artist">${song.artist?.name || 'Unknown'}</div></div><div class="top-track-plays">▶ ${(song.playCount || 0).toLocaleString()}</div></div>`).join('');
    const artistPlays = {}; allSongs.forEach(s => { const n = s.artist?.name || 'Unknown'; artistPlays[n] = (artistPlays[n] || 0) + (s.playCount || 0); });
    const topArtists = Object.entries(artistPlays).sort((a, b) => b[1] - a[1]).slice(0, 6); const maxPlays = topArtists[0]?.[1] || 1;
    const topArtistsEl = document.getElementById('dashboard-top-artists');
    if (topArtistsEl) topArtistsEl.innerHTML = topArtists.map(([name, plays]) => `<div class="bar-row"><div class="bar-label" title="${name}">${name}</div><div class="bar-track"><div class="bar-fill" style="width:${Math.round(plays/maxPlays*100)}%"></div></div><div class="bar-num">${plays.toLocaleString()}</div></div>`).join('');
  } catch (error) { log(`Admin dashboard error: ${error.message}`); }
}

// ─── Real-time Search ─────────────────────────────────────────
let _searchDebounce;
function setupRealTimeSearch() {
  const input = document.getElementById('globalSearchInput'); if (!input) return;
  input.addEventListener('input', () => { clearTimeout(_searchDebounce); _searchDebounce = setTimeout(async () => { if (input.value.trim().length >= 2) await runGlobalSearch(); }, 350); });
}

// ─── Close Lyrics ─────────────────────────────────────────────
function setupCloseLyrics() {
  const btn = document.getElementById('closeLyrics'); if (btn) btn.addEventListener('click', () => { const p = document.getElementById('lyricsPanel'); if (p) p.classList.add('hidden'); });
}

// ─── Forms ───────────────────────────────────────────────────
const loginFormEl = document.getElementById('loginForm');
if (loginFormEl) loginFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());
  try {
    const data = await request('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    state.token = data.token; state.user = data.user; state.followedArtistIds = new Set();
    persistAuth(); updateWhoAmI(); applyRoleBasedUI(); log('Login successful', data.user);
    if (state.user.role === 'admin') { await populateArtistSelect(artistUploadSelect); await populateArtistSelect(albumArtistSelect); }
    // Load common resources for all roles
await Promise.all([loadPlaylists(), loadPublicPlaylists(), loadLikedPublicPlaylists(), loadAlbums(), loadSongs(), loadTrendingSongs(), loadArtists()]);
// Load role-specific resources
const role2 = state.user?.role;
if (role2 === 'listener') await Promise.all([loadLikedSongs(), loadRecent(), loadRecommendations(), loadFollowingFeed(), loadAppQueue()]);
if (role2 === 'artist')   await Promise.all([loadArtistStats(), loadRecent(), loadAppQueue()]);
if (role2 === 'admin')    await Promise.all([loadRecent(), loadAppQueue()]);
    loadNotifications();
  } catch (error) { log(`Login error: ${error.message}`); }
});

const registerFormEl = document.getElementById('registerForm');
if (registerFormEl) registerFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  const payload = Object.fromEntries(new FormData(event.target).entries());
  try { const data = await request('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }); log('Registration successful', data.user); event.target.reset(); }
  catch (error) { log(`Register error: ${error.message}`); }
});

const songFormEl = document.getElementById('songForm');
if (songFormEl) songFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  const formData = new FormData(event.target);
  if (state.user?.role !== 'admin') formData.delete('artistId');
  try { await request('/api/songs', { method: 'POST', body: formData }); event.target.reset(); await loadSongs(); switchView('discover'); playerToast('Song uploaded! 🎵'); }
  catch (error) { log(`Upload error: ${error.message}`); }
});

const albumFormEl = document.getElementById('albumForm');
if (albumFormEl) albumFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.user) { log('Login first.'); return; }
  const formData = new FormData(event.target);
  // Remove coverImageUrl if it exists (we use file upload now)
  formData.delete('coverImageUrl');
  if (state.user.role !== 'admin') formData.delete('artistId');
  try {
    await request('/api/albums', { method: 'POST', body: formData });
    event.target.reset();
    // Reset file upload UI
    const nameEl = document.getElementById('albumCoverFileName');
    const preview = document.getElementById('albumCoverPreview');
    if (nameEl) nameEl.textContent = 'Click to choose cover image';
    if (preview) { preview.innerHTML = ''; preview.classList.add('hidden'); }
    await loadAlbums();
    playerToast('Album created! 💿');
  }
  catch (error) { log(`Create album error: ${error.message}`); }
});

const playlistFormEl = document.getElementById('playlistForm');
if (playlistFormEl) playlistFormEl.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!state.user) { log('Login first.'); return; }
  const formData = new FormData(event.target);
  const payload = { name: String(formData.get('name') || '').trim(), isPublic: formData.get('isPublic') === 'true' };
  try { await request('/api/playlists', { method: 'POST', body: JSON.stringify(payload) }); event.target.reset(); await loadPlaylists(); await loadPublicPlaylists(); playerToast('Playlist created! 🎵'); }
  catch (error) { log(`Create playlist error: ${error.message}`); }
});

// ─── Button Listeners ─────────────────────────────────────────
const wire = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
wire('loadArtists', loadArtists);
wire('loadArtistStats', loadArtistStats);
wire('loadArtistsForUpload', () => populateArtistSelect(artistUploadSelect));
wire('loadArtistsForAlbum', () => populateArtistSelect(albumArtistSelect));
wire('refreshSongs', async () => { await loadSongs(); await loadTrendingSongs(); });
wire('loadLikedSongs', loadLikedSongs);
wire('loadFollowingFeed', loadFollowingFeed);
wire('loadPlaylists', async () => { switchView('playlists'); await loadPlaylists(); });
wire('loadPublicPlaylists', async () => { switchView('playlists'); await loadPublicPlaylists(); });
wire('loadLikedPublicPlaylists', async () => { switchView('playlists'); await loadLikedPublicPlaylists(); });
wire('loadAlbums', loadAlbums);
wire('loadRecent', loadRecent);
wire('loadRecommendations', loadRecommendations);
wire('loadQueue', loadAppQueue);
wire('clearQueue', clearQueue);
wire('playNextQueue', playNextFromQueue);
wire('footerPlayNextQueue', playNextFromQueue);
wire('showLyrics', showLyricsForCurrentSong);
wire('runGlobalSearch', runGlobalSearch);
wire('applySongFilters', applySongFilters);
wire('clearSongFilters', clearSongFilters);
wire('notif-bell', toggleNotifications);
wire('radio-toggle-btn', () => { if (state.radioMode) stopRadio(); else playerToast('Play a song first, then start radio 📻'); });
wire('prevSongsPage', async () => { if (state.songsPagination.page <= 1) return; state.songsPagination.page--; await loadSongs(); });
wire('nextSongsPage', async () => { if (state.songsPagination.page >= state.songsPagination.totalPages) return; state.songsPagination.page++; await loadSongs(); });
if (logoutBtnEl) logoutBtnEl.addEventListener('click', () => { clearAuth(); window.location.href = '/login.html'; });
if (searchInputEl) searchInputEl.addEventListener('keydown', async e => { if (e.key === 'Enter') { e.preventDefault(); await applySongFilters(); } });
if (globalSearchInputEl) globalSearchInputEl.addEventListener('keydown', async e => { if (e.key === 'Enter') { e.preventDefault(); await runGlobalSearch(); } });
if (publicPlaylistSearchEl) publicPlaylistSearchEl.addEventListener('keydown', async e => { if (e.key === 'Enter') { e.preventDefault(); await loadPublicPlaylists(); } });
if (publicPlaylistSortEl) publicPlaylistSortEl.addEventListener('change', loadPublicPlaylists);

// ─── Auth guard ───────────────────────────────────────────────
if (!state.token || !state.user) { window.location.href = '/login.html'; }

// ─── Boot ─────────────────────────────────────────────────────
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    switchView(btn.dataset.target);
    if (btn.dataset.target === 'admin') loadAdminDashboard();
    if (btn.dataset.target === 'browse') loadGenreBrowse();
    if (btn.dataset.target === 'history') renderPlayHistory();
    if (btn.dataset.target === 'radio') updateRadioUI();
    if (btn.dataset.target === 'profilePage') openProfilePage();
    if (btn.dataset.target === 'settings') {}
    if (btn.dataset.target === 'charts') loadCharts();
    if (btn.dataset.target === 'analytics') {}
    if (btn.dataset.target === 'explore') loadExplorePage();
    if (btn.dataset.target === 'dailyMix') loadDailyMixes();
    if (btn.dataset.target === 'artistStats') loadArtistStreamingStats();
    if (btn.dataset.target === 'scheduled') loadScheduledReleases();
    if (btn.dataset.target === 'collabPlaylists') loadCollabPlaylists();
    if (btn.dataset.target === 'recent') loadRecent();
    if (btn.dataset.target === 'recommend') loadRecommendations();
    if (btn.dataset.target === 'liked') loadLikedSongs();
    if (btn.dataset.target === 'followingFeed') loadFollowingFeed();
    if (btn.dataset.target === 'queue') loadAppQueue();
    if (btn.dataset.target === 'playlists') { loadPlaylists(); loadPublicPlaylists(); }
    if (btn.dataset.target === 'albums') loadAlbums();
  });
});
document.querySelectorAll('.mobile-nav-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    switchView(btn.dataset.target);
    if (btn.dataset.target === 'admin') loadAdminDashboard();
    if (btn.dataset.target === 'browse') loadGenreBrowse();
    if (btn.dataset.target === 'liked') loadLikedSongs();
    if (btn.dataset.target === 'queue') loadAppQueue();
    if (btn.dataset.target === 'search') {} // search loads on type
  });
});

updateWhoAmI(); applyRoleBasedUI(); setupRealTimeSearch(); setupCloseLyrics();
// Boot: load only what's safe for all roles
loadSongs();
loadTrendingSongs();
loadArtists();
loadAlbums();
loadPublicPlaylists();
updateQueueLabels();
// Role-specific loads (won't 403)
if (state.user?.role === 'listener') {
  loadLikedSongs();
  loadFollowingFeed();
  loadLikedPublicPlaylists();
  loadRecommendations();
  loadRecent();
}
if (state.user) {
  loadPlaylists();
  loadAppQueue();
}
// Notifications use following-feed — listener only
if (state.user?.role === 'listener') {
  loadNotifications();
}
if (state.user?.role === 'artist') {
  loadArtistStats();
}
setTimeout(renderPlayHistory, 500);

// ─── Player ───────────────────────────────────────────────────
function initPlayer() {
  const audio = document.getElementById('audio-el'); if (!audio) return;
  audio.addEventListener('timeupdate', onTimeUpdate);
  audio.addEventListener('ended', onTrackEnded);
  audio.addEventListener('loadedmetadata', onMeta);
  const sb = document.getElementById('seekbar');
  if (sb) { sb.addEventListener('input', () => { onSeekInput(sb.value); fillRange(sb, 'seekbar'); }); sb.addEventListener('change', () => onSeekCommit(sb.value)); }
  const vb = document.getElementById('vol-slider');
  if (vb) { vb.addEventListener('input', () => setVolume(vb.value)); fillRange(vb, 'volbar'); }
  const pw = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
  pw('btn-play', togglePlay); pw('btn-prev', prevTrack); pw('btn-next', nextTrack);
  pw('btn-shuffle', toggleShuffle); pw('btn-repeat', cycleRepeat); pw('btn-mute', toggleMute);
  pw('btn-like', toggleLike); pw('btn-queue', toggleQueue); pw('btn-queue-close', toggleQueue);
  pw('btn-lyrics', showLyricsForCurrentSong);
  setVolume(80);
}

function playerLoadQueue(tracks, startIdx = 0) { playerState.queue = tracks; playerState.idx = startIdx; renderPlayerQueue(); loadTrack(playerState.idx); }
function playById(id) { const idx = playerState.queue.findIndex(t => t._id === id); if (idx >= 0) { playerState.idx = idx; loadTrack(idx, true); } }
window.Player = { loadQueue: playerLoadQueue, playById };

function togglePlay() {
  const audio = document.getElementById('audio-el'); if (!audio) return;
  if (playerState.playing || !audio.paused) { audio.pause(); setPlaying(false); } else { audio.play().catch(() => {}); setPlaying(true); }
}

function prevTrack() {
  const audio = document.getElementById('audio-el');
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  let idx = playerState.idx - 1; if (idx < 0) idx = playerState.queue.length - 1;
  playerState.idx = idx; loadTrack(idx, true);
}

function nextTrack() {
  if (state.radioMode && playerState.idx >= playerState.queue.length - 3) {
    playerToast('📻 Loading more radio tracks...'); // could fetch more here
  }
  let idx;
  if (playerState.shuffle) { do { idx = Math.floor(Math.random() * playerState.queue.length); } while (idx === playerState.idx && playerState.queue.length > 1); }
  else { idx = playerState.idx + 1; if (idx >= playerState.queue.length) idx = 0; }
  playerState.idx = idx; loadTrack(idx, true);
}

function toggleShuffle() { playerState.shuffle = !playerState.shuffle; document.getElementById('btn-shuffle')?.classList.toggle('active', playerState.shuffle); playerToast(playerState.shuffle ? 'Shuffle on 🔀' : 'Shuffle off'); }

function cycleRepeat() {
  const modes = ['none','all','one']; playerState.repeat = modes[(modes.indexOf(playerState.repeat)+1)%3];
  document.getElementById('btn-repeat')?.classList.toggle('active', playerState.repeat !== 'none');
  const ir = document.getElementById('icon-repeat'); const ir1 = document.getElementById('icon-repeat1');
  if (ir) ir.style.display = playerState.repeat === 'one' ? 'none' : 'block';
  if (ir1) ir1.style.display = playerState.repeat === 'one' ? 'block' : 'none';
  playerToast({none:'Repeat off',all:'Repeat all 🔁',one:'Repeat one 🔂'}[playerState.repeat]);
}

function toggleMute() {
  playerState.muted = !playerState.muted;
  const audio = document.getElementById('audio-el'); if (audio) audio.muted = playerState.muted;
  const vu = document.getElementById('icon-vol-up'); const vo = document.getElementById('icon-vol-off');
  if (vu) vu.style.display = playerState.muted ? 'none' : 'block';
  if (vo) vo.style.display = playerState.muted ? 'block' : 'none';
}

function setVolume(v) {
  playerState.volume = v / 100;
  const audio = document.getElementById('audio-el'); if (audio) audio.volume = playerState.volume;
  const vb = document.getElementById('vol-slider'); if (vb) fillRange(vb, 'volbar');
}

async function toggleLike() {
  const track = playerState.queue[playerState.idx]; if (!track) return;
  if (state.user?.role !== 'listener') { playerToast('Like is for listener accounts'); return; }
  const btn = document.getElementById('btn-like');
  const isLiked = playerState.liked.has(track._id) || state.likedSongIds.has(track._id);
  try {
    if (isLiked) { await request(`/api/library/liked/${track._id}`, { method: 'DELETE' }); playerState.liked.delete(track._id); state.likedSongIds.delete(track._id); if (btn) { btn.textContent = '♡'; btn.classList.remove('liked'); } playerToast('Removed from liked songs'); }
    else { await request(`/api/library/liked/${track._id}`, { method: 'POST' }); playerState.liked.add(track._id); state.likedSongIds.add(track._id); if (btn) { btn.textContent = '♥'; btn.classList.add('liked'); } playerToast('Saved to liked songs ❤️'); }
    loadLikedSongs();
  } catch (err) { playerToast(`Error: ${err.message}`); }
}

function toggleQueue() { const panel = document.getElementById('queue-panel'); const btn = document.getElementById('btn-queue'); if (!panel) return; panel.classList.toggle('open'); btn?.classList.toggle('active', panel.classList.contains('open')); }
function onSeekInput(v) { playerState.seeking = true; const audio = document.getElementById('audio-el'); const el = document.getElementById('p-elapsed'); if (el) el.textContent = fmtTime(audio.duration * v / 100 || 0); fillRange(document.getElementById('seekbar'), 'seekbar'); }
function onSeekCommit(v) { const audio = document.getElementById('audio-el'); if (audio.duration) audio.currentTime = audio.duration * v / 100; playerState.seeking = false; }
function onTimeUpdate() {
  if (playerState.seeking) return;
  const audio = document.getElementById('audio-el'); const pct = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
  const sb = document.getElementById('seekbar'); if (!sb) return; sb.value = pct; fillRange(sb, 'seekbar');
  const el = document.getElementById('p-elapsed'); if (el) el.textContent = fmtTime(audio.currentTime);
}
function onMeta() { const audio = document.getElementById('audio-el'); const el = document.getElementById('p-duration'); if (el) el.textContent = fmtTime(audio.duration); }
function onTrackEnded() {
  if (playerState.repeat === 'one') { const a = document.getElementById('audio-el'); a.currentTime = 0; a.play(); }
  else if (playerState.repeat === 'all' || playerState.idx < playerState.queue.length - 1) nextTrack();
  else setPlaying(false);
}
function loadTrack(idx, autoPlay = false) {
  const track = playerState.queue[idx]; if (!track) return;
  const pTitle = document.getElementById('p-title'); const pArtist = document.getElementById('p-artist');
  const pDur = document.getElementById('p-duration'); const pElap = document.getElementById('p-elapsed'); const sb = document.getElementById('seekbar');
  if (pTitle) pTitle.textContent = track.title || 'Unknown'; if (pArtist) pArtist.textContent = track.artist || 'Unknown';
  if (pDur) pDur.textContent = fmtTime(track.duration || 0); if (pElap) pElap.textContent = '0:00';
  if (sb) { sb.value = 0; fillRange(sb, 'seekbar'); }
  const artEl = document.getElementById('p-art'); if (artEl) artEl.innerHTML = track.cover ? `<img src="${track.cover}" alt="${track.title}" style="width:100%;height:100%;object-fit:cover">` : (track.emoji || '🎵');
  const likeBtn = document.getElementById('btn-like');
  if (likeBtn) { const isLiked = playerState.liked.has(track._id) || state.likedSongIds.has(track._id); likeBtn.textContent = isLiked ? '♥' : '♡'; likeBtn.classList.toggle('liked', isLiked); }
  const audio = document.getElementById('audio-el');
  if (track.src) { audio.src = track.src; audio.load(); if (autoPlay) audio.play().then(() => setPlaying(true)).catch(() => {}); }
  else if (autoPlay) setPlaying(true);
  // Track playback for history (only if valid MongoDB ID)
  if (track._id) {
    const rawId = String(track._id).trim().split(':')[0]; // strip any :linenum suffix
    trackPlayback(rawId);
  }
  state.currentSong = track;
  renderPlayerQueue();
  // Sync FSP/mini player
  setTimeout(() => {
    const fsp = document.getElementById('fullscreen-player');
    if (fsp && !fsp.classList.contains('hidden')) syncFullscreenPlayer();
    if (typeof _miniPlayerVisible !== 'undefined' && _miniPlayerVisible) updateMiniPlayer();
  }, 80);
}
function renderPlayerQueue() {
  const list = document.getElementById('qp-list'); if (!list) return;
  list.innerHTML = playerState.queue.map((t, i) => `<div class="qi ${i === playerState.idx ? 'active' : ''}" data-qi="${i}"><span class="qi-num">${i === playerState.idx ? '▶' : i + 1}</span><div class="qi-art">${t.cover ? `<img src="${t.cover}" style="width:34px;height:34px;border-radius:4px;object-fit:cover">` : (t.emoji || '🎵')}</div><div class="qi-info"><div class="qi-title">${t.title}</div><div class="qi-artist">${t.artist}</div></div><span class="qi-dur">${fmtTime(t.duration)}</span></div>`).join('');
  list.querySelectorAll('.qi[data-qi]').forEach(el => {
    el.draggable = true;
    el.addEventListener('click', () => jumpTo(Number(el.dataset.qi)));
  });
}
function jumpTo(idx) { playerState.idx = idx; loadTrack(idx, true); }
function setPlaying(v) {
  playerState.playing = v;
  document.getElementById('player')?.classList.toggle('playing', v);
  const ip = document.getElementById('icon-play'); const ipu = document.getElementById('icon-pause');
  if (ip) ip.style.display = v ? 'none' : 'block'; if (ipu) ipu.style.display = v ? 'block' : 'none';
}
function fmtTime(sec) { if (!sec || isNaN(sec)) return '0:00'; const m = Math.floor(sec/60), s = Math.floor(sec%60); return `${m}:${s.toString().padStart(2,'0')}`; }
function fillRange(el, type) {
  if (!el) return; const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.background = type === 'seekbar' ? `linear-gradient(to right,#1db954 ${pct}%,rgba(255,255,255,0.15) ${pct}%)` : `linear-gradient(to right,rgba(255,255,255,0.7) ${pct}%,rgba(255,255,255,0.15) ${pct}%)`;
}
let _toastTimer;
function playerToast(msg) { const el = document.getElementById('toast'); if (!el) return; el.textContent = msg; el.classList.add('show'); clearTimeout(_toastTimer); _toastTimer = setTimeout(() => el.classList.remove('show'), 2500); }
document.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  if (e.code === 'ArrowRight') { const a = document.getElementById('audio-el'); if (a) a.currentTime = Math.min((a.currentTime||0)+5, a.duration||0); }
  if (e.code === 'ArrowLeft') { const a = document.getElementById('audio-el'); if (a) a.currentTime = Math.max((a.currentTime||0)-5, 0); }
  if (e.code === 'ArrowUp') { const v = document.getElementById('vol-slider'); if (v) { v.value = Math.min(+v.value+5,100); setVolume(v.value); } }
  if (e.code === 'ArrowDown') { const v = document.getElementById('vol-slider'); if (v) { v.value = Math.max(+v.value-5,0); setVolume(v.value); } }
  if (e.code === 'KeyM') toggleMute();
  if (e.code === 'KeyN') nextTrack();
});
initPlayer();

// Close notification panel on outside click
document.addEventListener('click', (e) => {
  const panel = document.getElementById('notif-panel');
  const bell = document.getElementById('notif-bell');
  if (panel && !panel.contains(e.target) && e.target !== bell && !bell?.contains(e.target)) {
    panel.classList.remove('open');
  }
});
document.getElementById('notif-close')?.addEventListener('click', () => {
  document.getElementById('notif-panel')?.classList.remove('open');
});

// ═══════════════════════════════════════════════════════════
// CROSSFADE
// ═══════════════════════════════════════════════════════════
const crossfade = { enabled: false, duration: 3 }; // seconds

function setupCrossfade() {
  const audio = document.getElementById('audio-el');
  if (!audio) return;
  audio.addEventListener('timeupdate', () => {
    if (!crossfade.enabled || !audio.duration) return;
    const remaining = audio.duration - audio.currentTime;
    if (remaining <= crossfade.duration && remaining > 0) {
      const vol = (remaining / crossfade.duration) * playerState.volume;
      audio.volume = Math.max(0, vol);
    }
  });
}

function toggleCrossfade() {
  crossfade.enabled = !crossfade.enabled;
  const btn = document.getElementById('crossfade-toggle');
  if (btn) {
    btn.textContent = crossfade.enabled ? '⚡ Crossfade ON' : '⚡ Crossfade OFF';
    btn.className = crossfade.enabled ? 'primary' : 'secondary';
  }
  playerToast(crossfade.enabled ? `Crossfade ON (${crossfade.duration}s)` : 'Crossfade OFF');
}

function updateCrossfadeDuration(val) {
  crossfade.duration = Number(val);
  const label = document.getElementById('crossfade-duration-label');
  if (label) label.textContent = `${val}s`;
}

// ═══════════════════════════════════════════════════════════
// INFINITE SCROLL
// ═══════════════════════════════════════════════════════════
let _infiniteScrollObserver = null;

function setupInfiniteScroll() {
  const sentinel = document.getElementById('scroll-sentinel');
  if (!sentinel) return;
  if (_infiniteScrollObserver) _infiniteScrollObserver.disconnect();
  _infiniteScrollObserver = new IntersectionObserver(async (entries) => {
    if (entries[0].isIntersecting && state.songsPagination.page < state.songsPagination.totalPages) {
      state.songsPagination.page++;
      await loadMoreSongs();
    }
  }, { threshold: 0.1 });
  _infiniteScrollObserver.observe(sentinel);
}

async function loadMoreSongs() {
  const spinner = document.getElementById('scroll-spinner');
  if (spinner) spinner.style.display = 'flex';
  try {
    const params = new URLSearchParams({
      page: String(state.songsPagination.page),
      limit: '12',
      sort: state.songFilters.sort,
    });
    if (state.songFilters.q) params.set('q', state.songFilters.q);
    if (state.songFilters.genre) params.set('genre', state.songFilters.genre);
    const payload = await request(`/api/songs?${params}`);
    const songs = payload.items || [];
    state.songsPagination.totalPages = payload.totalPages || 1;
    updateSongsPageInfo();
    // Append cards instead of replacing
    songs.forEach(song => {
      const card = document.createElement('article');
      card.className = 'song-card';
      const isLiked = state.likedSongIds.has(song._id);
      card.innerHTML = `
        <div class="song-card-art">
          ${song.coverImageUrl ? `<img src="${song.coverImageUrl}" alt="${song.title}">` : '<span style="font-size:48px">🎵</span>'}
          <div class="play-overlay"><svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></div>
        </div>
        <div class="song-card-title">${song.title}</div>
        <div class="song-card-meta">${song.artist?.name || 'Unknown'} • ${song.genre || 'Unknown'}</div>
        <div class="row-actions" style="margin-top:8px">
          <button class="primary play-btn" style="padding:6px 12px;font-size:12px">▶ Play</button>
          <button class="secondary radio-btn" style="padding:6px 10px;font-size:11px">📻</button>
        </div>
      `;
      card.querySelector('.play-btn').addEventListener('click', e => { e.stopPropagation(); playSong(song); });
      card.querySelector('.radio-btn').addEventListener('click', e => { e.stopPropagation(); startRadio(song); switchView('radio'); });
      card.querySelector('.song-card-art').addEventListener('click', () => openSongModal(song));
      if (state.user?.role === 'listener') {
        const likeBtn = document.createElement('button');
        likeBtn.className = isLiked ? 'icon-btn liked' : 'icon-btn';
        likeBtn.textContent = isLiked ? '♥' : '♡';
        likeBtn.addEventListener('click', () => toggleLikeSong(song));
        card.querySelector('.row-actions').appendChild(likeBtn);
      }
      if (state.user) {
        const qBtn = document.createElement('button'); qBtn.className = 'icon-btn'; qBtn.textContent = '+'; qBtn.title = 'Queue';
        qBtn.addEventListener('click', () => addSongToQueue(song._id));
        card.querySelector('.row-actions').appendChild(qBtn);
      }
      if (song.artist?._id) {
        const meta = card.querySelector('.song-card-meta');
        if (meta) { meta.style.cursor = 'pointer'; meta.addEventListener('click', e => { e.stopPropagation(); openArtistPage(song.artist._id); }); }
      }
      songGridEl?.appendChild(card);
    });
  } catch (err) { log(`Load more songs error: ${err.message}`); }
  finally { if (spinner) spinner.style.display = 'none'; }
}

// ═══════════════════════════════════════════════════════════
// SONG DETAIL MODAL
// ═══════════════════════════════════════════════════════════
async function openSongModal(song) {
  const modal = document.getElementById('song-modal');
  const content = document.getElementById('song-modal-content');
  if (!modal || !content) return;

  content.innerHTML = `
    <div class="modal-song-hero" style="background:linear-gradient(135deg,var(--bg-3),var(--bg-2))">
      <div class="modal-song-art">${song.coverImageUrl ? `<img src="${song.coverImageUrl}" style="width:100%;height:100%;object-fit:cover;border-radius:var(--r-lg)">` : '🎵'}</div>
      <div class="modal-song-info">
        <div class="modal-song-title">${song.title}</div>
        <div class="modal-song-artist" data-id="${song.artist?._id || ''}" style="cursor:pointer;color:var(--green)">${song.artist?.name || 'Unknown Artist'}</div>
        <div class="modal-song-meta">${song.genre || 'Unknown'} ${song.album?.title ? `• ${song.album.title}` : ''}</div>
        <div class="modal-song-plays">▶ ${(song.playCount || 0).toLocaleString()} plays</div>
        <div class="modal-actions">
          <button class="primary modal-play-btn" style="border-radius:30px;padding:10px 24px">▶ Play</button>
          <button class="secondary modal-queue-btn" style="border-radius:30px;padding:10px 18px">+ Queue</button>
          <button class="secondary modal-radio-btn" style="border-radius:30px;padding:10px 18px">📻 Radio</button>
          <button class="secondary modal-share-btn" style="border-radius:30px;padding:10px 18px">🔗 Share</button>
        </div>
      </div>
    </div>
    <div class="modal-song-body">
      <div id="modal-lyrics-section">
        <h4>Lyrics</h4>
        <div id="modal-lyrics-content" style="color:var(--text-3);font-size:13px">Loading...</div>
      </div>
    </div>
  `;

  modal.classList.add('open');
  document.body.style.overflow = 'hidden';

  content.querySelector('.modal-play-btn').addEventListener('click', () => { playSong(song); closeSongModal(); });
  content.querySelector('.modal-queue-btn').addEventListener('click', () => { addSongToQueue(song._id); playerToast('Added to queue'); });
  content.querySelector('.modal-radio-btn').addEventListener('click', () => { startRadio(song); switchView('radio'); closeSongModal(); });
  content.querySelector('.modal-share-btn').addEventListener('click', () => shareSong(song));
  content.querySelector('.modal-song-artist')?.addEventListener('click', () => { if (song.artist?._id) { openArtistPage(song.artist._id); closeSongModal(); } });

  // Load lyrics
  try {
    const payload = await request(`/api/songs/${song._id}/lyrics`);
    const lyricsEl = document.getElementById('modal-lyrics-content');
    if (lyricsEl) {
      if (payload.hasLyrics) {
        lyricsEl.innerHTML = `<pre style="white-space:pre-wrap;font-family:inherit;line-height:1.8;color:var(--text-2)">${payload.lyrics}</pre>`;
      } else {
        lyricsEl.textContent = 'No lyrics available for this song.';
      }
    }
  } catch { /* silent */ }
}

function closeSongModal() {
  const modal = document.getElementById('song-modal');
  if (modal) modal.classList.remove('open');
  document.body.style.overflow = '';
}

// ═══════════════════════════════════════════════════════════
// PLAYLIST DETAIL PAGE
// ═══════════════════════════════════════════════════════════
// ✅ Global helper: build player queue from playlist songs
function buildPlaylistQueue(songList) {
  return (songList || []).map(s => ({
    _id:      s._id,
    title:    s.title,
    artist:   s.artist?.name || s.artist || 'Unknown',
    src:      s.audioUrl,
    cover:    s.coverImageUrl || null,
    duration: s.duration || 0,
  }));
}

async function openPlaylistPage(playlistId, playlistName) {
  switchView('playlistPage');
  const container = document.getElementById('playlist-page-container');
  if (!container) return;
  container.innerHTML = `<div style="padding:40px;color:var(--text-3)">Loading playlist...</div>`;
  try {
    const payload = await request(`/api/playlists/public/${playlistId}`);
    const songs = payload.songs || [];
    const totalDuration = songs.reduce((s, song) => s + (song.duration || 0), 0);

    container.innerHTML = `
      <div class="detail-page-hero" style="background:linear-gradient(180deg,rgba(29,185,84,0.15) 0%,var(--bg-1) 100%)">
        <div class="detail-page-art">🎵</div>
        <div class="detail-page-info">
          <div class="detail-page-type">Playlist</div>
          <h1 class="detail-page-title">${payload.name || playlistName}</h1>
          <div class="detail-page-meta">By ${payload.owner?.name || 'Unknown'} • ${songs.length} songs • ${fmtTime(totalDuration)} • ❤️ ${payload.likeCount || 0}</div>
          <div class="detail-page-actions">
            <button id="pp-play-all" class="primary" style="border-radius:30px;padding:12px 32px;font-size:15px">▶ Play All</button>
            <button id="pp-shuffle" class="secondary" style="border-radius:30px;padding:12px 20px">🔀 Shuffle</button>
            <button id="pp-share" class="secondary" style="border-radius:30px;padding:12px 16px">🔗 Share</button>
          </div>
        </div>
      </div>
      <div style="padding:0 28px 32px">
        <div class="song-list" id="pp-song-list"></div>
      </div>
    `;

    const list = document.getElementById('pp-song-list');
    if (songs.length) {
      list.innerHTML = songs.map((s, i) => `
        <div class="song-row" data-idx="${i}">
          <div class="song-row-num">${i + 1}</div>
          <div class="song-row-art">${s.coverImageUrl ? `<img src="${s.coverImageUrl}" style="width:48px;height:48px;object-fit:cover">` : '🎵'}</div>
          <div class="song-row-info">
            <div class="song-row-title">${s.title}</div>
            <div class="song-row-artist">${s.artist?.name || 'Unknown'} • ${s.genre || 'Unknown'}</div>
          </div>
          <div class="song-row-actions">
            <span style="font-size:12px;color:var(--text-3)">${fmtTime(s.duration)}</span>
            <button class="icon-btn pp-play-single" title="Play">▶</button>
            <button class="icon-btn pp-queue-single" title="Queue">+</button>
          </div>
        </div>
      `).join('');

      list.querySelectorAll('.song-row').forEach((row, i) => {
        // ✅ Play single: load full playlist into queue, start at clicked index
        row.querySelector('.pp-play-single').addEventListener('click', () => {
          playerState.queue   = buildPlaylistQueue(songs);
          playerState.idx     = i;
          playerState.shuffle = false;
          document.getElementById('btn-shuffle')?.classList.remove('active');
          loadTrack(i, true);
          renderPlayerQueue();
          playerToast(`Playing: ${songs[i].title}`);
        });
        row.querySelector('.pp-queue-single').addEventListener('click', () => addSongToQueue(songs[i]._id));
        // ✅ Double-click also plays from that position in the full playlist
        row.addEventListener('dblclick', () => {
          playerState.queue   = buildPlaylistQueue(songs);
          playerState.idx     = i;
          playerState.shuffle = false;
          loadTrack(i, true);
          renderPlayerQueue();
        });
      });
    } else {
      list.innerHTML = '<p style="color:var(--text-3);padding:20px 0">This playlist has no songs yet.</p>';
    }

    document.getElementById('pp-play-all')?.addEventListener('click', () => {
      if (!songs.length) { playerToast('No songs in this playlist'); return; }
      // ✅ Play all in serial order, shuffle off
      playerState.queue   = buildPlaylistQueue(songs);
      playerState.idx     = 0;
      playerState.shuffle = false;
      document.getElementById('btn-shuffle')?.classList.remove('active');
      loadTrack(0, true);
      renderPlayerQueue();
      playerToast(`Playing ${payload.name || 'playlist'} ▶`);
    });

    document.getElementById('pp-shuffle')?.addEventListener('click', () => {
      if (!songs.length) { playerToast('No songs in this playlist'); return; }
      // ✅ Shuffle a copy — original order preserved for non-shuffle play
      const shuffled      = [...songs].sort(() => Math.random() - 0.5);
      playerState.queue   = buildPlaylistQueue(shuffled);
      playerState.idx     = 0;
      playerState.shuffle = true;
      document.getElementById('btn-shuffle')?.classList.add('active');
      loadTrack(0, true);
      renderPlayerQueue();
      playerToast('Playing playlist on shuffle 🔀');
    });
    document.getElementById('pp-share')?.addEventListener('click', () => {
      const url = `${window.location.origin}?playlist=${playlistId}`;
      navigator.clipboard.writeText(url).then(() => playerToast('Playlist link copied! 🔗')).catch(() => playerToast(`Link: ${url}`));
    });
  } catch (err) {
    container.innerHTML = `<div style="padding:40px;color:var(--text-3)">Error: ${err.message}</div>`;
  }
}

// ═══════════════════════════════════════════════════════════
// ALBUM DETAIL PAGE
// ═══════════════════════════════════════════════════════════
async function openAlbumPage(albumId) {
  switchView('albumPage');
  const container = document.getElementById('album-page-container');
  if (!container) return;
  container.innerHTML = `<div style="padding:40px;color:var(--text-3)">Loading album...</div>`;
  try {
    const albums = await request('/api/albums');
    const album = albums.find(a => a._id === albumId);
    if (!album) { container.innerHTML = '<div style="padding:40px;color:var(--text-3)">Album not found.</div>'; return; }
    const songs = album.songs || [];
    const totalDuration = songs.reduce((s, song) => s + (song.duration || 0), 0);

    container.innerHTML = `
      <div class="detail-page-hero" style="background:linear-gradient(180deg,rgba(79,124,247,0.15) 0%,var(--bg-1) 100%)">
        <div class="detail-page-art" style="background:linear-gradient(135deg,#1a1a3e,#0f0f2a);font-size:80px">💿</div>
        <div class="detail-page-info">
          <div class="detail-page-type">Album</div>
          <h1 class="detail-page-title">${album.title}</h1>
          <div class="detail-page-meta">${album.artist?.name || 'Unknown Artist'} • ${songs.length} tracks • ${fmtTime(totalDuration)}</div>
          ${album.description ? `<p style="color:var(--text-3);font-size:13px;margin-top:8px;max-width:500px">${album.description}</p>` : ''}
          <div class="detail-page-actions">
            <button id="ap-play-all" class="primary" style="border-radius:30px;padding:12px 32px;font-size:15px">▶ Play All</button>
            <button id="ap-shuffle" class="secondary" style="border-radius:30px;padding:12px 20px">🔀 Shuffle</button>
            <button id="ap-share" class="secondary" style="border-radius:30px;padding:12px 16px">🔗 Share</button>
          </div>
        </div>
      </div>
      <div style="padding:0 28px 32px">
        <div class="song-list" id="album-song-list"></div>
      </div>
    `;

    const list = document.getElementById('album-song-list');
    if (songs.length) {
      list.innerHTML = songs.map((s, i) => `
        <div class="song-row" data-idx="${i}">
          <div class="song-row-num">${i + 1}</div>
          <div class="song-row-art">${s.coverImageUrl ? `<img src="${s.coverImageUrl}" style="width:48px;height:48px;object-fit:cover">` : '🎵'}</div>
          <div class="song-row-info">
            <div class="song-row-title">${s.title}</div>
            <div class="song-row-artist">${s.genre || 'Unknown'} • ▶ ${s.playCount || 0}</div>
          </div>
          <div class="song-row-actions">
            <span style="font-size:12px;color:var(--text-3)">${fmtTime(s.duration)}</span>
            <button class="icon-btn alb-play" title="Play">▶</button>
            <button class="icon-btn alb-queue" title="Queue">+</button>
          </div>
        </div>
      `).join('');

      list.querySelectorAll('.song-row').forEach((row, i) => {
        row.querySelector('.alb-play').addEventListener('click', () => playSong(songs[i]));
        row.querySelector('.alb-queue').addEventListener('click', () => addSongToQueue(songs[i]._id));
        row.addEventListener('dblclick', () => playSong(songs[i]));
      });
    } else {
      list.innerHTML = '<p style="color:var(--text-3);padding:20px 0">No songs in this album yet.</p>';
    }

    document.getElementById('ap-play-all')?.addEventListener('click', () => {
      if (songs.length) {
        playerState.queue = songs.map(s => ({ _id: s._id, title: s.title, artist: s.artist?.name || album.artist?.name || 'Unknown', src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0 }));
        playerState.idx = 0; loadTrack(0, true); renderPlayerQueue();
        playerToast(`Playing ${album.title} 💿`);
      }
    });
    document.getElementById('ap-shuffle')?.addEventListener('click', () => {
      if (songs.length) {
        const shuffled = [...songs].sort(() => Math.random() - 0.5);
        playerState.queue = shuffled.map(s => ({ _id: s._id, title: s.title, artist: album.artist?.name || 'Unknown', src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0 }));
        playerState.idx = 0; playerState.shuffle = true;
        document.getElementById('btn-shuffle')?.classList.add('active');
        loadTrack(0, true); renderPlayerQueue();
        playerToast(`Shuffling ${album.title} 🔀`);
      }
    });
    document.getElementById('ap-share')?.addEventListener('click', () => {
      const url = `${window.location.origin}?album=${albumId}`;
      navigator.clipboard.writeText(url).then(() => playerToast('Album link copied! 🔗')).catch(() => playerToast(`Link: ${url}`));
    });
  } catch (err) {
    container.innerHTML = `<div style="padding:40px;color:var(--text-3)">Error: ${err.message}</div>`;
  }
}

// ═══════════════════════════════════════════════════════════
// USER PROFILE PAGE
// ═══════════════════════════════════════════════════════════
async function openProfilePage() {
  switchView('profilePage');
  const container = document.getElementById('profile-page-container');
  if (!container || !state.user) return;
  
  const u = state.user;
  const storedAvatar = localStorage.getItem(`avatar_${u.id}`) || null;
  const storedBio = localStorage.getItem(`bio_${u.id}`) || '';

  container.innerHTML = `
    <div class="profile-hero">
      <div class="profile-avatar" id="profile-avatar-display">
        ${storedAvatar ? `<img src="${storedAvatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : u.name?.[0]?.toUpperCase() || '👤'}
      </div>
      <div class="profile-info">
        <div class="profile-type">${u.role}</div>
        <h1 class="profile-name" id="profile-name-display">${u.name}</h1>
        <div class="profile-bio" id="profile-bio-display" style="color:var(--text-3);font-size:14px;margin-top:4px">${storedBio || 'No bio yet.'}</div>
        <div class="profile-stats" id="profile-stats">
          <span id="profile-stat-plays">▶ ${state.playHistory.length} plays this session</span>
          <span id="profile-stat-liked">❤️ ${state.likedSongIds.size} liked songs</span>
          <span id="profile-stat-following">👥 ${state.followedArtistIds.size} following</span>
        </div>
        <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
          <button id="edit-profile-btn" class="primary" style="border-radius:20px;padding:8px 20px">✏️ Edit Profile</button>
          <button id="share-profile-btn" class="secondary" style="border-radius:20px;padding:8px 16px">🔗 Share Profile</button>
        </div>
      </div>
    </div>

    <!-- Edit Form (hidden by default) -->
    <div id="profile-edit-form" class="card" style="display:none;margin:0 28px;max-width:480px">
      <h3>Edit Profile</h3>
      <div class="panel-form" style="margin-top:12px">
        <label style="font-size:13px;color:var(--text-3)">Display Name</label>
        <input id="edit-name-input" value="${u.name}" placeholder="Your name"/>
        <label style="font-size:13px;color:var(--text-3)">Bio</label>
        <textarea id="edit-bio-input" rows="3" placeholder="Tell people about yourself...">${storedBio}</textarea>
        <label style="font-size:13px;color:var(--text-3)">Avatar URL</label>
        <input id="edit-avatar-input" value="${storedAvatar || ''}" placeholder="https://...image.jpg"/>
        <div class="row-actions">
          <button id="save-profile-btn" class="primary">Save Changes</button>
          <button id="cancel-edit-btn" class="secondary">Cancel</button>
        </div>
      </div>
    </div>

    <div style="padding:0 28px 32px;margin-top:24px">
      <h3>📈 Recent Listens</h3>
      <div id="profile-history-grid"></div>
      <h3 style="margin-top:24px">❤️ Liked Songs</h3>
      <div id="profile-liked-grid" class="song-grid"></div>
    </div>
  `;

  // Render history
  const histEl = document.getElementById('profile-history-grid');
  if (histEl && state.playHistory.length) {
    histEl.innerHTML = state.playHistory.slice(0, 5).map((entry, i) => `
      <div class="history-row" style="cursor:pointer" data-idx="${i}">
        <div class="history-num">${i + 1}</div>
        <div class="qi-art">${entry.song.coverImageUrl ? `<img src="${entry.song.coverImageUrl}" style="width:34px;height:34px;object-fit:cover;border-radius:4px">` : '🎵'}</div>
        <div class="history-info">
          <div class="history-title">${entry.song.title}</div>
          <div class="history-meta">${entry.song.artist?.name || 'Unknown'} • ${formatAgo(entry.playedAt)}</div>
        </div>
      </div>
    `).join('');
    histEl.querySelectorAll('.history-row').forEach((row, i) => row.addEventListener('click', () => playSong(state.playHistory[i].song)));
  } else if (histEl) {
    histEl.innerHTML = '<p style="color:var(--text-3);font-size:13px">No plays yet this session.</p>';
  }

  // Render liked songs
  await loadLikedSongs();
  const likedEl = document.getElementById('profile-liked-grid');
  if (likedEl && state.user?.role === 'listener') {
    try {
      const songs = await request('/api/library/liked');
      renderSongs(songs.slice(0, 6), likedEl);
    } catch { likedEl.innerHTML = '<p style="color:var(--text-3)">Could not load liked songs.</p>'; }
  }

  // Edit profile toggle
  document.getElementById('edit-profile-btn')?.addEventListener('click', () => {
    document.getElementById('profile-edit-form').style.display = 'block';
  });
  document.getElementById('cancel-edit-btn')?.addEventListener('click', () => {
    document.getElementById('profile-edit-form').style.display = 'none';
  });
  document.getElementById('save-profile-btn')?.addEventListener('click', () => {
    const newName = document.getElementById('edit-name-input')?.value.trim();
    const newBio = document.getElementById('edit-bio-input')?.value.trim();
    const newAvatar = document.getElementById('edit-avatar-input')?.value.trim();
    if (newName) {
      state.user.name = newName;
      localStorage.setItem('user', JSON.stringify(state.user));
      document.getElementById('profile-name-display').textContent = newName;
      updateWhoAmI();
    }
    if (newBio !== undefined) {
      localStorage.setItem(`bio_${u.id}`, newBio);
      document.getElementById('profile-bio-display').textContent = newBio || 'No bio yet.';
    }
    if (newAvatar) {
      localStorage.setItem(`avatar_${u.id}`, newAvatar);
      document.getElementById('profile-avatar-display').innerHTML = `<img src="${newAvatar}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    }
    document.getElementById('profile-edit-form').style.display = 'none';
    playerToast('Profile updated! ✨');
  });
  document.getElementById('share-profile-btn')?.addEventListener('click', () => {
    const url = `${window.location.origin}?user=${u.id}`;
    navigator.clipboard.writeText(url).then(() => playerToast('Profile link copied! 🔗')).catch(() => playerToast(`Your profile: ${url}`));
  });
}

// ═══════════════════════════════════════════════════════════
// SHARE SONG
// ═══════════════════════════════════════════════════════════
function shareSong(song) {
  const url = `${window.location.origin}?song=${song._id}`;
  navigator.clipboard.writeText(url)
    .then(() => playerToast('Song link copied! 🔗'))
    .catch(() => playerToast(`Link: ${url}`));
}

// Wire share button in player bar
function setupShareInPlayer() {
  // Share current song via keyboard or button
  document.addEventListener('keydown', e => {
    if (e.code === 'KeyS' && e.shiftKey && state.currentSong) {
      shareSong(state.currentSong);
    }
  });
}

// ═══════════════════════════════════════════════════════════
// WIRE NEW FEATURES INTO EXISTING RENDER FUNCTIONS
// ═══════════════════════════════════════════════════════════
// Override renderAlbums to add "Open Album" button
const _origRenderAlbums = renderAlbums;
// Patch album grid to add click-through
function patchAlbumCards() {
  document.querySelectorAll('#albumGrid .song-card').forEach(card => {
    if (card.dataset.patched) return;
    card.dataset.patched = '1';
    const title = card.querySelector('.song-card-title');
    if (title) {
      title.style.cursor = 'pointer';
      // get album id from data attribute
    }
  });
}

// Override renderPlaylists to add "Open Playlist" button
function patchPlaylistCards() {
  // handled via new renderPlaylists below
}

// Update renderAlbums to include Open button
const origRenderAlbumsRef = window.renderAlbums;

// ═══════════════════════════════════════════════════════════
// BOOT NEW FEATURES
// ═══════════════════════════════════════════════════════════
setupCrossfade();
setupInfiniteScroll();
setupShareInPlayer();

// Wire modal close
document.getElementById('song-modal')?.addEventListener('click', e => {
  if (e.target === document.getElementById('song-modal')) closeSongModal();
});
document.getElementById('modal-close-btn')?.addEventListener('click', closeSongModal);

// Wire profile nav
document.getElementById('nav-profile')?.addEventListener('click', openProfilePage);

// Extend nav btn wiring
// profilePage nav handled in main boot nav loop

// Wire album cards to open album page (after albums load)
const origLoadAlbums = loadAlbums;
window.loadAlbumsWithPages = async () => {
  await origLoadAlbums();
  // Add "Open" buttons to album cards
  document.querySelectorAll('#albumGrid .song-card').forEach((card, i) => {
    if (card.dataset.albumPageWired) return;
    card.dataset.albumPageWired = '1';
    const title = card.querySelector('.song-card-title');
    if (title && state.albums[i]) {
      const albumId = state.albums[i]._id;
      title.style.cursor = 'pointer';
      title.addEventListener('click', () => openAlbumPage(albumId));
      const openBtn = document.createElement('button');
      openBtn.className = 'primary'; openBtn.textContent = 'Open Album';
      openBtn.style.cssText = 'margin-top:8px;width:100%;border-radius:8px;padding:7px;font-size:12px';
      openBtn.addEventListener('click', () => openAlbumPage(albumId));
      card.appendChild(openBtn);
    }
  });
};

// Wire playlist cards to open playlist pages
const origLoadPublicPlaylists = loadPublicPlaylists;
function addPlaylistPageButtons() {
  document.querySelectorAll('#publicPlaylistGrid .song-card').forEach((card, i) => {
    if (card.dataset.playlistPageWired) return;
    card.dataset.playlistPageWired = '1';
    if (state.publicPlaylists[i]) {
      const p = state.publicPlaylists[i];
      const openBtn = document.createElement('button');
      openBtn.className = 'primary'; openBtn.textContent = '🎵 Open Playlist';
      openBtn.style.cssText = 'margin-top:4px;width:100%;border-radius:8px;padding:7px;font-size:12px';
      openBtn.addEventListener('click', () => openPlaylistPage(p._id, p.name));
      card.appendChild(openBtn);
    }
  });
}

document.getElementById('loadAlbums')?.addEventListener('click', async () => {
  await loadAlbums();
  setTimeout(() => {
    document.querySelectorAll('#albumGrid .song-card').forEach((card, i) => {
      if (card.dataset.albumPageWired) return;
      card.dataset.albumPageWired = '1';
      if (state.albums[i]) {
        const albumId = state.albums[i]._id;
        const openBtn = document.createElement('button');
        openBtn.className = 'primary'; openBtn.textContent = 'Open Album';
        openBtn.style.cssText = 'margin-top:8px;width:100%;border-radius:8px;padding:7px;font-size:12px';
        openBtn.addEventListener('click', () => openAlbumPage(albumId));
        card.appendChild(openBtn);
      }
    });
  }, 300);
});

document.getElementById('loadPublicPlaylists')?.addEventListener('click', async () => {
  switchView('playlists');
  await loadPublicPlaylists();
  setTimeout(addPlaylistPageButtons, 300);
});

// Song card art click → open modal (patch into existing renderSongs)
// done via card.querySelector('.song-card-art').addEventListener above in renderSongs


// Wire settings controls
document.getElementById('crossfade-toggle')?.addEventListener('click', toggleCrossfade);
document.getElementById('crossfade-slider')?.addEventListener('input', e => updateCrossfadeDuration(e.target.value));

// Wire nav-profile button
document.getElementById('nav-profile')?.addEventListener('click', openProfilePage);

// profilePage nav handled in main boot nav loop

// ═══════════════════════════════════════════════════════════
// 1. PWA — Service Worker Registration
// ═══════════════════════════════════════════════════════════
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js')
      .then(() => console.log('SW registered'))
      .catch(() => {});
  });
}

// PWA install prompt
let _deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  _deferredInstall = e;
  const btn = document.getElementById('pwa-install-btn');
  if (btn) btn.style.display = 'flex';
});

function installPWA() {
  if (!_deferredInstall) { playerToast('Already installed or not supported'); return; }
  _deferredInstall.prompt();
  _deferredInstall.userChoice.then(r => {
    playerToast(r.outcome === 'accepted' ? 'App installed! 📱' : 'Install cancelled');
    _deferredInstall = null;
    const btn = document.getElementById('pwa-install-btn');
    if (btn) btn.style.display = 'none';
  });
}
document.getElementById('pwa-install-btn')?.addEventListener('click', installPWA);

// ═══════════════════════════════════════════════════════════
// 2. DARK / LIGHT THEME TOGGLE
// ═══════════════════════════════════════════════════════════
const themeState = { dark: localStorage.getItem('theme') !== 'light' };

function applyTheme() {
  document.documentElement.setAttribute('data-theme', themeState.dark ? 'dark' : 'light');
  const btn = document.getElementById('theme-toggle');
  if (btn) btn.textContent = themeState.dark ? '🌙' : '☀️';
}

function toggleTheme() {
  themeState.dark = !themeState.dark;
  localStorage.setItem('theme', themeState.dark ? 'dark' : 'light');
  applyTheme();
  playerToast(themeState.dark ? '🌙 Dark mode' : '☀️ Light mode');
}

document.getElementById('theme-toggle')?.addEventListener('click', toggleTheme);
applyTheme();

// ═══════════════════════════════════════════════════════════
// 3. CHARTS PAGE
// ═══════════════════════════════════════════════════════════
let _chartsPeriod = 'week';

async function loadCharts(period = _chartsPeriod) {
  _chartsPeriod = period;
  const el = document.getElementById('charts-list');
  if (!el) return;
  el.innerHTML = '<div style="padding:20px;color:var(--text-3)">Loading charts...</div>';

  // Update tab buttons
  document.querySelectorAll('.chart-tab-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.period === period);
  });

  try {
    const payload = await request('/api/songs/trending');
    const songs = (payload.items || []).slice(0, 20);

    if (!songs.length) { el.innerHTML = '<p style="padding:20px;color:var(--text-3)">No chart data yet.</p>'; return; }

    el.innerHTML = `
      <div class="charts-table">
        <div class="charts-table-header">
          <span>#</span><span></span><span>Title</span><span>Artist</span><span>Plays</span><span>Trend</span><span></span>
        </div>
        ${songs.map((song, i) => {
          const trend = i < 3 ? '🔥' : i < 8 ? '📈' : '➡️';
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '';
          return `
          <div class="chart-row" data-idx="${i}">
            <div class="chart-rank">${medal || (i + 1)}</div>
            <div class="chart-art">${song.coverImageUrl ? `<img src="${song.coverImageUrl}" style="width:44px;height:44px;object-fit:cover;border-radius:6px">` : '🎵'}</div>
            <div class="chart-info">
              <div class="chart-title">${song.title}</div>
              <div class="chart-genre">${song.genre || 'Unknown'}</div>
            </div>
            <div class="chart-artist">${song.artist?.name || 'Unknown'}</div>
            <div class="chart-plays">▶ ${(song.playCount || 0).toLocaleString()}</div>
            <div class="chart-trend">${trend}</div>
            <div class="chart-actions">
              <button class="icon-btn chart-play-btn" title="Play">▶</button>
              <button class="icon-btn chart-queue-btn" title="Queue">+</button>
              <button class="icon-btn chart-analytics-btn" title="Analytics" style="font-size:12px">📊</button>
            </div>
          </div>`;
        }).join('')}
      </div>
    `;

    el.querySelectorAll('.chart-row').forEach((row, i) => {
      row.querySelector('.chart-play-btn').addEventListener('click', () => playSong(songs[i]));
      row.querySelector('.chart-queue-btn').addEventListener('click', () => addSongToQueue(songs[i]._id));
      row.querySelector('.chart-analytics-btn').addEventListener('click', () => openAnalytics(songs[i]));
    });
  } catch (err) { el.innerHTML = `<p style="padding:20px;color:var(--text-3)">Error: ${err.message}</p>`; }
}

// Wire chart tabs
document.querySelectorAll('.chart-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => loadCharts(btn.dataset.period));
});

// ═══════════════════════════════════════════════════════════
// 4. PER-SONG ANALYTICS
// ═══════════════════════════════════════════════════════════
async function openAnalytics(song) {
  switchView('analytics');
  const container = document.getElementById('analytics-container');
  if (!container) return;

  // Simulate analytics data (real data would come from backend)
  const plays = song.playCount || 0;
  const days = 7;
  const dailyData = Array.from({length: days}, (_, i) => ({
    day: new Date(Date.now() - (days - 1 - i) * 86400000).toLocaleDateString('en', {weekday:'short'}),
    plays: Math.round(plays * (0.05 + Math.random() * 0.25))
  }));
  const totalThisWeek = dailyData.reduce((s, d) => s + d.plays, 0);
  const peakDay = dailyData.reduce((a, b) => a.plays > b.plays ? a : b);
  const maxPlays = Math.max(...dailyData.map(d => d.plays)) || 1;

  container.innerHTML = `
    <div class="analytics-hero" style="background:linear-gradient(180deg,rgba(79,124,247,0.2) 0%,var(--bg-1) 100%);padding:40px 28px 24px">
      <button class="secondary" id="analytics-back" style="border-radius:20px;padding:6px 14px;font-size:13px;margin-bottom:16px">← Back</button>
      <div style="display:flex;align-items:center;gap:16px">
        <div style="width:72px;height:72px;border-radius:12px;overflow:hidden;background:var(--bg-3);display:flex;align-items:center;justify-content:center;font-size:32px;flex-shrink:0">${song.coverImageUrl ? `<img src="${song.coverImageUrl}" style="width:100%;height:100%;object-fit:cover">` : '🎵'}</div>
        <div>
          <div style="font-family:'Syne',sans-serif;font-size:28px;font-weight:800">${song.title}</div>
          <div style="color:var(--text-3);font-size:14px">${song.artist?.name || 'Unknown'} • ${song.genre || 'Unknown'}</div>
        </div>
      </div>
    </div>
    <div style="padding:24px 28px 32px">
      <div class="stats-grid" style="margin-bottom:24px">
        <div class="stat-card blue"><div class="stat-label">Total Plays</div><div class="stat-value">${plays.toLocaleString()}</div><div class="stat-sub">all time</div></div>
        <div class="stat-card green"><div class="stat-label">This Week</div><div class="stat-value">${totalThisWeek.toLocaleString()}</div><div class="stat-sub">estimated</div></div>
        <div class="stat-card amber"><div class="stat-label">Peak Day</div><div class="stat-value">${peakDay.day}</div><div class="stat-sub">${peakDay.plays} plays</div></div>
        <div class="stat-card pink"><div class="stat-label">Avg/Day</div><div class="stat-value">${Math.round(plays / 30)}</div><div class="stat-sub">last 30 days</div></div>
      </div>
      <div class="dashboard-panel">
        <h3>📈 Play Activity (Last 7 Days)</h3>
        <div class="analytics-chart">
          ${dailyData.map(d => `
            <div class="analytics-bar-col">
              <div class="analytics-bar" style="height:${Math.round((d.plays / maxPlays) * 120)}px" title="${d.plays} plays"></div>
              <div class="analytics-bar-label">${d.day}</div>
              <div class="analytics-bar-val">${d.plays}</div>
            </div>
          `).join('')}
        </div>
      </div>
      <div class="dashboard-grid" style="margin-top:16px">
        <div class="dashboard-panel">
          <h3>🌍 Listener Distribution</h3>
          <div class="donut-chart-wrap">
            <svg viewBox="0 0 120 120" width="120" height="120">
              <circle cx="60" cy="60" r="40" fill="none" stroke="var(--accent-blue)" stroke-width="20" stroke-dasharray="100 152" stroke-dashoffset="0"/>
              <circle cx="60" cy="60" r="40" fill="none" stroke="var(--green)" stroke-width="20" stroke-dasharray="60 192" stroke-dashoffset="-100"/>
              <circle cx="60" cy="60" r="40" fill="none" stroke="var(--accent-pink)" stroke-width="20" stroke-dasharray="40 212" stroke-dashoffset="-160"/>
              <text x="60" y="66" text-anchor="middle" font-size="14" font-weight="800" fill="var(--text-1)">${plays}</text>
            </svg>
            <div class="donut-legend">
              <div><span style="color:var(--accent-blue)">●</span> Mobile <strong>50%</strong></div>
              <div><span style="color:var(--green)">●</span> Desktop <strong>31%</strong></div>
              <div><span style="color:var(--accent-pink)">●</span> Tablet <strong>19%</strong></div>
            </div>
          </div>
        </div>
        <div class="dashboard-panel">
          <h3>🎵 Song Info</h3>
          <div style="display:flex;flex-direction:column;gap:10px;font-size:13px">
            <div class="analytics-info-row"><span style="color:var(--text-3)">Genre</span><strong>${song.genre || '—'}</strong></div>
            <div class="analytics-info-row"><span style="color:var(--text-3)">Album</span><strong>${song.album?.title || 'Single'}</strong></div>
            <div class="analytics-info-row"><span style="color:var(--text-3)">Duration</span><strong>${fmtTime(song.duration || 0)}</strong></div>
            <div class="analytics-info-row"><span style="color:var(--text-3)">Uploaded</span><strong>${song.createdAt ? new Date(song.createdAt).toLocaleDateString() : '—'}</strong></div>
            <div class="analytics-info-row"><span style="color:var(--text-3)">Likes</span><strong>${typeof song.likeCount === 'number' ? song.likeCount : '—'}</strong></div>
          </div>
        </div>
      </div>
    </div>
  `;
  document.getElementById('analytics-back')?.addEventListener('click', () => history.back() || switchView('charts'));
}

// ═══════════════════════════════════════════════════════════
// 5. COMMENTS & REVIEWS (localStorage-based)
// ═══════════════════════════════════════════════════════════
let _commentsSongId = null;
let _selectedRating = 0;

function getComments(songId) {
  try { return JSON.parse(localStorage.getItem(`comments_${songId}`) || '[]'); } catch { return []; }
}

function saveComments(songId, comments) {
  localStorage.setItem(`comments_${songId}`, JSON.stringify(comments));
}

function openComments(song) {
  _commentsSongId = song._id;
  _selectedRating = 0;
  const panel = document.getElementById('comments-panel');
  const titleEl = document.getElementById('comments-song-title');
  if (!panel) return;
  if (titleEl) titleEl.textContent = `${song.title} — ${song.artist?.name || 'Unknown'}`;
  renderComments();
  panel.classList.remove('hidden');
  // reset stars
  document.querySelectorAll('.rating-star').forEach(s => s.classList.remove('active'));
  document.getElementById('rating-label').textContent = 'No rating';
  const textarea = document.getElementById('comment-text');
  if (textarea) textarea.value = '';
  const inputArea = document.getElementById('comments-input-area');
  if (inputArea) inputArea.style.display = state.user ? 'block' : 'none';
}

function renderComments() {
  const list = document.getElementById('comments-list');
  if (!list || !_commentsSongId) return;
  const comments = getComments(_commentsSongId);
  if (!comments.length) {
    list.innerHTML = '<div class="comments-empty">No reviews yet. Be the first!</div>';
    return;
  }
  list.innerHTML = comments.map((c, i) => `
    <div class="comment-item">
      <div class="comment-header">
        <div class="comment-avatar">${c.userName?.[0]?.toUpperCase() || '👤'}</div>
        <div class="comment-meta">
          <div class="comment-user">${c.userName || 'Anonymous'}</div>
          <div class="comment-time">${formatAgo(new Date(c.createdAt))}</div>
        </div>
        ${c.rating ? `<div class="comment-stars">${'★'.repeat(c.rating)}${'☆'.repeat(5 - c.rating)}</div>` : ''}
        ${state.user && c.userId === state.user.id ? `<button class="comment-delete icon-btn" data-idx="${i}" style="margin-left:auto;font-size:11px;color:var(--text-4)">✕</button>` : ''}
      </div>
      <div class="comment-body">${c.text}</div>
    </div>
  `).join('');
  list.querySelectorAll('.comment-delete').forEach(btn => {
    btn.addEventListener('click', () => {
      const comments = getComments(_commentsSongId);
      comments.splice(Number(btn.dataset.idx), 1);
      saveComments(_commentsSongId, comments);
      renderComments();
    });
  });
}

function setupComments() {
  // Star rating
  document.querySelectorAll('.rating-star').forEach(star => {
    star.addEventListener('click', () => {
      _selectedRating = Number(star.dataset.rating);
      document.querySelectorAll('.rating-star').forEach((s, i) => s.classList.toggle('active', i < _selectedRating));
      const label = document.getElementById('rating-label');
      if (label) label.textContent = ['','⭐','⭐⭐','⭐⭐⭐','⭐⭐⭐⭐','⭐⭐⭐⭐⭐'][_selectedRating] || '';
    });
  });

  // Submit comment
  document.getElementById('submit-comment')?.addEventListener('click', () => {
    if (!state.user) { playerToast('Login to comment'); return; }
    const text = document.getElementById('comment-text')?.value.trim();
    if (!text) { playerToast('Write something first'); return; }
    const comments = getComments(_commentsSongId);
    comments.unshift({ userId: state.user.id, userName: state.user.name, text, rating: _selectedRating, createdAt: Date.now() });
    saveComments(_commentsSongId, comments);
    document.getElementById('comment-text').value = '';
    _selectedRating = 0;
    document.querySelectorAll('.rating-star').forEach(s => s.classList.remove('active'));
    document.getElementById('rating-label').textContent = 'No rating';
    renderComments();
    playerToast('Review posted! ⭐');
  });

  // Close
  document.getElementById('comments-close')?.addEventListener('click', () => {
    document.getElementById('comments-panel')?.classList.add('hidden');
  });
}

// ═══════════════════════════════════════════════════════════
// 6. ADVANCED FILTERS
// ═══════════════════════════════════════════════════════════
const advFilters = { mood: null, yearFrom: null, yearTo: null, minPlays: 0 };

function setupAdvancedFilters() {
  const panel = document.getElementById('advanced-filters-panel');

  document.getElementById('advanced-filters-btn')?.addEventListener('click', () => {
    panel?.classList.toggle('hidden');
  });
  document.getElementById('af-close')?.addEventListener('click', () => panel?.classList.add('hidden'));

  document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const isActive = btn.classList.contains('active');
      document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
      if (!isActive) { btn.classList.add('active'); advFilters.mood = btn.dataset.mood; }
      else advFilters.mood = null;
    });
  });

  document.getElementById('af-min-plays')?.addEventListener('input', e => {
    advFilters.minPlays = Number(e.target.value);
    const label = document.getElementById('af-plays-label');
    if (label) label.textContent = `${advFilters.minPlays}+ plays`;
  });

  document.getElementById('af-apply')?.addEventListener('click', async () => {
    advFilters.yearFrom = Number(document.getElementById('af-year-from')?.value) || null;
    advFilters.yearTo = Number(document.getElementById('af-year-to')?.value) || null;
    panel?.classList.add('hidden');
    await loadSongsWithAdvFilters();
    playerToast('Filters applied ✨');
  });

  document.getElementById('af-reset')?.addEventListener('click', async () => {
    advFilters.mood = null; advFilters.yearFrom = null; advFilters.yearTo = null; advFilters.minPlays = 0;
    document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('active'));
    const slider = document.getElementById('af-min-plays'); if (slider) slider.value = 0;
    const label = document.getElementById('af-plays-label'); if (label) label.textContent = '0+ plays';
    document.getElementById('af-year-from').value = '';
    document.getElementById('af-year-to').value = '';
    panel?.classList.add('hidden');
    await loadSongs();
    playerToast('Filters reset');
  });
}

async function loadSongsWithAdvFilters() {
  try {
    const params = new URLSearchParams({ page: '1', limit: '50', sort: state.songFilters.sort });
    if (state.songFilters.q) params.set('q', state.songFilters.q);
    if (state.songFilters.genre) params.set('genre', state.songFilters.genre);
    const payload = await request(`/api/songs?${params}`);
    let songs = payload.items || [];
    // Client-side advanced filtering
    if (advFilters.minPlays > 0) songs = songs.filter(s => (s.playCount || 0) >= advFilters.minPlays);
    if (advFilters.yearFrom) songs = songs.filter(s => s.createdAt && new Date(s.createdAt).getFullYear() >= advFilters.yearFrom);
    if (advFilters.yearTo) songs = songs.filter(s => s.createdAt && new Date(s.createdAt).getFullYear() <= advFilters.yearTo);
    if (advFilters.mood) {
      const moodMap = { Happy: ['pop','dance'], Sad: ['blues','soul'], Energetic: ['rock','metal','edm'], Chill: ['jazz','ambient','lo-fi'], Romantic: ['r&b','soul'], Angry: ['metal','rock'], Focused: ['classical','ambient'], Party: ['pop','dance','hip-hop'] };
      const genres = (moodMap[advFilters.mood] || []).map(g => g.toLowerCase());
      if (genres.length) songs = songs.filter(s => genres.some(g => (s.genre || '').toLowerCase().includes(g)));
      // if no genre match, just show all (mood is approximate)
    }
    renderSongs(songs, songGridEl);
    if (songsPageInfoEl) songsPageInfoEl.textContent = `${songs.length} results`;
    updateGenreOptions(payload.genres || []);
  } catch (err) { log(`Advanced filter error: ${err.message}`); }
}

// ═══════════════════════════════════════════════════════════
// 7. ARTIST VERIFICATION BADGE SYSTEM
// ═══════════════════════════════════════════════════════════
// Verified artists stored locally (in real app, this would be a backend field)
const verifiedArtists = new Set(JSON.parse(localStorage.getItem('verified_artists') || '[]'));

function isVerified(artistId) { return verifiedArtists.has(artistId); }

function getVerifiedBadge(artistId, name) {
  if (!artistId) return name;
  return isVerified(artistId)
    ? `${name} <span class="verified-badge" title="Verified Artist">✓</span>`
    : name;
}

// Admin can verify artists
async function toggleVerifyArtist(artistId) {
  if (state.user?.role !== 'admin') { playerToast('Only admins can verify artists'); return; }
  if (verifiedArtists.has(artistId)) {
    verifiedArtists.delete(artistId);
    playerToast('Verification removed');
  } else {
    verifiedArtists.add(artistId);
    playerToast('Artist verified ✓');
  }
  localStorage.setItem('verified_artists', JSON.stringify([...verifiedArtists]));
  await loadArtists();
}

// ═══════════════════════════════════════════════════════════
// 8. REAL-TIME NOTIFICATIONS (WebSocket / polling fallback)
// ═══════════════════════════════════════════════════════════
let _wsConnection = null;
let _pollingInterval = null;
let _lastNotifCheck = Date.now();

function setupRealTimeNotifications() {
  // Only listeners have a following feed — skip for other roles
  if (state.user?.role !== 'listener') return;
  // Use polling only (no WebSocket server needed)
  startNotificationPolling();
}

function startNotificationPolling() {
  if (_pollingInterval) return;
  // Poll every 60 seconds as fallback
  _pollingInterval = setInterval(async () => {
    if (!state.user) return;
    try {
      const payload = await request('/api/library/following-feed');
      const newSongs = (payload.items || []).filter(s => {
        const songTime = new Date(s.createdAt).getTime();
        return songTime > _lastNotifCheck;
      });
      if (newSongs.length > 0) {
        newSongs.forEach(s => state.notifications.unshift(s));
        renderNotificationBell();
        playerToast(`🔔 ${newSongs.length} new release${newSongs.length > 1 ? 's' : ''} from artists you follow!`);
        _lastNotifCheck = Date.now();
      }
    } catch {}
  }, 60000);
}

function stopRealTimeNotifications() {
  if (_wsConnection) { _wsConnection.close(); _wsConnection = null; }
  if (_pollingInterval) { clearInterval(_pollingInterval); _pollingInterval = null; }
}

// ═══════════════════════════════════════════════════════════
// PATCH: Add comment & analytics buttons to song cards
// ═══════════════════════════════════════════════════════════
const _origRenderSongs = renderSongs;

// Patch renderSongs globally to inject comment + analytics + verify buttons
const _patchedSongCards = (songs, targetEl) => {
  _origRenderSongs(songs, targetEl);
  // After render, patch each card
  targetEl.querySelectorAll('.song-card').forEach((card, i) => {
    const song = songs[i];
    if (!song || card.dataset.patchedNew) return;
    card.dataset.patchedNew = '1';

    const actions = card.querySelector('.row-actions');
    if (!actions) return;

    // Comment button
    const commentBtn = document.createElement('button');
    commentBtn.className = 'icon-btn'; commentBtn.textContent = '💬'; commentBtn.title = 'Reviews';
    commentBtn.addEventListener('click', e => { e.stopPropagation(); openComments(song); });
    actions.appendChild(commentBtn);

    // Analytics button (admin/artist only)
    if (state.user?.role === 'admin' || (state.user?.role === 'artist' && song.artist?._id === state.user.id)) {
      const analyticsBtn = document.createElement('button');
      analyticsBtn.className = 'icon-btn'; analyticsBtn.textContent = '📊'; analyticsBtn.title = 'Analytics';
      analyticsBtn.addEventListener('click', e => { e.stopPropagation(); openAnalytics(song); });
      actions.appendChild(analyticsBtn);
    }

    // Show verified badge on artist name
    if (song.artist?._id && isVerified(song.artist._id)) {
      const meta = card.querySelector('.song-card-meta');
      if (meta && !meta.querySelector('.verified-badge')) {
        meta.innerHTML = meta.innerHTML.replace(song.artist.name, `${song.artist.name} <span class="verified-badge">✓</span>`);
      }
    }
  });
};

// Override renderSongs with patched version
window.renderSongs = _patchedSongCards;

// Patch loadArtists to show verified badge + verify button
const _origLoadArtists = loadArtists;

// ═══════════════════════════════════════════════════════════
// BOOT NEW FEATURES
// ═══════════════════════════════════════════════════════════
setupComments();
setupAdvancedFilters();
setupRealTimeNotifications();

// Wire charts nav
document.querySelectorAll('.nav-btn[data-target="charts"]').forEach(btn => {
  btn.addEventListener('click', () => loadCharts());
});
document.querySelectorAll('.chart-tab-btn').forEach(btn => {
  btn.addEventListener('click', () => loadCharts(btn.dataset.period));
});

// Wire analytics nav
document.querySelectorAll('.nav-btn[data-target="analytics"]').forEach(btn => {
  btn.addEventListener('click', () => {});
});

// Wire admin verify buttons (will be called after loadArtists patches)
document.addEventListener('click', e => {
  if (e.target.classList.contains('verify-artist-btn')) {
    toggleVerifyArtist(e.target.dataset.artistId);
  }
});

// charts nav is shown for all roles via the nav btn wiring above

// PWA install button (create dynamically if needed)
(function() {
  const existing = document.getElementById('pwa-install-btn');
  if (!existing) {
    const btn = document.createElement('button');
    btn.id = 'pwa-install-btn';
    btn.className = 'pwa-install-btn';
    btn.innerHTML = '📱 Install App';
    btn.style.display = 'none';
    btn.addEventListener('click', installPWA);
    document.body.appendChild(btn);
  }
})();


// ═══════════════════════════════════════════════════════════
// WAVE 1 — FULL SCREEN PLAYER
// ═══════════════════════════════════════════════════════════
function openFullscreenPlayer() {
  const fsp = document.getElementById('fullscreen-player');
  if (!fsp) return;
  fsp.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  syncFullscreenPlayer();
}

function closeFullscreenPlayer() {
  const fsp = document.getElementById('fullscreen-player');
  if (!fsp) return;
  fsp.classList.add('hidden');
  document.body.style.overflow = '';
}

function syncFullscreenPlayer() {
  const track = playerState.queue[playerState.idx];
  if (!track) return;

  const fspTitle  = document.getElementById('fsp-title');
  const fspArtist = document.getElementById('fsp-artist');
  const fspArt    = document.getElementById('fsp-art');
  const fspBg     = document.getElementById('fsp-bg');

  if (fspTitle)  fspTitle.textContent  = track.title  || 'Unknown';
  if (fspArtist) fspArtist.textContent = track.artist || '—';
  if (fspArt) {
    fspArt.innerHTML = track.cover
      ? `<img src="${track.cover}" style="width:100%;height:100%;object-fit:cover;border-radius:16px">`
      : '🎵';
  }
  // Gradient background from cover
  if (fspBg) {
    fspBg.style.background = track.cover
      ? `url('${track.cover}') center/cover no-repeat`
      : 'linear-gradient(135deg,#1a1a2e,#16213e)';
  }

  // Sync play/pause icons
  const ip = document.getElementById('fsp-icon-play');
  const ipu = document.getElementById('fsp-icon-pause');
  if (ip)  ip.style.display  = playerState.playing ? 'none'  : 'block';
  if (ipu) ipu.style.display = playerState.playing ? 'block' : 'none';

  // Sync seek bar
  const audio = document.getElementById('audio-el');
  const fsb = document.getElementById('fsp-seekbar');
  if (fsb && audio?.duration) {
    fsb.value = (audio.currentTime / audio.duration) * 100;
    fillFspRange(fsb);
  }
  const fspEl = document.getElementById('fsp-elapsed');
  const fspDur = document.getElementById('fsp-duration');
  if (fspEl && audio) fspEl.textContent = fmtTime(audio.currentTime);
  if (fspDur && audio) fspDur.textContent = fmtTime(audio.duration || 0);
}

function fillFspRange(el) {
  if (!el) return;
  const pct = ((el.value - el.min) / (el.max - el.min)) * 100;
  el.style.background = `linear-gradient(to right,rgba(255,255,255,0.9) ${pct}%,rgba(255,255,255,0.2) ${pct}%)`;
}

function setupFullscreenPlayer() {
  // Open on art click
  document.getElementById('p-art-wrap-btn')?.addEventListener('click', openFullscreenPlayer);
  document.getElementById('fsp-close')?.addEventListener('click', closeFullscreenPlayer);
  document.getElementById('fsp-play')?.addEventListener('click',    () => { togglePlay(); syncFullscreenPlayer(); });
  document.getElementById('fsp-prev')?.addEventListener('click',    () => { prevTrack(); setTimeout(syncFullscreenPlayer, 100); });
  document.getElementById('fsp-next')?.addEventListener('click',    () => { nextTrack(); setTimeout(syncFullscreenPlayer, 100); });
  document.getElementById('fsp-shuffle')?.addEventListener('click', () => { toggleShuffle(); });
  document.getElementById('fsp-repeat')?.addEventListener('click',  () => { cycleRepeat(); });
  document.getElementById('fsp-like')?.addEventListener('click',    () => toggleLike());
  document.getElementById('fsp-share-btn')?.addEventListener('click', () => { if (state.currentSong) shareSong(state.currentSong); });
  document.getElementById('fsp-lyrics-btn')?.addEventListener('click', async () => {
    const el = document.getElementById('fsp-lyrics-content');
    if (!el) return;
    if (!el.classList.contains('hidden')) { el.classList.add('hidden'); return; }
    if (!state.currentSong?._id) { el.textContent = 'Play a song first.'; el.classList.remove('hidden'); return; }
    el.textContent = 'Loading lyrics...'; el.classList.remove('hidden');
    try {
      const payload = await request(`/api/songs/${state.currentSong._id}/lyrics`);
      el.textContent = payload.hasLyrics ? payload.lyrics : 'No lyrics available.';
    } catch { el.textContent = 'Could not load lyrics.'; }
  });
  document.getElementById('fsp-queue-btn')?.addEventListener('click', () => { closeFullscreenPlayer(); toggleQueue(); });

  // Seek bar
  const fsb = document.getElementById('fsp-seekbar');
  if (fsb) {
    fsb.addEventListener('input', () => {
      const audio = document.getElementById('audio-el');
      const el = document.getElementById('fsp-elapsed');
      if (el && audio) el.textContent = fmtTime(audio.duration * fsb.value / 100 || 0);
      fillFspRange(fsb);
    });
    fsb.addEventListener('change', () => {
      const audio = document.getElementById('audio-el');
      if (audio?.duration) audio.currentTime = audio.duration * fsb.value / 100;
    });
  }

  // Sync FSP seek bar with audio time
  document.getElementById('audio-el')?.addEventListener('timeupdate', () => {
    const fsp = document.getElementById('fullscreen-player');
    if (fsp?.classList.contains('hidden')) return;
    syncFullscreenPlayer();
  });

  // Close on Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      const fsp = document.getElementById('fullscreen-player');
      if (fsp && !fsp.classList.contains('hidden')) closeFullscreenPlayer();
    }
  });
}

// ═══════════════════════════════════════════════════════════
// WAVE 1 — KEYBOARD SHORTCUTS MODAL
// ═══════════════════════════════════════════════════════════
function setupShortcutsModal() {
  document.getElementById('shortcuts-btn')?.addEventListener('click', () => {
    document.getElementById('shortcuts-modal')?.classList.remove('hidden');
  });
  document.getElementById('shortcuts-close')?.addEventListener('click', () => {
    document.getElementById('shortcuts-modal')?.classList.add('hidden');
  });
  document.getElementById('shortcuts-modal')?.addEventListener('click', e => {
    if (e.target === document.getElementById('shortcuts-modal')) {
      document.getElementById('shortcuts-modal').classList.add('hidden');
    }
  });
  // Wire ? key
  document.addEventListener('keydown', e => {
    if (['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
    if (e.key === '?') {
      const m = document.getElementById('shortcuts-modal');
      m?.classList.toggle('hidden');
    }
  });
}

// ═══════════════════════════════════════════════════════════
// WAVE 1 — MINI PLAYER PILL
// ═══════════════════════════════════════════════════════════
let _miniPlayerVisible = false;

function setupMiniPlayer() {
  const mini = document.getElementById('mini-player');
  if (!mini) return;

  document.getElementById('mini-play')?.addEventListener('click', () => {
    togglePlay();
    updateMiniPlayer();
  });
  document.getElementById('mini-next')?.addEventListener('click', () => {
    nextTrack();
    setTimeout(updateMiniPlayer, 100);
  });
  document.getElementById('mini-expand')?.addEventListener('click', () => {
    hideMiniPlayer();
    document.getElementById('player').style.display = '';
  });
}

function showMiniPlayer() {
  const mini = document.getElementById('mini-player');
  if (!mini) return;
  _miniPlayerVisible = true;
  mini.classList.remove('hidden');
  document.getElementById('player').style.display = 'none';
  updateMiniPlayer();
}

function hideMiniPlayer() {
  const mini = document.getElementById('mini-player');
  if (!mini) return;
  _miniPlayerVisible = false;
  mini.classList.add('hidden');
  document.getElementById('player').style.display = '';
}

function updateMiniPlayer() {
  const track = playerState.queue[playerState.idx];
  if (!track) return;
  const t = document.getElementById('mini-title');
  const a = document.getElementById('mini-artist');
  const art = document.getElementById('mini-art');
  const btn = document.getElementById('mini-play');
  if (t) t.textContent = track.title || 'Unknown';
  if (a) a.textContent = track.artist || '—';
  if (art) art.innerHTML = track.cover ? `<img src="${track.cover}" style="width:100%;height:100%;object-fit:cover;border-radius:8px">` : '🎵';
  if (btn) btn.textContent = playerState.playing ? '⏸' : '▶';
}

// ═══════════════════════════════════════════════════════════
// WAVE 1 — EXPLORE PAGE
// ═══════════════════════════════════════════════════════════
async function loadExplorePage() {
  const container = document.getElementById('explore-content');
  if (!container) return;
  container.innerHTML = '<div style="color:var(--text-3);padding:20px 0">Loading...</div>';

  try {
    const [trendingRes, artistsRes, albumsRes, playlistsRes] = await Promise.all([
      request('/api/songs/trending'),
      request('/api/artists'),
      request('/api/albums'),
      request('/api/playlists/public'),
    ]);

    const trending  = trendingRes.items || [];
    const artists   = artistsRes || [];
    const albums    = albumsRes  || [];
    const playlists = playlistsRes || [];

    container.innerHTML = `
      <!-- Featured banner -->
      <div class="explore-banner" id="explore-banner">
        ${trending[0] ? `
          <div class="explore-banner-art">${trending[0].coverImageUrl ? `<img src="${trending[0].coverImageUrl}" style="width:100%;height:100%;object-fit:cover">` : '🎵'}</div>
          <div class="explore-banner-info">
            <div class="explore-banner-label">🔥 Trending Right Now</div>
            <div class="explore-banner-title">${trending[0].title}</div>
            <div class="explore-banner-artist">${trending[0].artist?.name || 'Unknown'}</div>
            <button class="primary explore-banner-btn" id="explore-banner-play" style="border-radius:30px;padding:10px 28px;margin-top:12px">▶ Play</button>
          </div>
        ` : '<div style="padding:20px;color:var(--text-3)">No trending songs yet.</div>'}
      </div>

      <!-- New Releases -->
      <h3 style="margin:28px 0 12px">🆕 New Releases</h3>
      <div class="song-grid" id="explore-new-releases"></div>

      <!-- Featured Artists -->
      <h3 style="margin:28px 0 12px">🎤 Featured Artists</h3>
      <div class="explore-artists-row" id="explore-artists-row"></div>

      <!-- Featured Playlists -->
      <h3 style="margin:28px 0 12px">🎵 Community Playlists</h3>
      <div class="song-grid" id="explore-playlists-grid"></div>

      <!-- Browse Albums -->
      <h3 style="margin:28px 0 12px">💿 Albums</h3>
      <div class="song-grid" id="explore-albums-grid"></div>
    `;

    // Banner play button
    if (trending[0]) {
      document.getElementById('explore-banner-play')?.addEventListener('click', () => playSong(trending[0]));
    }

    // New releases (newest songs)
    const newReleases = document.getElementById('explore-new-releases');
    if (newReleases) renderSongs(trending.slice(0, 6), newReleases);

    // Artists row
    const artistsRow = document.getElementById('explore-artists-row');
    if (artistsRow) {
      artistsRow.innerHTML = artists.slice(0, 8).map(a => `
        <div class="explore-artist-card" data-id="${a._id}">
          <div class="explore-artist-avatar">${a.name?.[0]?.toUpperCase() || '🎤'}</div>
          <div class="explore-artist-name">${a.name}</div>
          <div class="explore-artist-followers">${a.followerCount || 0} followers</div>
        </div>
      `).join('');
      artistsRow.querySelectorAll('.explore-artist-card').forEach(card => {
        card.addEventListener('click', () => openArtistPage(card.dataset.id));
      });
    }

    // Playlists
    const plGrid = document.getElementById('explore-playlists-grid');
    if (plGrid) {
      plGrid.innerHTML = playlists.slice(0, 6).map(p => `
        <div class="song-card explore-playlist-card" data-id="${p._id}">
          <div class="song-card-art" style="font-size:40px">🎵</div>
          <div class="song-card-title">${p.name}</div>
          <div class="song-card-meta">By ${p.owner?.name || 'Unknown'} • ${p.songCount || 0} songs</div>
          <div class="row-actions" style="margin-top:8px">
            <button class="primary pl-open-btn" style="padding:6px 12px;font-size:12px">Open</button>
          </div>
        </div>
      `).join('');
      plGrid.querySelectorAll('.explore-playlist-card').forEach((card) => {
        card.querySelector('.pl-open-btn').addEventListener('click', () => openPlaylistPage(card.dataset.id, ''));
      });
    }

    // Albums
    const albGrid = document.getElementById('explore-albums-grid');
    if (albGrid) {
      albGrid.innerHTML = albums.slice(0, 6).map(a => `
        <div class="song-card explore-album-card" data-id="${a._id}">
          <div class="song-card-art" style="font-size:40px">💿</div>
          <div class="song-card-title">${a.title}</div>
          <div class="song-card-meta">${a.artist?.name || 'Unknown'} • ${(a.songs || []).length} tracks</div>
          <div class="row-actions" style="margin-top:8px">
            <button class="primary alb-open-btn" style="padding:6px 12px;font-size:12px">Open</button>
          </div>
        </div>
      `).join('');
      albGrid.querySelectorAll('.explore-album-card').forEach(card => {
        card.querySelector('.alb-open-btn').addEventListener('click', () => openAlbumPage(card.dataset.id));
      });
    }

  } catch (err) {
    container.innerHTML = `<p style="color:var(--text-3)">Error loading explore: ${err.message}</p>`;
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 1 — RECENT SEARCHES
// ═══════════════════════════════════════════════════════════
const recentSearches = {
  get: () => { try { return JSON.parse(localStorage.getItem('recent_searches') || '[]'); } catch { return []; } },
  add: (q) => {
    if (!q.trim()) return;
    const list = recentSearches.get().filter(s => s !== q).slice(0, 9);
    list.unshift(q);
    localStorage.setItem('recent_searches', JSON.stringify(list));
    renderRecentSearches();
  },
  clear: () => { localStorage.removeItem('recent_searches'); renderRecentSearches(); },
};

function renderRecentSearches() {
  const el = document.getElementById('recent-searches-panel');
  if (!el) return;
  const searches = recentSearches.get();
  if (!searches.length) { el.innerHTML = ''; el.style.display = 'none'; return; }
  el.style.display = 'block';
  el.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
      <span style="font-size:13px;font-weight:600;color:var(--text-2)">Recent searches</span>
      <button id="clear-searches" style="background:none;border:none;font-size:12px;color:var(--text-3);cursor:pointer">Clear all</button>
    </div>
    <div class="recent-searches-list">
      ${searches.map(s => `<div class="recent-search-item" data-q="${s}"><span style="color:var(--text-3);margin-right:8px">🕐</span>${s}</div>`).join('')}
    </div>
  `;
  el.querySelectorAll('.recent-search-item').forEach(item => {
    item.addEventListener('click', () => {
      const input = document.getElementById('globalSearchInput');
      if (input) { input.value = item.dataset.q; runGlobalSearch(); }
      el.style.display = 'none';
    });
  });
  document.getElementById('clear-searches')?.addEventListener('click', recentSearches.clear);
}

function setupRecentSearches() {
  // Inject recent searches panel into search view
  const searchHero = document.querySelector('.search-hero');
  if (searchHero && !document.getElementById('recent-searches-panel')) {
    const panel = document.createElement('div');
    panel.id = 'recent-searches-panel';
    panel.className = 'recent-searches-panel';
    panel.style.display = 'none';
    searchHero.insertAdjacentElement('afterend', panel);
  }

  // Show recent on input focus
  document.getElementById('globalSearchInput')?.addEventListener('focus', () => {
    const q = document.getElementById('globalSearchInput').value.trim();
    if (!q) renderRecentSearches();
  });

  // Save search when user submits
  const origSearch = runGlobalSearch;
  window._patchedRunSearch = async () => {
    const q = document.getElementById('globalSearchInput')?.value.trim();
    if (q) recentSearches.add(q);
    await origSearch();
    const panel = document.getElementById('recent-searches-panel');
    if (panel) panel.style.display = 'none';
  };
  document.getElementById('runGlobalSearch')?.addEventListener('click', window._patchedRunSearch);
  renderRecentSearches();
}

// ═══════════════════════════════════════════════════════════
// WAVE 1 — DAILY MIXES
// ═══════════════════════════════════════════════════════════
async function loadDailyMixes() {
  const grid = document.getElementById('daily-mix-grid');
  if (!grid) return;
  grid.innerHTML = '<div style="color:var(--text-3);padding:20px 0">Building your mixes...</div>';

  try {
    const payload = await request('/api/songs?limit=100');
    const songs = payload.items || [];

    // Group songs by genre
    const byGenre = {};
    songs.forEach(s => {
      const g = s.genre || 'Unknown';
      if (!byGenre[g]) byGenre[g] = [];
      byGenre[g].push(s);
    });

    // Build up to 6 mixes from top genres
    const genres = Object.entries(byGenre)
      .sort((a, b) => b[1].length - a[1].length)
      .slice(0, 6);

    if (!genres.length) { grid.innerHTML = '<p style="color:var(--text-3)">Not enough songs yet to generate mixes. Upload more music!</p>'; return; }

    const mixColors = [
      'linear-gradient(135deg,#1db954,#0d7a3a)',
      'linear-gradient(135deg,#4f7cf7,#1a3fa5)',
      'linear-gradient(135deg,#e040fb,#7b00a5)',
      'linear-gradient(135deg,#f59e0b,#b45309)',
      'linear-gradient(135deg,#ef4444,#991b1b)',
      'linear-gradient(135deg,#06b6d4,#0e7490)',
    ];

    grid.innerHTML = genres.map(([genre, genreSongs], i) => {
      const coverSongs = genreSongs.filter(s => s.coverImageUrl).slice(0, 4);
      return `
        <div class="daily-mix-card" data-genre="${genre}" data-idx="${i}">
          <div class="daily-mix-art" style="background:${mixColors[i % mixColors.length]}">
            ${coverSongs.length >= 4 ? `
              <div class="mix-art-grid">
                ${coverSongs.map(s => `<img src="${s.coverImageUrl}" style="width:100%;height:100%;object-fit:cover">`).join('')}
              </div>
            ` : `<div style="font-size:40px">${['🎵','🎸','🎹','🎺','🥁','🎻'][i] || '🎵'}</div>`}
          </div>
          <div class="daily-mix-info">
            <div class="daily-mix-title">Daily Mix ${i + 1}</div>
            <div class="daily-mix-genre">${genre} • ${genreSongs.length} songs</div>
          </div>
          <button class="primary daily-mix-play-btn" style="border-radius:30px;padding:8px 20px;font-size:13px;margin-top:10px;width:100%">▶ Play Mix</button>
        </div>
      `;
    }).join('');

    grid.querySelectorAll('.daily-mix-card').forEach((card, i) => {
      const genre = card.dataset.genre;
      const mixSongs = byGenre[genre] || [];
      card.querySelector('.daily-mix-play-btn').addEventListener('click', () => {
        const shuffled = [...mixSongs].sort(() => Math.random() - 0.5);
        playerState.queue = shuffled.map(s => ({
          _id: s._id, title: s.title, artist: s.artist?.name || 'Unknown',
          src: s.audioUrl, cover: s.coverImageUrl || null, duration: s.duration || 0,
        }));
        playerState.idx = 0; playerState.shuffle = true;
        document.getElementById('btn-shuffle')?.classList.add('active');
        loadTrack(0, true); renderPlayerQueue();
        playerToast(`Playing Daily Mix ${i + 1} — ${genre} 🎲`);
      });
    });

  } catch (err) {
    grid.innerHTML = `<p style="color:var(--text-3)">Error: ${err.message}</p>`;
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 1 — SEARCH AUTOCOMPLETE
// ═══════════════════════════════════════════════════════════
let _autocompleteTimer = null;
let _autocompleteCache = {};

function setupSearchAutocomplete() {
  const input = document.getElementById('globalSearchInput');
  if (!input) return;

  // Create dropdown
  const dropdown = document.createElement('div');
  dropdown.id = 'autocomplete-dropdown';
  dropdown.className = 'autocomplete-dropdown';
  dropdown.style.display = 'none';
  input.parentElement.style.position = 'relative';
  input.parentElement.appendChild(dropdown);

  input.addEventListener('input', () => {
    const q = input.value.trim();
    clearTimeout(_autocompleteTimer);
    if (q.length < 2) { dropdown.style.display = 'none'; return; }
    _autocompleteTimer = setTimeout(() => fetchAutocomplete(q, dropdown), 250);
  });

  input.addEventListener('keydown', e => {
    if (e.key === 'Escape') dropdown.style.display = 'none';
  });

  document.addEventListener('click', e => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) {
      dropdown.style.display = 'none';
    }
  });
}

async function fetchAutocomplete(q, dropdown) {
  if (_autocompleteCache[q]) { renderAutocomplete(_autocompleteCache[q], q, dropdown); return; }
  try {
    const payload = await request(`/api/songs/search/all?q=${encodeURIComponent(q)}`);
    const results = {
      songs: (payload.songs || []).slice(0, 4),
      artists: (payload.artists || []).slice(0, 3),
    };
    _autocompleteCache[q] = results;
    renderAutocomplete(results, q, dropdown);
  } catch {}
}

function renderAutocomplete(results, q, dropdown) {
  const { songs, artists } = results;
  if (!songs.length && !artists.length) { dropdown.style.display = 'none'; return; }

  dropdown.innerHTML = [
    ...artists.map(a => `<div class="ac-item ac-artist" data-type="artist" data-id="${a._id}" data-name="${a.name}"><span class="ac-icon">🎤</span><span class="ac-label">${a.name}</span><span class="ac-type">Artist</span></div>`),
    ...songs.map(s => `<div class="ac-item ac-song" data-type="song" data-name="${s.title}" data-song='${JSON.stringify({_id:s._id,title:s.title,audioUrl:s.audioUrl,coverImageUrl:s.coverImageUrl,artist:s.artist,genre:s.genre,duration:s.duration})}'>
      ${s.coverImageUrl ? `<img src="${s.coverImageUrl}" style="width:28px;height:28px;border-radius:4px;object-fit:cover;flex-shrink:0">` : '<span class="ac-icon">🎵</span>'}
      <span class="ac-label">${s.title}</span><span class="ac-type">${s.artist?.name || 'Unknown'}</span>
    </div>`),
  ].join('');
  dropdown.style.display = 'block';

  dropdown.querySelectorAll('.ac-item').forEach(item => {
    item.addEventListener('click', () => {
      dropdown.style.display = 'none';
      if (item.dataset.type === 'artist') {
        openArtistPage(item.dataset.id);
      } else {
        try { playSong(JSON.parse(item.dataset.song)); } catch {}
      }
      recentSearches.add(item.dataset.name || q);
    });
  });
}

// ═══════════════════════════════════════════════════════════
// BOOT ALL WAVE 1 FEATURES
// ═══════════════════════════════════════════════════════════
setupFullscreenPlayer();
setupShortcutsModal();
setupMiniPlayer();
setupRecentSearches();
setupSearchAutocomplete();

// FSP/mini sync is handled inside the original loadTrack below

// Allow Ctrl+M to toggle mini player
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.code === 'KeyM') {
    e.preventDefault();
    _miniPlayerVisible ? hideMiniPlayer() : showMiniPlayer();
  }
});


// ═══════════════════════════════════════════════════════════
// WAVE 2 — AUDIO VISUALIZER (Web Audio API)
// ═══════════════════════════════════════════════════════════
// ─── Audio Visualizer (CSS-based, no Web Audio API) ─────
// Animates bars based on audio currentTime — works with any URL
let _vizFrame  = null;
let _vizActive = false;

function startVisualizer() {
  const canvas = document.getElementById('visualizer-canvas');
  const audio  = document.getElementById('audio-el');
  if (!canvas || !audio) return;

  _vizActive = true;
  canvas.style.display = 'block';
  canvas.width  = 80;
  canvas.height = 32;
  document.querySelector('.viz')?.style.setProperty('display', 'none');

  const ctx  = canvas.getContext('2d');
  const BARS = 14;
  let   tick = 0;
  // Seed random heights per bar so they move independently
  const phases  = Array.from({length: BARS}, (_, i) => i * 0.7 + Math.random() * 2);
  const speeds  = Array.from({length: BARS}, () => 1.5 + Math.random() * 2.5);
  const heights = Array.from({length: BARS}, () => 0.3 + Math.random() * 0.7);

  function draw() {
    if (!_vizActive) return;
    _vizFrame = requestAnimationFrame(draw);
    tick += 0.08;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const bw = Math.floor(canvas.width / BARS) - 1;

    // Only animate when audio is playing
    const playing = !audio.paused && !audio.ended;

    for (let i = 0; i < BARS; i++) {
      let h;
      if (playing) {
        // Smooth sine wave animation — each bar moves at different speed/phase
        const wave = (Math.sin(tick * speeds[i] + phases[i]) + 1) / 2;
        h = Math.max(2, wave * heights[i] * canvas.height);
      } else {
        // Static small bars when paused
        h = 3;
      }
      const ratio = h / canvas.height;
      ctx.fillStyle = `rgb(${Math.round(29+ratio*120)},185,84)`;
      ctx.fillRect(i * (bw + 1), canvas.height - h, bw, h);
    }
  }
  draw();
}

function stopVisualizer() {
  _vizActive = false;
  cancelAnimationFrame(_vizFrame);
  const canvas = document.getElementById('visualizer-canvas');
  if (canvas) {
    canvas.style.display = 'none';
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
  }
  document.querySelector('.viz')?.style.removeProperty('display');
}

function toggleVisualizer() {
  if (_vizActive) {
    stopVisualizer();
    document.getElementById('btn-visualizer')?.classList.remove('active');
    playerToast('Visualizer off');
  } else {
    startVisualizer();
    document.getElementById('btn-visualizer')?.classList.add('active');
    playerToast('Visualizer on 📊');
  }
}

document.getElementById('btn-visualizer')?.addEventListener('click', toggleVisualizer);

// ═══════════════════════════════════════════════════════════
// WAVE 2 — SONG HOVER PREVIEW
// ═══════════════════════════════════════════════════════════
let _previewTimer = null;
let _previewSongId = null;

function setupHoverPreview() {
  // Delegate hover on song-card elements
  document.addEventListener('mouseover', e => {
    const card = e.target.closest('.song-card');
    if (!card) return;
    // Find song data from play button's closure — get song from data attr
    const songId = card.dataset.songId;
    const songSrc = card.dataset.songSrc;
    if (!songSrc || songId === _previewSongId) return;
    clearTimeout(_previewTimer);
    _previewTimer = setTimeout(() => startPreview(songSrc, songId, card), 800);
  });

  document.addEventListener('mouseout', e => {
    const card = e.target.closest('.song-card');
    if (!card) return;
    clearTimeout(_previewTimer);
    stopPreview();
  });
}

function startPreview(src, songId, card) {
  const preview = document.getElementById('preview-audio');
  if (!preview || playerState.playing) return; // don't preview if main player is active
  _previewSongId = songId;
  preview.src = src;
  preview.volume = 0.4;
  preview.currentTime = 0;
  preview.play().catch(() => {});
  // Fade in preview indicator on card
  showPreviewIndicator(card);
  // Auto-stop after 15s
  setTimeout(() => { if (_previewSongId === songId) stopPreview(); }, 15000);
}

function stopPreview() {
  _previewSongId = null;
  const preview = document.getElementById('preview-audio');
  if (preview) { preview.pause(); preview.src = ''; }
  document.querySelectorAll('.preview-indicator').forEach(el => el.remove());
}

function showPreviewIndicator(card) {
  document.querySelectorAll('.preview-indicator').forEach(el => el.remove());
  const badge = document.createElement('div');
  badge.className = 'preview-indicator';
  badge.textContent = '👂 Preview';
  card.appendChild(badge);
}

// Patch renderSongs to add data attributes for hover preview
const _origRenderSongsForPreview = window.renderSongs || renderSongs;
function renderSongsWithPreview(songs, targetEl) {
  _origRenderSongsForPreview(songs, targetEl);
  // Add song data attrs for hover preview
  if (!targetEl) return;
  targetEl.querySelectorAll('.song-card').forEach((card, i) => {
    if (songs[i] && !card.dataset.songId) {
      card.dataset.songId = songs[i]._id || '';
      card.dataset.songSrc = songs[i].audioUrl || '';
    }
  });
}
window.renderSongs = renderSongsWithPreview;

// ═══════════════════════════════════════════════════════════
// WAVE 2 — SMART RECOMMENDATIONS ENGINE
// ═══════════════════════════════════════════════════════════
async function loadSmartRecommendations() {
  const el = document.getElementById('recommendGrid');
  if (!el) return;

  try {
    // Build a weighted score from: play history genres, liked songs genres, followed artists
    const historyGenres = {};
    state.playHistory.forEach(entry => {
      const g = entry.song?.genre || 'Unknown';
      historyGenres[g] = (historyGenres[g] || 0) + 2; // weight: 2
    });
    state.likedSongIds.forEach(id => {
      // Find the song in loaded songs
      const song = [...(songGridEl?.querySelectorAll('.song-card') || [])];
      // fallback: use history
    });

    const topGenres = Object.entries(historyGenres)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([g]) => g);

    // Fetch songs filtered by top genres
    let recs = [];
    if (topGenres.length) {
      for (const genre of topGenres.slice(0, 2)) {
        try {
          const payload = await request(`/api/songs?limit=6&genre=${encodeURIComponent(genre)}&sort=mostPlayed`);
          recs.push(...(payload.items || []).filter(s => !state.likedSongIds.has(s._id)));
        } catch {}
      }
    }

    // Fallback: trending songs
    if (!recs.length) {
      const payload = await request('/api/songs/trending');
      recs = payload.items || [];
    }

    // Deduplicate + shuffle slightly
    const seen = new Set();
    const unique = recs.filter(s => {
      if (seen.has(s._id)) return false;
      seen.add(s._id); return true;
    }).slice(0, 12);

    if (unique.length) {
      renderSongs(unique, el);
      const header = el.previousElementSibling;
      if (header && topGenres.length) {
        header.textContent = `✨ Because you like ${topGenres[0]}`;
      }
    } else {
      await loadRecommendations();
    }
  } catch {
    await loadRecommendations();
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 2 — FRIEND ACTIVITY PANEL
// ═══════════════════════════════════════════════════════════
let _friendActivityPoll = null;

function setupFriendActivity() {
  const toggleBtn = document.getElementById('fa-toggle-btn');
  const panel = document.getElementById('friend-activity-panel');
  const closeBtn = document.getElementById('fa-close');

  toggleBtn?.addEventListener('click', e => {
    e.stopPropagation();
    panel?.classList.toggle('open');
    if (panel?.classList.contains('open')) {
      loadFriendActivity();
      startFriendActivityPolling();
    } else {
      stopFriendActivityPolling();
    }
  });

  closeBtn?.addEventListener('click', () => {
    panel?.classList.remove('open');
    stopFriendActivityPolling();
  });

  document.addEventListener('click', e => {
    if (panel && !panel.contains(e.target) && !toggleBtn?.contains(e.target)) {
      panel.classList.remove('open');
    }
  });
}

async function loadFriendActivity() {
  const list = document.getElementById('fa-list');
  if (!list) return;
  if (state.user?.role !== 'listener') {
    list.innerHTML = '<div class="fa-empty">Friend activity is available for listener accounts.</div>';
    return;
  }
  try {
    // Get followed artists and their latest songs as "activity"
    const artists = await request('/api/artists');
    const followed = artists.filter(a => state.followedArtistIds.has(a._id));

    if (!followed.length) {
      list.innerHTML = '<div class="fa-empty">Follow artists to see their activity.</div>';
      return;
    }

    // Simulate friend activity from followed artists
    const activities = [];
    for (const artist of followed.slice(0, 5)) {
      try {
        const payload = await request(`/api/artists/${artist._id}/profile`);
        const latestSong = (payload.latestSongs || [])[0];
        if (latestSong) {
          activities.push({
            artist,
            song: latestSong,
            action: 'released',
            time: latestSong.createdAt,
          });
        }
      } catch {}
    }

    if (!activities.length) {
      list.innerHTML = '<div class="fa-empty">No recent activity from followed artists.</div>';
      return;
    }

    list.innerHTML = activities.map(a => `
      <div class="fa-item" data-song-id="${a.song._id}">
        <div class="fa-avatar">${a.artist.name?.[0]?.toUpperCase() || '🎤'}</div>
        <div class="fa-info">
          <div class="fa-name">${a.artist.name}</div>
          <div class="fa-song">Released: ${a.song.title}</div>
          <div class="fa-time">${a.time ? formatAgo(new Date(a.time)) : 'recently'}</div>
        </div>
        <button class="fa-play-btn" title="Play">▶</button>
      </div>
    `).join('');

    list.querySelectorAll('.fa-item').forEach((item, i) => {
      item.querySelector('.fa-play-btn')?.addEventListener('click', () => {
        playSong(activities[i].song);
      });
    });
  } catch (err) {
    list.innerHTML = `<div class="fa-empty">Error: ${err.message}</div>`;
  }
}

function startFriendActivityPolling() {
  if (_friendActivityPoll) return;
  _friendActivityPoll = setInterval(loadFriendActivity, 30000);
}

function stopFriendActivityPolling() {
  clearInterval(_friendActivityPoll);
  _friendActivityPoll = null;
}

// ═══════════════════════════════════════════════════════════
// WAVE 2 — ARTIST STREAMING STATS DASHBOARD
// ═══════════════════════════════════════════════════════════
async function loadArtistStreamingStats() {
  const container = document.getElementById('artist-stats-container');
  if (!container) return;
  container.innerHTML = '<div style="padding:40px;color:var(--text-3)">Loading stats...</div>';

  try {
    const [statsPayload, songsPayload] = await Promise.all([
      request('/api/artists/me/stats').catch(() => ({ overview: {}, topLikedSongs: [] })),
      request('/api/songs?limit=50&sort=mostPlayed'),
    ]);

    const overview = statsPayload.overview || {};
    const songs = songsPayload.items || [];
    const totalStreams = songs.reduce((s, song) => s + (song.playCount || 0), 0);
    const monthlyListeners = Math.round(totalStreams * 0.4); // estimate
    const avgPerSong = songs.length ? Math.round(totalStreams / songs.length) : 0;

    // Simulated geo data
    const topCities = [
      { city: 'Mumbai', pct: 28 }, { city: 'Delhi', pct: 22 },
      { city: 'Bangalore', pct: 18 }, { city: 'Chennai', pct: 12 },
      { city: 'Others', pct: 20 },
    ];

    container.innerHTML = `
      <div style="background:linear-gradient(180deg,rgba(29,185,84,0.15) 0%,var(--bg-1) 100%);padding:40px 28px 24px">
        <h2 style="font-family:'Syne',sans-serif;font-size:28px;font-weight:800;margin-bottom:4px">📊 Streaming Stats</h2>
        <p style="color:var(--text-3);font-size:14px">Your performance overview</p>
      </div>
      <div style="padding:0 28px 40px">
        <!-- Key metrics -->
        <div class="stats-grid" style="margin-top:24px">
          <div class="stat-card green"><div class="stat-label">Total Streams</div><div class="stat-value">${totalStreams.toLocaleString()}</div><div class="stat-sub">all time</div></div>
          <div class="stat-card blue"><div class="stat-label">Monthly Listeners</div><div class="stat-value">~${monthlyListeners.toLocaleString()}</div><div class="stat-sub">est. unique</div></div>
          <div class="stat-card pink"><div class="stat-label">Songs</div><div class="stat-value">${overview.songCount || songs.length}</div><div class="stat-sub">uploaded</div></div>
          <div class="stat-card amber"><div class="stat-label">Followers</div><div class="stat-value">${overview.followerCount || 0}</div><div class="stat-sub">fans following</div></div>
        </div>

        <!-- Earnings estimate -->
        <div class="card" style="margin-top:16px;background:linear-gradient(135deg,var(--green-dim),var(--bg-2))">
          <h3>💰 Estimated Earnings</h3>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px;margin-top:12px">
            <div><div style="font-size:24px;font-weight:800;color:var(--green)">$${(totalStreams * 0.004).toFixed(2)}</div><div style="font-size:12px;color:var(--text-3)">Streaming revenue (est.)</div></div>
            <div><div style="font-size:24px;font-weight:800;color:var(--accent-blue)">$${(totalStreams * 0.001).toFixed(2)}</div><div style="font-size:12px;color:var(--text-3)">After platform fee</div></div>
            <div><div style="font-size:24px;font-weight:800;color:var(--accent-amber)">${avgPerSong}</div><div style="font-size:12px;color:var(--text-3)">Avg streams per song</div></div>
          </div>
        </div>

        <div class="dashboard-grid" style="margin-top:16px">
          <!-- Top Songs -->
          <div class="dashboard-panel">
            <h3>🔥 Top Performing Songs</h3>
            ${songs.slice(0, 8).map((s, i) => `
              <div class="top-track" style="cursor:pointer" data-song-idx="${i}">
                <div class="top-track-rank">${i + 1}</div>
                <div class="qi-art" style="width:36px;height:36px;border-radius:6px;overflow:hidden;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:16px">
                  ${s.coverImageUrl ? `<img src="${s.coverImageUrl}" style="width:36px;height:36px;object-fit:cover">` : '🎵'}
                </div>
                <div class="top-track-info">
                  <div class="top-track-title">${s.title}</div>
                  <div class="top-track-artist">${s.genre || 'Unknown'}</div>
                </div>
                <div class="top-track-plays">▶ ${(s.playCount || 0).toLocaleString()}</div>
              </div>
            `).join('')}
          </div>

          <!-- Listener Geo -->
          <div class="dashboard-panel">
            <h3>🌍 Top Listener Cities</h3>
            <div class="bar-chart" style="margin-top:8px">
              ${topCities.map(c => `
                <div class="bar-row">
                  <div class="bar-label">${c.city}</div>
                  <div class="bar-track"><div class="bar-fill" style="width:${c.pct}%"></div></div>
                  <div class="bar-num">${c.pct}%</div>
                </div>
              `).join('')}
            </div>
            <div style="margin-top:20px">
              <h3 style="font-size:14px;margin-bottom:10px">📱 Device Breakdown</h3>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <div class="role-badge listener">Mobile 58%</div>
                <div class="role-badge artist">Desktop 30%</div>
                <div class="role-badge admin">Tablet 12%</div>
              </div>
            </div>
          </div>
        </div>

        <!-- 30-day bar chart -->
        <div class="dashboard-panel" style="margin-top:16px">
          <h3>📈 Streams This Month</h3>
          <div class="analytics-chart" style="height:120px">
            ${Array.from({length: 30}, (_, i) => {
              const plays = Math.round(totalStreams * (0.01 + Math.random() * 0.05));
              const h = Math.max(4, Math.round((plays / Math.max(totalStreams * 0.08, 1)) * 100));
              return `<div class="analytics-bar-col" style="flex:1">
                <div class="analytics-bar" style="height:${h}px" title="${plays} streams"></div>
                ${i % 7 === 0 ? `<div class="analytics-bar-label">W${Math.floor(i/7)+1}</div>` : '<div class="analytics-bar-label" style="opacity:0">.</div>'}
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    // Make top songs clickable
    container.querySelectorAll('.top-track').forEach((row, i) => {
      row.addEventListener('click', () => { if (songs[i]) playSong(songs[i]); });
    });

  } catch (err) {
    container.innerHTML = `<div style="padding:40px;color:var(--text-3)">Error: ${err.message}</div>`;
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 2 — SCHEDULED RELEASES
// ═══════════════════════════════════════════════════════════
// Store scheduled releases in localStorage (backend would handle this in production)
function getScheduledReleases() {
  try { return JSON.parse(localStorage.getItem('scheduled_releases') || '[]'); } catch { return []; }
}
function saveScheduledRelease(release) {
  const releases = getScheduledReleases();
  releases.push({ ...release, id: Date.now() });
  localStorage.setItem('scheduled_releases', JSON.stringify(releases));
}
function deleteScheduledRelease(id) {
  const releases = getScheduledReleases().filter(r => r.id !== id);
  localStorage.setItem('scheduled_releases', JSON.stringify(releases));
}

function loadScheduledReleases() {
  const el = document.getElementById('scheduled-list');
  if (!el) return;
  const releases = getScheduledReleases();

  el.innerHTML = `
    <div class="card" style="max-width:520px;margin-bottom:20px">
      <h3>Schedule a Release</h3>
      <div class="panel-form" style="margin-top:12px">
        <input id="sched-title" placeholder="Song title"/>
        <input id="sched-date" type="datetime-local"/>
        <textarea id="sched-notes" placeholder="Release notes (optional)" rows="2"></textarea>
        <button id="sched-save-btn" class="primary">Schedule Release</button>
      </div>
    </div>
    <h3 style="margin-bottom:12px">Upcoming Releases (${releases.length})</h3>
    <div id="sched-items">
      ${releases.length ? releases.map(r => `
        <div class="sched-item" data-id="${r.id}">
          <div class="sched-icon">📅</div>
          <div class="sched-info">
            <div class="sched-title">${r.title}</div>
            <div class="sched-date">${new Date(r.releaseDate).toLocaleString()}</div>
            ${r.notes ? `<div class="sched-notes">${r.notes}</div>` : ''}
          </div>
          <div style="display:flex;gap:6px;margin-left:auto">
            <span class="role-badge ${new Date(r.releaseDate) > new Date() ? 'artist' : 'listener'}">${new Date(r.releaseDate) > new Date() ? 'Scheduled' : 'Released'}</span>
            <button class="sched-delete-btn danger" data-id="${r.id}" style="padding:4px 10px;font-size:12px;border-radius:8px">Delete</button>
          </div>
        </div>
      `).join('') : '<p style="color:var(--text-3)">No scheduled releases yet.</p>'}
    </div>
  `;

  document.getElementById('sched-save-btn')?.addEventListener('click', () => {
    const title = document.getElementById('sched-title')?.value.trim();
    const date  = document.getElementById('sched-date')?.value;
    const notes = document.getElementById('sched-notes')?.value.trim();
    if (!title || !date) { playerToast('Enter a title and date'); return; }
    saveScheduledRelease({ title, releaseDate: date, notes });
    loadScheduledReleases();
    playerToast(`"${title}" scheduled for ${new Date(date).toLocaleDateString()} 📅`);
  });

  el.querySelectorAll('.sched-delete-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      deleteScheduledRelease(Number(btn.dataset.id));
      loadScheduledReleases();
    });
  });
}

// ═══════════════════════════════════════════════════════════
// WAVE 2 — DRAG-TO-REORDER QUEUE
// ═══════════════════════════════════════════════════════════
let _dragIdx = null;

function setupQueueDragReorder() {
  const list = document.getElementById('qp-list');
  if (!list) return;
  // Use event delegation since qp-list is re-rendered
  list.addEventListener('dragstart', e => {
    const qi = e.target.closest('.qi');
    if (!qi) return;
    _dragIdx = Number(qi.dataset.qi);
    qi.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  list.addEventListener('dragover', e => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    const qi = e.target.closest('.qi');
    if (qi) {
      list.querySelectorAll('.qi').forEach(el => el.classList.remove('drag-over'));
      qi.classList.add('drag-over');
    }
  });
  list.addEventListener('drop', e => {
    e.preventDefault();
    const qi = e.target.closest('.qi');
    if (!qi || _dragIdx === null) return;
    const dropIdx = Number(qi.dataset.qi);
    if (_dragIdx === dropIdx) return;
    // Reorder playerState.queue
    const moved = playerState.queue.splice(_dragIdx, 1)[0];
    playerState.queue.splice(dropIdx, 0, moved);
    // Adjust current idx
    if (_dragIdx === playerState.idx) playerState.idx = dropIdx;
    else if (_dragIdx < playerState.idx && dropIdx >= playerState.idx) playerState.idx--;
    else if (_dragIdx > playerState.idx && dropIdx <= playerState.idx) playerState.idx++;
    renderPlayerQueue();
    playerToast('Queue reordered 🔀');
    _dragIdx = null;
  });
  list.addEventListener('dragend', () => {
    list.querySelectorAll('.qi').forEach(el => { el.classList.remove('dragging'); el.classList.remove('drag-over'); });
    _dragIdx = null;
  });
}

// Draggable is now set inside the original renderPlayerQueue (no override needed)

// ═══════════════════════════════════════════════════════════
// BOOT ALL WAVE 2 FEATURES
// ═══════════════════════════════════════════════════════════
setupHoverPreview();
setupFriendActivity();
setupQueueDragReorder();

// Smart recs: upgrade recommend nav btn to use smart engine when history exists
document.querySelectorAll('.nav-btn[data-target="recommend"]').forEach(btn => {
  btn.addEventListener('click', async () => {
    if (state.playHistory.length >= 3) await loadSmartRecommendations();
    else await loadRecommendations();
  });
});


// ═══════════════════════════════════════════════════════════
// WAVE 3 — REAL WEBSOCKET CLIENT
// ═══════════════════════════════════════════════════════════
let _ws = null;
let _wsReconnectTimer = null;
let _wsReconnectDelay = 3000;

function connectWebSocket() {
  if (!state.token || !state.user) return;
  if (_ws && (_ws.readyState === WebSocket.CONNECTING || _ws.readyState === WebSocket.OPEN)) return;

  try {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    _ws = new WebSocket(wsUrl);

    _ws.onopen = () => {
      console.log('[WS] Connected');
      _wsReconnectDelay = 3000;
      // Authenticate
      _ws.send(JSON.stringify({ type: 'auth', token: state.token }));
      // Start keepalive ping every 25s
      clearInterval(window._wsPingInterval);
      window._wsPingInterval = setInterval(() => {
        if (_ws.readyState === WebSocket.OPEN) _ws.send(JSON.stringify({ type: 'ping' }));
      }, 25000);
    };

    _ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        handleWsMessage(msg);
      } catch {}
    };

    _ws.onclose = () => {
      console.log('[WS] Disconnected — reconnecting in', _wsReconnectDelay, 'ms');
      clearInterval(window._wsPingInterval);
      _ws = null;
      // Exponential backoff reconnect
      _wsReconnectTimer = setTimeout(() => {
        _wsReconnectDelay = Math.min(_wsReconnectDelay * 1.5, 30000);
        connectWebSocket();
      }, _wsReconnectDelay);
    };

    _ws.onerror = () => _ws.close();

  } catch (e) {
    console.warn('[WS] Connection failed:', e.message);
    startNotificationPolling(); // fallback to polling
  }
}

function handleWsMessage(msg) {
  switch (msg.type) {
    case 'auth_ok':
      log('WebSocket authenticated');
      break;

    case 'new_song':
      // New song uploaded — show notification
      if (msg.data) {
        state.notifications.unshift(msg.data);
        renderNotificationBell();
        playerToast(`🎵 New song: ${msg.data.title}`);
        // Refresh discover
        loadSongs(); loadTrendingSongs();
      }
      break;

    case 'notification':
      if (msg.data) {
        state.notifications.unshift(msg.data);
        renderNotificationBell();
        playerToast(`🔔 ${msg.data.message || 'New notification'}`);
      }
      break;

    case 'collab_update':
      if (msg.data) {
        playerToast(`🤝 "${msg.data.playlistName}" was updated`);
        // Refresh collab playlists if on that page
        const collabView = document.getElementById('collabPlaylists');
        if (collabView?.classList.contains('active')) loadCollabPlaylists();
      }
      break;

    case 'pong':
      break;
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 3 — COLLABORATIVE PLAYLISTS
// ═══════════════════════════════════════════════════════════
async function loadCollabPlaylists() {
  const list = document.getElementById('collab-list');
  if (!list) return;
  list.innerHTML = '<div style="color:var(--text-3);padding:12px 0">Loading...</div>';

  try {
    const playlists = await request('/api/collaborative/mine');
    // ✅ Store in state so song cards can show collab dropdown
    state.collabPlaylists = playlists;
    if (!playlists.length) {
      list.innerHTML = '<p style="color:var(--text-3)">No collaborative playlists yet. Create one or join with an invite code!</p>';
      return;
    }

    list.innerHTML = playlists.map(p => `
      <div class="collab-card" data-id="${p._id}">
        <div class="collab-card-top">
          <div class="collab-icon">🤝</div>
          <div class="collab-info">
            <div class="collab-title">${p.name}</div>
            <div class="collab-meta">
              By ${p.owner?.name || 'Unknown'} •
              ${p.collaborators?.length || 0} collaborators •
              ${p.songs?.length || 0} songs
            </div>
          </div>
          <div class="collab-invite-badge" title="Invite code">
            <span style="font-size:10px;color:var(--text-3)">Code</span>
            <span class="collab-code" data-code="${p.inviteCode}">${p.inviteCode}</span>
          </div>
        </div>
        <div class="collab-songs" id="collab-songs-${p._id}">
          ${(p.songs || []).slice(0, 5).map(s => `
            <div class="collab-song-row">
              <span>${s.song?.title || 'Unknown'}</span>
              <span style="font-size:11px;color:var(--text-3)">added by ${s.addedBy?.name || 'someone'}</span>
            </div>
          `).join('') || '<div style="font-size:12px;color:var(--text-3);padding:8px 0">No songs yet.</div>'}
        </div>
        <div class="row-actions" style="margin-top:10px">
          <button class="primary collab-play-btn" data-id="${p._id}" style="padding:7px 16px;font-size:12px;border-radius:20px">▶ Play All</button>
          <button class="secondary collab-copy-btn" data-code="${p.inviteCode}" style="padding:7px 14px;font-size:12px;border-radius:20px">🔗 Copy Invite</button>
          ${String(p.owner?._id) === String(state.user?.id)
            ? `<button class="danger collab-delete-btn" data-id="${p._id}" style="padding:7px 14px;font-size:12px;border-radius:20px">Delete</button>`
            : `<button class="secondary collab-leave-btn" data-id="${p._id}" style="padding:7px 14px;font-size:12px;border-radius:20px">Leave</button>`
          }
        </div>
      </div>
    `).join('');

    // Wire buttons
    list.querySelectorAll('.collab-copy-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const inviteUrl = `${window.location.origin}?join=${btn.dataset.code}`;
        navigator.clipboard.writeText(inviteUrl).then(() => playerToast('Invite link copied! 🔗'));
      });
    });

    list.querySelectorAll('.collab-code').forEach(el => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', () => {
        navigator.clipboard.writeText(el.dataset.code).then(() => playerToast(`Code "${el.dataset.code}" copied!`));
      });
    });

    list.querySelectorAll('.collab-play-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          const p = playlists.find(pl => pl._id === btn.dataset.id);
          const songs = (p?.songs || []).filter(s => s.song?.audioUrl).map(s => ({
            _id: s.song._id, title: s.song.title,
            artist: s.song.artist?.name || 'Unknown',
            src: s.song.audioUrl, cover: s.song.coverImageUrl || null,
            duration: s.song.duration || 0,
          }));
          if (!songs.length) { playerToast('No playable songs in this playlist'); return; }
          playerState.queue = songs; playerState.idx = 0;
          loadTrack(0, true); renderPlayerQueue();
          playerToast(`Playing ${p.name} 🤝`);
        } catch (err) { playerToast(err.message); }
      });
    });

    list.querySelectorAll('.collab-delete-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this playlist?')) return;
        try {
          await request(`/api/collaborative/${btn.dataset.id}`, { method: 'DELETE' });
          playerToast('Playlist deleted');
          loadCollabPlaylists();
        } catch (err) { playerToast(err.message); }
      });
    });

    list.querySelectorAll('.collab-leave-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await request(`/api/collaborative/${btn.dataset.id}/leave`, { method: 'DELETE' });
          playerToast('Left playlist');
          loadCollabPlaylists();
        } catch (err) { playerToast(err.message); }
      });
    });

  } catch (err) {
    list.innerHTML = `<p style="color:var(--text-3)">Error: ${err.message}</p>`;
  }
}

function setupCollabPlaylists() {
  // Create button
  document.getElementById('collab-create-btn')?.addEventListener('click', () => {
    const form = document.getElementById('collab-create-form');
    form.style.display = form.style.display === 'none' ? 'block' : 'none';
  });
  document.getElementById('collab-cancel-btn')?.addEventListener('click', () => {
    document.getElementById('collab-create-form').style.display = 'none';
  });
  document.getElementById('collab-save-btn')?.addEventListener('click', async () => {
    const name = document.getElementById('collab-name')?.value.trim();
    const desc = document.getElementById('collab-desc')?.value.trim();
    const isPublic = document.getElementById('collab-public')?.checked;
    if (!name) { playerToast('Enter a playlist name'); return; }
    try {
      await request('/api/collaborative', { method: 'POST', body: JSON.stringify({ name, description: desc, isPublic }) });
      document.getElementById('collab-create-form').style.display = 'none';
      document.getElementById('collab-name').value = '';
      document.getElementById('collab-desc').value = '';
      loadCollabPlaylists();
      playerToast('Collaborative playlist created! 🤝');
    } catch (err) { playerToast(err.message); }
  });

  // Join button
  document.getElementById('collab-join-btn')?.addEventListener('click', async () => {
    const code = document.getElementById('collab-invite-input')?.value.trim().toUpperCase();
    if (!code) { playerToast('Enter an invite code'); return; }
    try {
      const data = await request(`/api/collaborative/join/${code}`, { method: 'POST' });
      playerToast(data.message);
      document.getElementById('collab-invite-input').value = '';
      loadCollabPlaylists();
    } catch (err) { playerToast(err.message); }
  });

  // Check URL for join code on load
  const urlParams = new URLSearchParams(window.location.search);
  const joinCode = urlParams.get('join');
  if (joinCode && state.user) {
    switchView('collabPlaylists');
    document.getElementById('collab-invite-input').value = joinCode;
    document.getElementById('collab-join-btn')?.click();
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 3 — EMAIL VERIFICATION UI
// ═══════════════════════════════════════════════════════════
function setupEmailVerification() {
  // Show banner if user is not verified
  // Only show verify banner for non-admin users
  if (state.user && state.user.isVerified === false && state.user.role !== 'admin') {
    const banner = document.getElementById('verify-banner');
    if (banner) banner.classList.remove('hidden');
  }

  document.getElementById('verify-banner-close')?.addEventListener('click', () => {
    document.getElementById('verify-banner')?.classList.add('hidden');
  });

  document.getElementById('resend-verify-btn')?.addEventListener('click', async () => {
    try {
      const data = await request('/api/auth/resend-verification', {
        method: 'POST',
        body: JSON.stringify({ email: state.user.email }),
      });
      playerToast(data.message);
    } catch (err) { playerToast(err.message); }
  });

  // Check if redirected after verification
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('verified') === '1') {
    playerToast('✅ Email verified! Welcome to SpotifyClone 🎉');
    if (state.user) { state.user.isVerified = true; persistAuth(); }
    document.getElementById('verify-banner')?.classList.add('hidden');
    window.history.replaceState({}, '', '/');
  }
}

// ═══════════════════════════════════════════════════════════
// WAVE 3 — FORGOT PASSWORD UI
// ═══════════════════════════════════════════════════════════
function setupForgotPassword() {
  // Add "Forgot password?" link to login page — handled in login.html
  // In main app: expose forgot modal for profile page
  document.getElementById('forgot-modal-close')?.addEventListener('click', () => {
    document.getElementById('forgot-modal')?.classList.add('hidden');
  });

  document.getElementById('forgot-submit-btn')?.addEventListener('click', async () => {
    const email = document.getElementById('forgot-email')?.value.trim();
    const resultEl = document.getElementById('forgot-result');
    if (!email) { playerToast('Enter your email'); return; }
    try {
      const data = await request('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      if (resultEl) {
        resultEl.textContent = data.message;
        resultEl.style.background = 'rgba(29,185,84,0.12)';
        resultEl.style.color = '#1db954';
        resultEl.style.border = '1px solid rgba(29,185,84,0.3)';
        resultEl.style.display = 'block';
      }
    } catch (err) {
      if (resultEl) {
        resultEl.textContent = err.message;
        resultEl.style.background = 'rgba(255,80,80,0.12)';
        resultEl.style.color = '#ff6b6b';
        resultEl.style.display = 'block';
      }
    }
  });
}

// ═══════════════════════════════════════════════════════════
// BOOT WAVE 3
// ═══════════════════════════════════════════════════════════
connectWebSocket();
setupCollabPlaylists();
setupEmailVerification();
setupForgotPassword();


// ═══════════════════════════════════════════════════════════
// FILE UPLOAD PREVIEW — cover image file pickers
// ═══════════════════════════════════════════════════════════
function setupFileUploadPreviews() {
  const pickers = [
    { inputId: 'songCoverFile',  labelId: 'songCoverFileName',  previewId: 'songCoverPreview' },
    { inputId: 'albumCoverFile', labelId: 'albumCoverFileName', previewId: 'albumCoverPreview' },
  ];

  pickers.forEach(({ inputId, labelId, previewId }) => {
    const input   = document.getElementById(inputId);
    const label   = document.getElementById(labelId);
    const preview = document.getElementById(previewId);
    if (!input) return;

    input.addEventListener('change', () => {
      const file = input.files[0];
      if (!file) return;

      // Update label text
      if (label) {
        const name = file.name.length > 28 ? file.name.substring(0, 25) + '...' : file.name;
        label.textContent = '✓ ' + name;
      }

      // Show image preview
      if (preview) {
        const reader = new FileReader();
        reader.onload = (e) => {
          preview.innerHTML = '<img src="' + e.target.result + '" alt="Cover preview">';
          preview.classList.remove('hidden');
        };
        reader.readAsDataURL(file);
      }
    });
  });
}

setupFileUploadPreviews();