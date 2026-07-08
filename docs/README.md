# Magic Crystal Display

A Three.js shader study that renders a floating magical crystal, animated pedestal energy rings, GUI-controlled shader uniforms, and a star-field backdrop.

## Tech Stack

- HTML
- CSS
- JavaScript ES modules
- Three.js 0.164.1 via importmap
- OrbitControls
- lil-gui
- Custom GLSL vertex and fragment shaders

## Run

Open this project folder in VS Code and start a local static server.

Recommended VS Code flow:

1. Install **Live Server**.
2. Right-click `index.html`.
3. Choose **Open with Live Server**.

Alternative command:

```powershell
python -m http.server 8080
```

Then open `http://127.0.0.1:8080`.

> The page uses an importmap with CDN-hosted ES modules. Internet access is required unless dependencies are vendored locally.

## Features

- Floating crystal with animated shader distortion and fresnel glow
- GUI controls for colors, pulse, distortion, scan lines, lighting, and rotation
- Animated pedestal shader and energy rings
- Responsive full-screen canvas
- OrbitControls camera interaction

## Folder Structure

```text
index.html             Browser entry file and importmap
src/main.js            Three.js scene, shader materials, GUI, and animation loop
src/styles.css         Full-screen layout and lil-gui theme
assets/                Reserved for future images, models, audio, and textures
public/                Reserved for direct static files if the project grows
docs/README.md         Project usage and structure notes
docs/PROJECT_REVIEW.md Organization and verification record
tests/MANUAL_TESTS.md  Manual browser test checklist
```
