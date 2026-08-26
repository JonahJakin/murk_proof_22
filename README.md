# MURK

A first-person underwater survival horror game built with Three.js. One diver enters a drowned freshwater landscape to recover evidence of something far too large for the lake. Demo V22 makes Greenwake feel substantially more inhabited with 24 minnow schools and larger bream/pike populations, restores `FOREST` beside the existing `TOWN`, `SHIP`, and `DEEP END` map labels, and raises boat walking speed by 25%. Its four-part prologue now fills four permanent, evenly spaced center-screen slots so revealed lines never disappear. The camera-mounted helmet lamp is a protected foreground asset beneath the visor, with a warm additive halo, brighter near-field light, and a dark cage that remains readable over the bulb. Demo V21’s stable horizon, grounded village, pointed workboat bow, matching window jambs, supplied creature/fish textures, and three-second fish escape behavior remain intact. The nest and creature are each worth five points when photographed.

The world, creature, effects, and map illustrations are generated in code. The app icon is the supplied true-grid pixel artwork. Creature calls, title music, and floodlight operation use the supplied WAV recordings; suit, water, breath, and remaining interaction sounds remain procedural.

## Controls

- `WASD` swim; mouse or arrow keys look
- `Space` skip/continue the opening prologue; dive while standing at an edge of the boat and looking out; then rise underwater
- `Shift` descend
- `F` raise or stow the carried floodlight; it runs for 20 seconds and must fully cool after overheating
- `L` main lamp
- `Q` raise or stow the camera, including while aboard the boat
- `E` camera shutter (while the camera is raised)
- `M` raise or fold the map
- `C` hold breath
- `G` ping the directional sonar; its latest contact remains on the map
- `X` take evidence
- `R` deploy a sinking decoy light
- `B` emergency air boost
- `Esc` toggle the pause menu and all audio

The pause menu also toggles the optional **Found Footage** visual mode.

Breaking the surface gradually refills the tank. Dense Curtain weed can conceal the diver even with the helmet lamp lit; the similar-looking Sparse weed cannot.

Restart resets the dive in place and returns the player to the boat without leaving the pause menu active.

## Run locally

```bash
pnpm install
pnpm dev
```

Build the hosted version with `pnpm build`.

## Installable PWA

MURK includes a web app manifest, maskable and Apple app icons, and an offline service worker. Build the standalone static PWA with:

```bash
pnpm build:pwa
```

The deployable static files are written to `pwa-dist/`.

## Publish with GitHub Pages

The repository includes `.github/workflows/deploy-pwa.yml`. Push the project to a GitHub repository, then choose **GitHub Actions** as the Pages source in the repository settings. Pushes to `main` build and publish the standalone PWA automatically.

The Sites build and GitHub Pages PWA share the same game source, controls, procedural visuals, and spatialized audio library.
