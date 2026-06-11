// GASデプロイ後にここにURLを貼る
const API_URL = 'https://script.google.com/macros/s/AKfycbwxPASWw78ecfGCVeYob8iA8OAe53ZJruMbSBhZrFbx2vn1_Odq6o_1EeR4YtRP8QVJ/exec';

let songs = [];
let selectedTags = new Set();

function getYouTubeId(url) {
  const long = url.match(/[?&]v=([^&]+)/);
  if (long) return long[1];
  const short = url.match(/youtu\.be\/([^?&]+)/);
  if (short) return short[1];
  return null;
}

function getThumbnail(url) {
  const id = getYouTubeId(url);
  return id ? `https://img.youtube.com/vi/${id}/mqdefault.jpg` : '';
}

function renderSongs(filteredSongs) {
  const list = document.getElementById('song-list');
  const count = document.getElementById('result-count');

  if (filteredSongs.length === 0) {
    list.innerHTML = '<div class="no-results">条件に合う曲が見つかりませんでした</div>';
    count.textContent = '(0)';
    return;
  }

  count.textContent = `(${filteredSongs.length})`;

  list.innerHTML = filteredSongs.map(song => {
    const tagsHtml = song.tags.map(tag => {
      const isMatched = selectedTags.has(tag);
      return `<span class="song-tag${isMatched ? ' matched' : ''}">${tag}</span>`;
    }).join('');

    return `
      <div class="song-card">
        <a href="${song.youtube}" target="_blank" rel="noopener">
          <img class="song-thumbnail" src="${getThumbnail(song.youtube)}" alt="${song.title}" loading="lazy">
          <div class="song-info">
            <div class="song-title">${song.title}</div>
            <div class="song-artist">${song.artist}</div>
            <div class="song-tags">${tagsHtml}</div>
          </div>
        </a>
      </div>
    `;
  }).join('');
}

function filterSongs() {
  if (selectedTags.size === 0) {
    renderSongs(songs);
    return;
  }

  const minMatch = selectedTags.size === 1 ? 1 : 2;
  const filtered = songs.filter(song => {
    const matchCount = song.tags.filter(tag => selectedTags.has(tag)).length;
    return matchCount >= minMatch;
  });
  renderSongs(filtered);
}

function setupTags() {
  document.querySelectorAll('.tag-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tag = btn.dataset.tag;
      const category = btn.closest('.category');
      const isExclusive = category.classList.contains('exclusive');

      if (btn.classList.contains('active')) {
        btn.classList.remove('active');
        selectedTags.delete(tag);
      } else {
        if (isExclusive) {
          category.querySelectorAll('.tag-btn').forEach(b => {
            b.classList.remove('active');
            selectedTags.delete(b.dataset.tag);
          });
        }
        btn.classList.add('active');
        selectedTags.add(tag);
      }
    });
  });

  document.getElementById('reset-btn').addEventListener('click', () => {
    document.querySelectorAll('.tag-btn.active').forEach(btn => {
      btn.classList.remove('active');
    });
    selectedTags.clear();
    document.querySelector('.results-section').classList.remove('visible');
  });

  document.getElementById('search-btn').addEventListener('click', () => {
    document.querySelector('.results-section').classList.add('visible');
    filterSongs();
  });
}

// === モーダル ===

function setupModal() {
  const overlay = document.getElementById('modal-overlay');
  const modalSelectedTags = new Set();

  document.getElementById('open-modal-btn').addEventListener('click', () => {
    overlay.classList.add('active');
  });

  document.getElementById('close-modal-btn').addEventListener('click', () => {
    closeModal(overlay, modalSelectedTags);
  });

  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal(overlay, modalSelectedTags);
  });

  document.querySelectorAll('.modal-tag-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const tag = btn.dataset.tag;
      const category = btn.closest('.modal-category');
      const isExclusive = category.classList.contains('exclusive');

      if (btn.classList.contains('active')) {
        btn.classList.remove('active');
        modalSelectedTags.delete(tag);
      } else {
        if (isExclusive) {
          category.querySelectorAll('.modal-tag-btn').forEach(b => {
            b.classList.remove('active');
            modalSelectedTags.delete(b.dataset.tag);
          });
        }
        btn.classList.add('active');
        modalSelectedTags.add(tag);
      }
    });
  });

  document.getElementById('submit-song-btn').addEventListener('click', () => {
    submitSong(modalSelectedTags, overlay);
  });
}

function closeModal(overlay, modalSelectedTags) {
  overlay.classList.remove('active');
  document.getElementById('add-title').value = '';
  document.getElementById('add-artist').value = '';
  document.getElementById('add-youtube').value = '';
  document.querySelectorAll('.modal-tag-btn.active').forEach(b => b.classList.remove('active'));
  modalSelectedTags.clear();
  showMessage('', '');
}

function showMessage(text, type) {
  const msg = document.getElementById('modal-message');
  msg.textContent = text;
  msg.className = 'modal-message' + (type ? ' ' + type : '');
}

async function submitSong(modalSelectedTags, overlay) {
  const title = document.getElementById('add-title').value.trim();
  const artist = document.getElementById('add-artist').value.trim();
  const youtube = document.getElementById('add-youtube').value.trim();
  const tags = [...modalSelectedTags];

  if (!title) { showMessage('曲名を入力してください', 'error'); return; }
  if (!youtube) { showMessage('YouTube URLを入力してください', 'error'); return; }
  if (!youtube.includes('youtube.com/watch') && !youtube.includes('youtu.be/')) {
    showMessage('正しいYouTube URLを入力してください', 'error'); return;
  }

  const btn = document.getElementById('submit-song-btn');
  btn.disabled = true;
  btn.textContent = '送信中...';
  showMessage('', '');

  if (!API_URL) {
    songs.push({ title, artist, youtube, tags });
    showMessage('曲を追加しました（ローカルのみ）', 'success');
    btn.disabled = false;
    btn.textContent = '追加する';
    setTimeout(() => closeModal(overlay, modalSelectedTags), 1500);
    return;
  }

  try {
    const res = await fetch(API_URL, {
      method: 'POST',
      body: JSON.stringify({ title, artist, youtube, tags }),
    });
    const data = await res.json();

    if (data.success) {
      showMessage(data.message, 'success');
      await loadSongs();
      setTimeout(() => closeModal(overlay, modalSelectedTags), 1500);
    } else {
      showMessage(data.error, 'error');
    }
  } catch (err) {
    showMessage('通信エラーが発生しました', 'error');
  }

  btn.disabled = false;
  btn.textContent = '追加する';
}

// === データ読み込み ===

async function loadSongs() {
  if (!API_URL) {
    songs = typeof SONGS_DATA !== 'undefined' ? SONGS_DATA : [];
    return;
  }

  try {
    const res = await fetch(API_URL);
    const data = await res.json();
    songs = data.songs || [];
  } catch (err) {
    songs = typeof SONGS_DATA !== 'undefined' ? SONGS_DATA : [];
  }
}

async function init() {
  await loadSongs();
  setupTags();
  setupModal();
}

init();
