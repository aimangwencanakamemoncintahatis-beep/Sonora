
const API = "https://api.freetouse.com/v3";

const audio = document.getElementById("audio");
const record = document.getElementById("record");

let songs = [];
let onlineSongs = [];
let currentSong = -1;
let currentQueue = [];
let searchTimer;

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

  // Bila Search dibuka, terus paparkan lagu online
  if (page === "search" && onlineSongs.length === 0) {
    loadOnlineSongs();
  }
}

async function getTracks(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Music service unavailable");
  }

  const result = await response.json();

  if (!result.ok || !Array.isArray(result.data)) {
    throw new Error("Invalid music response");
  }

  return result.data;
}

function artistName(track) {
  return (track.artists || [])
    .map(item => item?.[1]?.name)
    .filter(Boolean)
    .join(", ") || "Independent Artist";
}

function trackImage(track) {
  return track.thumbnails?.md ||
         track.thumbnails?.sm || "";
}

function renderOnlineTracks(tracks, container) {
  if (!tracks.length) {
    container.innerHTML =
      '<p class="empty">No tracks found. Try another search.</p>';
    return;
  }

  container.innerHTML = tracks.map((track, index) => {
    const image = trackImage(track);

    return `
      <div class="song" data-online-index="${index}">
        <div class="song-cover">
          ${image
            ? `<img src="${escapeText(image)}"
                alt="" style="width:100%;height:100%;
                object-fit:cover;border-radius:10px">`
            : "♫"}
        </div>

        <div class="song-info">
          <strong>${escapeText(track.title || "Unknown track")}</strong>
          <p>${escapeText(artistName(track))}</p>
        </div>

        <button class="song-play"
          data-play-index="${index}">▶</button>
      </div>
    `;
  }).join("");

  container.querySelectorAll("[data-play-index]")
    .forEach(button => {
      button.addEventListener("click", () => {
        const track = tracks[Number(button.dataset.playIndex)];
        playOnlineTrack(track, tracks);
      });
    });

  container.querySelectorAll(".song[data-online-index]")
    .forEach(row => {
      row.addEventListener("click", event => {
        if (event.target.closest("button")) return;

        const track = tracks[Number(row.dataset.onlineIndex)];
        playOnlineTrack(track, tracks);
      });
    });
}

async function loadOnlineSongs() {
  const container = document.getElementById("searchResults");

  container.innerHTML =
    '<p class="empty">Loading music from SONORA...</p>';

  try {
    onlineSongs = await getTracks(
      `${API}/music/tracks/all?limit=30&order=random`
    );

    renderOnlineTracks(onlineSongs, container);

  } catch (error) {
    container.innerHTML = `
      <p class="empty">
        Unable to load online music.
        Please check your internet connection and try again.
      </p>
      <button class="primary-button"
        onclick="loadOnlineSongs()">Try again</button>
    `;
  }
}

async function searchSongs() {
  clearTimeout(searchTimer);

  const query = document
    .getElementById("searchInput")
    .value.trim();

  if (!query) {
    renderOnlineTracks(
      onlineSongs,
      document.getElementById("searchResults")
    );
    return;
  }

  const container = document.getElementById("searchResults");

  container.innerHTML =
    '<p class="empty">Searching music...</p>';

  searchTimer = setTimeout(async () => {
    try {
      const tracks = await getTracks(
        `${API}/music/tracks/search?query=${
          encodeURIComponent(query)
        }&limit=30&order=plays`
      );

      renderOnlineTracks(tracks, container);

    } catch (error) {
      container.innerHTML =
        '<p class="empty">Search failed. Please try again.</p>';
    }
  }, 400);
}

function playOnlineTrack(track, queue) {
  const url = track.files?.mp3;

  if (!url) {
    alert("Audio is not available for this track.");
    return;
  }

  currentQueue = queue;
  currentSong = queue.findIndex(item => item.id === track.id);

  audio.src = url;

  document.getElementById("trackTitle").textContent =
    track.title || "Unknown track";

  document.getElementById("trackArtist").textContent =
    artistName(track);

  const image = trackImage(track);

  record.style.backgroundImage = image
    ? `url("${image}")`
    : "";

  record.style.backgroundSize = "cover";
  record.style.backgroundPosition = "center";

  showPage("player");

  audio.play().catch(() => {
    document.getElementById("playButton").textContent = "▶";
  });
}

function nextSong() {
  if (!currentQueue.length) return;

  const nextIndex = (currentSong + 1) % currentQueue.length;

  playOnlineTrack(currentQueue[nextIndex], currentQueue);
}

function previousSong() {
  if (!currentQueue.length) return;

  const previousIndex =
    (currentSong - 1 + currentQueue.length) %
    currentQueue.length;

  playOnlineTrack(currentQueue[previousIndex], currentQueue);
}

// Import lagu sendiri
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

function renderSongs() {
  const songHTML = songs.map((song, index) => `
    <div class="song" onclick="playLocalSong(${index})">
      <div class="song-cover">♫</div>
      <div class="song-info">
        <strong>${escapeText(song.name)}</strong>
        <p>${song.artist}</p>
      </div>
      <span class="song-play">▶</span>
    </div>
  `).join("");

  document.getElementById("librarySongs").innerHTML =
    songHTML || '<p class="empty">No music added yet.</p>';

  document.getElementById("homeSongs").innerHTML =
    songHTML || '<p class="empty">Your library is waiting for music.</p>';

  document.getElementById("songCount").textContent =
    `${songs.length} songs`;
}

function playLocalSong(index) {
  if (!songs[index]) return;

  currentSong = index;
  currentQueue = [];

  audio.src = songs[index].url;

  document.getElementById("trackTitle").textContent =
    songs[index].name;

  document.getElementById("trackArtist").textContent =
    songs[index].artist;

  record.style.backgroundImage = "";
  showPage("player");
  audio.play();
}

function togglePlay() {
  if (!audio.src) {
    showPage("search");
    return;
  }

  if (audio.paused) audio.play();
  else audio.pause();
}

function escapeText(value) {
  const element = document.createElement("span");
  element.textContent = String(value);
  return element.innerHTML;
}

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

audio.addEventListener("timeupdate", () => {
  const progress = document.getElementById("progress");

  if (audio.duration && Number.isFinite(audio.duration)) {
    progress.value = audio.currentTime / audio.duration * 100;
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

function setMood(mood) {
  document.getElementById("moodMessage").textContent =
    `${mood} mood selected.`;
}

function askAI() {
  const question = document
    .getElementById("aiInput")
    .value.trim();

  document.getElementById("aiReply").textContent =
    question
      ? "SONORA AI connection is coming soon!"
      : "Please enter a question.";
}
