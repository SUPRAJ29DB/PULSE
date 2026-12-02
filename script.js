(() => {
  "use strict";

  const tracks = [
    { id: "kick", name: "Kick", hint: "Deep & punchy", key: "1", steps: [0, 6, 8, 14] },
    { id: "snare", name: "Snare", hint: "Crisp & snappy", key: "2", steps: [4, 12] },
    { id: "hat", name: "Closed hat", hint: "Keep it moving", key: "3", steps: [0, 2, 4, 6, 8, 10, 12, 14] },
    { id: "clap", name: "Clap", hint: "A little extra", key: "4", steps: [12] }
  ];

  const STORAGE_KEY = "pulse-drum-pattern";
  const sequencer = document.querySelector("#sequencer");
  const tempoInput = document.querySelector("#tempo");
  const tempoValue = document.querySelector("#tempo-value");
  const playButton = document.querySelector("#play-button");
  const playLabel = document.querySelector("#play-label");
  const appStatus = document.querySelector("#app-status");
  const stopButton = document.querySelector("#stop-button");
  const randomButton = document.querySelector("#random-button");
  const clearButton = document.querySelector("#clear-button");

  let audioContext = null;
  let masterGain = null;
  let isPlaying = false;
  let currentStep = 0;
  let schedulerTimer = null;
  let nextStepTime = 0;
  const visualTimers = new Set();
  const lookAhead = 25;
  const scheduleAhead = 0.1;

  function readSavedPattern() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return saved && typeof saved === "object" ? saved : null;
    } catch (error) {
      console.warn("Could not read the saved Pulse pattern:", error);
      return null;
    }
  }

  function savePattern() {
    try {
      const pattern = Object.fromEntries(tracks.map((track) => [track.id, track.steps]));
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pattern));
    } catch (error) {
      // The sequencer remains usable when browser storage is unavailable.
      console.warn("Could not save the Pulse pattern:", error);
    }
  }

  function loadSavedPattern() {
    const savedPattern = readSavedPattern();
    if (!savedPattern) return;

    tracks.forEach((track) => {
      if (Array.isArray(savedPattern[track.id])) {
        track.steps = [...new Set(savedPattern[track.id])].filter(
          (step) => Number.isInteger(step) && step >= 0 && step < 16
        ).sort((a, b) => a - b);
      }
    });
  }

  function iconFor(id) {
    const paths = {
      kick: '<circle cx="8" cy="8" r="5.5"/><circle cx="8" cy="8" r="2"/>',
      snare: '<path d="M3 5.5c0-1.1 2.2-2 5-2s5 .9 5 2v5c0 1.1-2.2 2-5 2s-5-.9-5-2v-5Z"/><path d="M3 5.5c0 1.1 2.2 2 5 2s5-.9 5-2M5 10.5h.01M7 11h.01M9 10.5h.01M11 11h.01"/>',
      hat: '<path d="M2.5 10.5h11M4 7.5h8M5.5 4.5h5"/><path d="M3.5 12.5h9"/>',
      clap: '<path d="M4.5 8.5v-2a1 1 0 0 1 2 0V4a1 1 0 0 1 2 0v2a1 1 0 0 1 2 0v1a1 1 0 0 1 2 0v3a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3v-1.5a1 1 0 0 1 2 0"/>'
    };

    return `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[id] || ""}</svg>`;
  }

  function previewTrack(trackId) {
    try {
      ensureAudio();
      const resumePromise = audioContext.state === "suspended" ? audioContext.resume() : Promise.resolve();
      resumePromise.then(() => trigger(trackId, audioContext.currentTime + 0.01)).catch((error) => {
        console.error("Unable to start audio:", error);
      });
    } catch (error) {
      console.error("Audio preview failed:", error);
      playLabel.textContent = "Audio unavailable";
      if (appStatus) appStatus.textContent = "Audio unavailable · Check browser support";
    }
  }

  function buildSequencer() {
    const ruler = document.createElement("div");
    ruler.className = "step-ruler";
    ruler.setAttribute("aria-hidden", "true");
    ruler.append(document.createElement("span"));

    for (let step = 0; step < 16; step += 1) {
      const number = document.createElement("span");
      number.className = `step-number${step % 4 === 0 ? " bar-start" : ""}`;
      number.textContent = String(step + 1).padStart(2, "0");
      ruler.append(number);
    }
    sequencer.append(ruler);

    tracks.forEach((track) => {
      const row = document.createElement("div");
      row.className = "track";
      row.dataset.track = track.id;

      const info = document.createElement("div");
      info.className = "track-info";
      info.innerHTML = `<span class="track-icon">${iconFor(track.id)}</span><span class="track-copy"><span class="track-name">${track.name}</span><span class="track-hint">${track.hint}</span></span>`;
      info.title = `Preview ${track.name} (${track.key})`;
      info.tabIndex = 0;
      info.setAttribute("role", "button");
      info.setAttribute("aria-label", `Preview ${track.name}, press ${track.key}`);
      info.addEventListener("click", () => previewTrack(track.id));
      info.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          previewTrack(track.id);
        }
      });
      row.append(info);

      for (let step = 0; step < 16; step += 1) {
        const button = document.createElement("button");
        const active = track.steps.includes(step);
        button.type = "button";
        button.className = `step${active ? " is-on" : ""}`;
        button.dataset.step = String(step);
        button.setAttribute("aria-label", `${track.name}, step ${step + 1}`);
        button.setAttribute("aria-pressed", String(active));
        button.addEventListener("click", () => {
          const isActive = button.classList.toggle("is-on");
          button.setAttribute("aria-pressed", String(isActive));
          track.steps = [...row.querySelectorAll(".step.is-on")]
            .map((stepButton) => Number(stepButton.dataset.step))
            .sort((a, b) => a - b);
          savePattern();
        });
        row.append(button);
      }

      sequencer.append(row);
    });
  }

  function ensureAudio() {
    if (!audioContext) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) {
        throw new Error("Web Audio is not supported in this browser.");
      }
      audioContext = new AudioContextClass();
      masterGain = audioContext.createGain();
      masterGain.gain.value = 0.75;
      masterGain.connect(audioContext.destination);
    }
    return audioContext;
  }

  function noiseBuffer(duration) {
    const length = Math.max(1, Math.ceil(audioContext.sampleRate * duration));
    const buffer = audioContext.createBuffer(1, length, audioContext.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) {
      data[index] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playKick(time) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(150, time);
    oscillator.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.9, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.42);
    oscillator.connect(gain).connect(masterGain);
    oscillator.start(time);
    oscillator.stop(time + 0.43);
  }

  function playSnare(time) {
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const noiseGain = audioContext.createGain();
    source.buffer = noiseBuffer(0.22);
    filter.type = "highpass";
    filter.frequency.value = 1200;
    noiseGain.gain.setValueAtTime(0.52, time);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.2);
    source.connect(filter).connect(noiseGain).connect(masterGain);
    source.start(time);
    source.stop(time + 0.22);

    const body = audioContext.createOscillator();
    const bodyGain = audioContext.createGain();
    body.type = "triangle";
    body.frequency.setValueAtTime(185, time);
    bodyGain.gain.setValueAtTime(0.35, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);
    body.connect(bodyGain).connect(masterGain);
    body.start(time);
    body.stop(time + 0.11);
  }

  function playHat(time) {
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = noiseBuffer(0.08);
    filter.type = "highpass";
    filter.frequency.value = 7200;
    gain.gain.setValueAtTime(0.22, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.065);
    source.connect(filter).connect(gain).connect(masterGain);
    source.start(time);
    source.stop(time + 0.08);
  }

  function playClap(time) {
    const source = audioContext.createBufferSource();
    const filter = audioContext.createBiquadFilter();
    const gain = audioContext.createGain();
    source.buffer = noiseBuffer(0.28);
    filter.type = "bandpass";
    filter.frequency.value = 1800;
    filter.Q.value = 0.8;
    gain.gain.setValueAtTime(0.001, time);
    [0, 0.022, 0.047].forEach((offset, index) => {
      gain.gain.setValueAtTime(0.45 / (index + 1), time + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, time + offset + 0.025);
    });
    gain.gain.setValueAtTime(0.26, time + 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
    source.connect(filter).connect(gain).connect(masterGain);
    source.start(time);
    source.stop(time + 0.28);
  }

  const soundPlayers = { kick: playKick, snare: playSnare, hat: playHat, clap: playClap };

  function trigger(trackId, time) {
    const player = soundPlayers[trackId];
    if (player && audioContext && masterGain) player(time);
  }

  function scheduleStep(step, time) {
    tracks.forEach((track) => {
      if (track.steps.includes(step)) trigger(track.id, time);
    });

    const visualTimer = window.setTimeout(() => {
      visualTimers.delete(visualTimer);
      if (!isPlaying) return;
      document.querySelectorAll(".step.is-current").forEach((button) => button.classList.remove("is-current"));
      document.querySelectorAll(`.step[data-step="${step}"]`).forEach((button) => button.classList.add("is-current"));
    }, Math.max(0, (time - audioContext.currentTime) * 1000));

    visualTimers.add(visualTimer);
    currentStep = (step + 1) % 16;
  }

  function scheduler() {
    if (!audioContext || !isPlaying) return;
    while (nextStepTime < audioContext.currentTime + scheduleAhead) {
      scheduleStep(currentStep, nextStepTime);
      nextStepTime += 60 / Number(tempoInput.value) / 4;
    }
  }

  async function startPlayback() {
    if (isPlaying) return;
    try {
      ensureAudio();
      await audioContext.resume();
      isPlaying = true;
      currentStep = 0;
      nextStepTime = audioContext.currentTime + 0.05;
      schedulerTimer = window.setInterval(scheduler, lookAhead);
      scheduler();
      playButton.classList.add("is-playing");
      playButton.setAttribute("aria-label", "Stop sequence");
      playLabel.textContent = "Playing";
      if (appStatus) appStatus.textContent = "Playing · 4 tracks";
    } catch (error) {
      console.error("Playback failed:", error);
      playLabel.textContent = "Audio unavailable";
      if (appStatus) appStatus.textContent = "Audio unavailable · Check browser support";
    }
  }

  function stopPlayback() {
    isPlaying = false;
    window.clearInterval(schedulerTimer);
    schedulerTimer = null;
    visualTimers.forEach((timer) => window.clearTimeout(timer));
    visualTimers.clear();
    document.querySelectorAll(".step.is-current").forEach((button) => button.classList.remove("is-current"));
    playButton.classList.remove("is-playing");
    playButton.setAttribute("aria-label", "Play sequence");
    playLabel.textContent = "Play beat";
    if (appStatus) appStatus.textContent = "Ready · 4 tracks";
  }

  function togglePlayback() {
    if (isPlaying) stopPlayback();
    else startPlayback();
  }

  function updateTrackRow(track) {
    const row = sequencer.querySelector(`.track[data-track="${track.id}"]`);
    if (!row) return;
    row.querySelectorAll(".step").forEach((button) => {
      const active = track.steps.includes(Number(button.dataset.step));
      button.classList.toggle("is-on", active);
      button.setAttribute("aria-pressed", String(active));
    });
  }

  tempoInput.addEventListener("input", () => {
    tempoValue.value = tempoInput.value;
  });
  playButton.addEventListener("click", togglePlayback);
  stopButton.addEventListener("click", stopPlayback);

  clearButton.addEventListener("click", () => {
    tracks.forEach((track) => {
      track.steps = [];
      updateTrackRow(track);
    });
    savePattern();
  });

  randomButton.addEventListener("click", () => {
    tracks.forEach((track) => {
      const density = track.id === "kick" ? 0.28 : track.id === "hat" ? 0.58 : 0.18;
      track.steps = Array.from({ length: 16 }, (_, step) => step)
        .filter(() => Math.random() < density);
      updateTrackRow(track);
    });
    savePattern();
  });

  document.addEventListener("keydown", (event) => {
    const activeElement = document.activeElement;
    const activeTag = activeElement?.tagName;
    const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(activeTag);
    const isTrackPreview = activeElement?.classList?.contains("track-info");

    if (isTrackPreview) return;

    if (event.code === "Space" && !isTyping && activeTag !== "BUTTON") {
      event.preventDefault();
      togglePlayback();
    } else if (/^[1-4]$/.test(event.key) && !isTyping && activeTag !== "BUTTON") {
      previewTrack(tracks[Number(event.key) - 1].id);
    }
  });

  loadSavedPattern();
  buildSequencer();
  savePattern();
  if (appStatus) appStatus.textContent = "Ready · 4 tracks";
})();
