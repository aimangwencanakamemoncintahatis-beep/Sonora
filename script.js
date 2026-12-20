
const audio = document.getElementById("audio");
const record = document.getElementById("record");

let songs = [];
let currentSong = -1;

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
}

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

  if (songs.length && currentSong === -1) {
    playSong(0);
  }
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
    <div class="song" onclick="playSong(${index})">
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

function escapeText(value) {
  const element = document.createElement("span");
  element.textContent = value;
  return element.innerHTML;
}

function playSong(index) {
  if (!songs[index]) return;

  currentSong = index;

  audio.src = songs[index].url;

  document.getElementById("trackTitle").textContent =
    songs[index].name;

  document.getElementById("trackArtist").textContent =
    songs[index].artist;

  showPage("player");

  audio.play().catch(() => {
    document.getElementById("playButton").textContent = "▶";
  });
}

function togglePlay() {
  if (!audio.src) {
    showPage("library");
    return;
  }

  if (audio.paused) {
    audio.play();
  } else {
    audio.pause();
  }
}

function nextSong() {
  if (!songs.length) return;

  playSong((currentSong + 1) % songs.length);
}

function previousSong() {
  if (!songs.length) return;

  playSong(
    (currentSong - 1 + songs.length) % songs.length
  );
}

audio.addEventListener("play", () => {
  record.classList.add("spinning");
  document.getElementById("playButton").textContent = "Ⅱ";
});

audio.addEventListener("pause", () => {
  record.classList.remove("spinning");
  document.getElementById("playButton").textContent = "▶";
});

audio.addEventListener("ended", nextSong);

audio.addEventListener("timeupdate", () => {
  const progress = document.getElementById("progress");

  if (audio.duration && Number.isFinite(audio.duration)) {
    progress.value = (audio.currentTime / audio.duration) * 100;
  } else {
    progress.value = 0;
  }

  document.getElementById("currentTime").textContent =
    formatTime(audio.currentTime);

  document.getElementById("totalTime").textContent =
    formatTime(audio.duration);
});

document.getElementById("progress").addEventListener(
  "input",
  event => {
    if (!audio.duration) return;

    audio.currentTime =
      (Number(event.target.value) / 100) * audio.duration;
  }
);

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "0:00";

  const minutes = Math.floor(seconds / 60);
  const remaining = Math.floor(seconds % 60);

  return `${minutes}:${String(remaining).padStart(2, "0")}`;
}

function searchSongs() {
  const query = document
    .getElementById("searchInput")
    .value.toLowerCase()
    .trim();

  const results = songs.filter(song =>
    song.name.toLowerCase().includes(query) ||
    song.artist.toLowerCase().includes(query)
  );

  document.getElementById("searchResults").innerHTML =
    results.map(song => {
      const index = songs.indexOf(song);

      return `
        <div class="song" onclick="playSong(${index})">
          <div class="song-cover">♫</div>
          <div class="song-info">
            <strong>${escapeText(song.name)}</strong>
            <p>${song.artist}</p>
          </div>
          <span class="song-play">▶</span>
        </div>
      `;
    }).join("") ||
    '<p class="empty">No matching songs found in your library.</p>';
}

function setMood(mood) {
  document.getElementById("moodMessage").textContent =
    `${mood} mood selected.`;
}

function askAI() {
  const question = document
    .getElementById("aiInput")
    .value.trim();

  const reply = document.getElementById("aiReply");

  if (!question) {
    reply.textContent = "Please enter a question first.";
    return;
  }

  reply.textContent =
    "SONORA AI interface is ready. Connect an AI service to enable real conversations.";

  document.getElementById("aiInput").value = "";
}
