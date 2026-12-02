# 🎵 Pulse — Browser Drum Machine

**Make a little noise. Find your groove. Create your rhythm.**

Pulse is a lightweight, interactive browser-based drum machine that lets you create beats using a 16-step sequencer. It generates drum sounds in real time using the Web Audio API, without requiring external audio samples or additional software.

## ✨ Features

- **16-Step Sequencer:** Create custom rhythms by toggling individual steps.
- **Four Drum Instruments:**
  - 🥁 Kick — Deep and punchy bass drum.
  - 🥁 Snare — Crisp and snappy percussion.
  - 🎩 Closed Hi-Hat — Adds rhythm and movement.
  - 👏 Clap — Adds extra rhythmic accents.
- **Adjustable Tempo:** Control playback speed from 60 to 180 BPM.
- **Real-Time Playback:** Play and stop your drum patterns.
- **Randomize:** Generate random drum patterns.
- **Clear Pattern:** Reset all active steps.
- **Sound Preview:** Preview individual instruments before adding them.
- **Pattern Persistence:** Automatically save your patterns using browser LocalStorage.
- **Responsive Interface:** Dark-themed interface designed for desktop and mobile screens.
- **Keyboard Shortcuts:** Control playback and preview sounds using your keyboard.

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive layout |
| JavaScript | Sequencer logic and interactions |
| Web Audio API | Real-time drum sound synthesis |
| LocalStorage | Save drum patterns locally |

## 📂 Project Structure

```text
Pulse/
│
├── index.html       # Main application structure
├── style.css        # Styling and responsive design
├── script.js        # Drum machine logic and audio engine
└── README.md        # Project documentation
```

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/your-username/pulse.git
```

### 2. Navigate to the Project Directory

```bash
cd pulse
```

### 3. Run the Application

You don't need to install any dependencies or configure a backend.

**Using VS Code:**

1. Open the project folder in VS Code.
2. Install the Live Server extension.
3. Open `index.html`.
4. Right-click and select **Open with Live Server**.

Alternatively, open `index.html` directly in a modern web browser.

### 4. Start Creating Beats!

Click the **Play Beat** button and experiment with the sequencer.

## 🎹 Keyboard Shortcuts

| Key | Action |
|---|---|
| `Space` | Play / Stop sequence |
| `1` | Preview Kick |
| `2` | Preview Snare |
| `3` | Preview Closed Hi-Hat |
| `4` | Preview Clap |

## 🎚️ How It Works

Pulse uses a 16-step sequencing system.

Each instrument has its own row containing 16 steps. Clicking a step activates or deactivates that instrument at the corresponding position.

The application uses a JavaScript scheduling mechanism with the Web Audio API to generate and play sounds at precise times.

### Sound Generation

Instead of loading external audio files, Pulse synthesizes sounds programmatically:

- **Kick:** Sine-wave oscillator with a decreasing frequency.
- **Snare:** Filtered white noise combined with a triangle-wave oscillator.
- **Closed Hi-Hat:** High-pass filtered noise.
- **Clap:** Filtered noise with multiple short amplitude bursts.

## 💾 Data Persistence

Pulse uses the browser's LocalStorage to save drum patterns.

Your saved pattern is stored under:

```text
pulse-drum-pattern
```

The pattern is automatically restored when you reopen the application in the same browser profile, provided browser storage remains available.

## 🌐 Browser Compatibility

Pulse requires a modern browser with Web Audio API support.

Recommended browsers:

- Google Chrome
- Microsoft Edge
- Mozilla Firefox
- Safari

Audio playback may require an initial user interaction because of browser autoplay restrictions.

## 🔮 Future Improvements

Potential features for future versions:

- Multiple pattern presets.
- Volume control for individual instruments.
- More drum instruments and sound effects.
- Export patterns as WAV audio.
- Import and export custom drum patterns.
- Swing and shuffle controls.
- MIDI support.
- Advanced audio effects such as reverb and delay.

## 🤝 Contributing

Contributions, suggestions, and improvements are welcome!

1. Fork the repository.
2. Create a new feature branch.
3. Commit your changes.
4. Open a Pull Request.



**Built with ❤️ using HTML, CSS, JavaScript, and Web Audio API.**

*Pulse — Your pocket-sized rhythm lab.*
