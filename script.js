
const API = "https://api.freetouse.com/v3";

const audio = document.getElementById("audio");
const record = document.getElementById("record");

let songs = [];
let onlineSongs = [];
let currentQueue = [];
let currentSong = -1;
let searchTimer;

async function getTracks(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Server error: " + response.status);
  }

  const result = await response.json();

  if (result.ok !== true || !Array.isArray(result.data)) {
    throw new Error("Invalid catalogue response");
  }

  return result.data;
}

// Get artist names safely
function artistName(track) {
  const artists = track.artists || [];
  const names = [];

  function collect(items) {
    if (!Array.isArray(items)) return;

    items.forEach(item => {
      if (Array.isArray(item)) {
        collect(item);
      } else if (item && typeof item === "object") {
        if (item.name) names.push(item.name);
      }
    });
  }

  collect(artists);

  return [...new Set(names)].join(", ") || "Independent Artist";
}

function trackImage(track) {
  return track.thumbnails?.md ||
         track.thumbnails?.sm ||
         track.thumbnails?.lg ||
         "";
}

function escapeText(value) {
  const el = document.createElement("span");
  el.textContent = String(value || "");
  return el.innerHTML;
}

// Display music
function renderOnlineTracks(tracks, container) {
  if (!tracks.length) {
    container.innerHTML =
      '<p class="empty">No matching songs found in this music catalogue.</p>';
    return;
  }

  container.innerHTML = tracks.map((track, index) => {
    const image = trackImage(track);

    return `
      <div class="song">
        <div class="song-cover">
          ${
            image
              ? `<img src="${escapeText(image)}"
                   alt="Album cover"
                   style="width:100%;height:100%;
                   object-fit:cover;border-radius:10px">`
              : "♫"
          }
        </div>

        <div class="song-info">
          <strong>${escapeText(track.title || "Unknown song")}</strong>
          <p>${escapeText(artistName(track))}</p>
        </div>

        <button class="song-play"
          data-track-index="${index}">▶</button>
      </div>
    `;
  }).join("");

  container.querySelectorAll("[data-track-index]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const index = Number(button.dataset.trackIndex);
        playOnlineTrack(tracks[index], tracks);
      });
    });
}

// Load songs when Search opens

async function loadOnlineSongs() {
  const container = document.getElementById("searchResults");

  container.innerHTML =
    '<p class="empty">Discovering music...</p>';

  try {
    onlineSongs = await getTracks(
      `${API}/music/tracks/all?limit=30&order=random`
    );

    renderOnlineTracks(onlineSongs, container);

  } catch (error) {
    console.error("SONORA API ERROR:", error);

    container.innerHTML = `
      <p class="empty">Unable to load music.</p>
      <p class="empty" id="errorDetails"></p>
      <button class="primary-button"
        onclick="loadOnlineSongs()">Try again</button>
    `;

    document.getElementById("errorDetails").textContent =
      "Error: " + error.name + " — " + error.message;
  }
}


// Search online catalogue
async function searchSongs() {
  clearTimeout(searchTimer);

  const query = document
    .getElementById("searchInput")
    .value.trim();

  const container = document.getElementById("searchResults");

  if (!query) {
    if (onlineSongs.length) {
      renderOnlineTracks(onlineSongs, container);
    } else {
      loadOnlineSongs();
    }
    return;
  }

  searchTimer = setTimeout(async () => {
    container.innerHTML =
      '<p class="empty">Searching music...</p>';

    try {
      const url =
        `${API}/music/tracks/search?query=${encodeURIComponent(query)}&limit=30`;

      const results = await getTracks(url);

      onlineSongs = results;

      renderOnlineTracks(results, container);

    } catch (error) {
      console.error("Search error:", error);

      container.innerHTML = `
        <p class="empty">
          Search could not connect. Please try again.
        </p>
        <button class="primary-button"
          onclick="searchSongs()">Retry</button>
      `;
    }
  }, 450);
}

// Play online music
function playOnlineTrack(track, queue) {
  if (!track) return;

  const audioUrl = track.files?.mp3;

  if (!audioUrl) {
    alert("Audio is unavailable for this song.");
    return;
  }

  currentQueue = queue;
  currentSong = queue.findIndex(item => item.id === track.id);

  audio.src = audioUrl;

  document.getElementById("trackTitle").textContent =
    track.title || "Unknown song";

  document.getElementById("trackArtist").textContent =
    artistName(track);

  const image = trackImage(track);

  record.style.backgroundImage = image
    ? `url("${image}")`
    : "";

  record.style.backgroundSize = "cover";
  record.style.backgroundPosition = "center";

  showPage("player");

  audio.play().catch(error => {
    console.error(error);
  });
}

// Navigation
function showPage(page) {
  document.querySelectorAll(".page").forEach(section => {
    section.classList.remove("active");
  });

  document.getElementById(page).classList.add("active");

  document.querySelectorAll(".nav-item").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (page === "search" && onlineSongs.length === 0) {
    loadOnlineSongs();
  }
}

// Import local music
function addMusic(files) {
  Array.from(files).forEach(file => {
    if (!file.type.startsWith("audio/")) return;

    songs.push({
      name: file.name.replace(/\.[^/.]+$/, ""),
      artist: "Local Music",
      url: URL.createObjectURL(file)
    });
  });

  renderSongs();
}

document.getElementById("musicFiles").addEventListener(
  "change",
  event => {
    addMusic(event.target.files);
    event.target.value = "";
  }
);

// Display local library
function renderSongs() {
  const html = songs.map((song, index) => `
    <div class="song" onclick="playLocalSong(${index})">
      <div class="song-cover">♫</div>
      <div class="song-info">
        <strong>${escapeText(song.name)}</strong>
        <p>${escapeText(song.artist)}</p>
      </div>
      <span class="song-play">▶</span>
    </div>
  `).join("");

  document.getElementById("librarySongs").innerHTML =
    html || '<p class="empty">No music added yet.</p>';

  document.getElementById("homeSongs").innerHTML =
    html || '<p class="empty">Your library is waiting for music.</p>';

  document.getElementById("songCount").textContent =
    `${songs.length} songs`;
}

// Play local music
function playLocalSong(index) {
  const song = songs[index];

  if (!song) return;

  currentQueue = [];
  currentSong = index;

  audio.src = song.url;

  document.getElementById("trackTitle").textContent =
    song.name;

  document.getElementById("trackArtist").textContent =
    song.artist;

  record.style.backgroundImage = "";

  showPage("player");
  audio.play();
}

// Player controls
function togglePlay() {
  if (!audio.src) {
    showPage("search");
    return;
  }

  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
}

function nextSong() {
  if (!currentQueue.length) return;

  const index = (currentSong + 1) % currentQueue.length;

  playOnlineTrack(currentQueue[index], currentQueue);
}

function previousSong() {
  if (!currentQueue.length) return;

  const index =
    (currentSong - 1 + currentQueue.length) %
    currentQueue.length;

  playOnlineTrack(currentQueue[index], currentQueue);
}

// Vinyl animation
audio.addEventListener("play", () => {
  record.classList.add("spinning");
  document.getElementById("playButton").textContent = "Ⅱ";
});

audio.addEventListener("pause", () => {
  record.classList.remove("spinning");
  document.getElementById("playButton").textContent = "▶";
});

audio.addEventListener("ended", () => {
  if (currentQueue.length) nextSong();
});

// Progress bar
audio.addEventListener("timeupdate", () => {
  const progress = document.getElementById("progress");

  if (audio.duration && Number.isFinite(audio.duration)) {
    progress.value =
      audio.currentTime / audio.duration * 100;
  }

  document.getElementById("currentTime").textContent =
    formatTime(audio.currentTime);

  document.getElementById("totalTime").textContent =
    formatTime(audio.duration);
});

document.getElementById("progress").addEventListener(
  "input",
  event => {
    if (audio.duration) {
      audio.currentTime =
        Number(event.target.value) / 100 * audio.duration;
    }
  }
);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";

  return `${Math.floor(seconds / 60)}:${
    String(Math.floor(seconds % 60)).padStart(2, "0")
  }`;
}

// Mood selection
function setMood(mood) {
  document.getElementById("moodMessage").textContent =
    `${mood} mood selected.`;
}

// AI demo
function askAI() {
  const question = document
    .getElementById("aiInput")
    .value.trim();

  document.getElementById("aiReply").textContent =
    question
      ? "SONORA AI connection is coming soon!"
      : "Please enter a question.";
}
