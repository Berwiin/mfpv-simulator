<div align="center">

<img src="build/icon.png" width="128" alt="">

# MFPV Simulator

**English** &nbsp;|&nbsp; [Čeština](README.cs.md)

FPV drone simulator over a photorealistic 3D Earth. Fly over real cities from Google Photorealistic 3D Tiles (via CesiumJS), with real quadcopter physics and a Betaflight configuration just like on a real drone.

### [Download for Windows and Mac](https://github.com/TheBerwin/M-FPV-simulator/releases/latest) &nbsp;|&nbsp; [Map key](#map-key-google-or-cesium-ion) &nbsp;|&nbsp; [Betaflight](#betaflight-configuration) &nbsp;|&nbsp; [Support](https://ko-fi.com/martinfilip)

</div>

<p align="center"><img src="docs/img/menu.png" width="760" alt="Main menu with Google and Cesium ion setup"></p>

## Download for Windows

Under **Releases**, download one of these:

* `MFPV-Simulator-Setup-x.y.z.exe`: installer with a desktop shortcut
* `MFPV-Simulator-x.y.z-portable.exe`: a single file, nothing gets installed
* `MFPV-Simulator-win-x64.zip`: unzip and run `MFPV Simulator.exe`

The app is not signed with a certificate, so Windows SmartScreen shows a warning on first launch. Click "More info" and "Run anyway".

## Download for Mac

For macOS 11 or newer:

* `MFPV-Simulator-x.y.z-mac-arm64.dmg`: Mac with Apple Silicon (M1, M2, M3, M4)
* `MFPV-Simulator-x.y.z-mac-x64.dmg`: Mac with an Intel processor

Open the dmg and drag **MFPV Simulator** into Applications. The app is not notarized by Apple, so macOS blocks it on first launch:

1. Right click (or Control click) the app, choose **Open**, then **Open** again.
2. Or open System Settings, Privacy & Security, and click **Open Anyway** at the bottom.
3. If macOS says the app is damaged, run this in Terminal:
   `xattr -dr com.apple.quarantine "/Applications/MFPV Simulator.app"`

## Updates in the game

From version 1.3.0 the game checks GitHub for a new version at startup and shows what's new. Click **Update** and it downloads the right file, checks its SHA256 fingerprint from GitHub and installs it:

* Windows installer: installs silently and the game starts again by itself.
* Windows portable: the new portable file is saved next to the old one, starts, and the old one is deleted.
* Mac: the app is replaced with the new one and started again. If it can't write to its folder, it opens the downloaded dmg instead.

You can skip a version, turn off the check, or check by hand in Settings, App. Versions 1.2.0 and older don't have this yet, so download 1.3.0 once from Releases.

## Map key: Google or Cesium ion

The maps stream while you fly. In the main menu (tab **Play**) pick one of two sources. Each has a step by step guide with links right in the game.

**Google Maps Platform** (your own key from [console.cloud.google.com](https://console.cloud.google.com/))

1. Create a project in the Google Cloud console.
2. Turn on [billing](https://console.cloud.google.com/billing). Photorealistic 3D Tiles include 1,000 launches a month for free. One game launch is one request, tiles loaded while flying are not billed.
3. Enable the [Map Tiles API](https://console.cloud.google.com/apis/library/tile.googleapis.com).
4. In [Credentials](https://console.cloud.google.com/apis/credentials) create an API key (starts with `AIza`) and restrict it to the Map Tiles API.
5. Tip: set a budget and alerts in Billing.

**Cesium ion** (free account, no card, personal and non commercial use)

1. Sign up at [ion.cesium.com](https://ion.cesium.com/signup).
2. Open [Google Photorealistic 3D Tiles in the Asset Depot](https://ion.cesium.com/assetdepot/2275207) and click **Add to my assets**. Without this step the map does not load.
3. Copy the Default Token in [Access Tokens](https://ion.cesium.com/tokens) (starts with `eyJ`).

You can change the key any time: press Esc in the game and choose **Main menu**. Without a key, try the test flight without a map.

## Loading, level of detail and map cache

* **Recon flight while loading**: before takeoff the camera circles over the takeoff place like a military recon drone, with a progress bar, until the map around you is loaded and stable. The size of the area is set in the main menu (none, 400 m, 900 m or 1.6 km), and you can take off right away with a button.
* **Level of detail**: tiles near the drone keep full detail, distant buildings get less (Settings, Maps and performance). View distance limits how far the map loads at all. Tiles in the middle of the view load first.
* **Map cache on disk**: tiles the game has displayed are stored on disk, so the next flight over the same place loads much faster. Google only allows this as long as the Cache-Control header of each tile says, so the game follows that header, checks old tiles with ETag and never downloads anything ahead of time. Cache size and a clear button are in Settings.

Google does not allow downloading maps in advance or for offline use, not even for a fee, so a full offline map is not possible.

## Physics

Each of the four motors is simulated separately:

* motor RPM with a time constant, thrust grows with the square of RPM
* propeller reaction torque and rotor inertia (the drone twitches sideways on a hard throttle punch)
* frame drag on each axis and rotor side drag
* ground effect close to the surface
* prop wash: descending into your own downwash shakes the drone and costs thrust
* wind that gets stronger with altitude, plus turbulence
* LiPo battery: open circuit voltage curve, internal resistance that grows on an empty pack, polarization that recovers a few seconds after you cut the throttle, capacity matched to each drone, current, mAh and estimated flight time on the OSD. Unlimited battery is on by default (voltage still sags under load).
* a Betaflight style flight controller: rate PID with D and feedforward, Angle mode, airmode

Pick from five drone types: Cinewhoop 3", Freestyle 5", Heavy FPV 1.5 kg, Long range 7" and Cinelifter 8", or set your own weight and thrust to weight ratio.

## Betaflight configuration

The **Betaflight** tab in the menu has:

* Actual, Betaflight and KISS rates with the same formulas as Betaflight 4.5 (Actual 70 / 670 gives 670 °/s at full stick, just like Configurator)
* a rates graph for roll, pitch and yaw
* PID for each axis (P, I, D, F)
* thr_mid, thr_expo, throttle limit, motor idle, angle limit
* **CLI import**: type `diff all` in the Betaflight Configurator CLI, paste the output into the game and it loads your rates and PID
* export back as CLI commands

Default rates are softer than in Betaflight so the drone is easy to fly with a gamepad too: center 20 °/s, max 500 °/s, expo 0.30 on roll and pitch. The exact Betaflight 4.5 rates (70 / 670) are in the presets.

## Controller

<p align="center"><img src="docs/img/controller.png" width="760" alt="Controller tab with wizard, buttons and 3D drone preview"></p>

In the **Controller** tab pick **FPV radio** or **Gamepad** and click **Set up with wizard**:

1. Let go of the sticks with the throttle down (the game measures the rest position).
2. Circle both sticks around the edges for a few seconds while the timer runs. The game finds the axes, their range and which one is the throttle.
3. Check the result on the 3D drone next to the table. Each axis can be swapped, inverted or assigned again: click **Assign** and move the stick.

Buttons and switches: click **Assign** and press a button or flip a switch on the radio. You can bind reset, unstuck, save and load waypoint, God mode, Angle, Acro or switching between them, analog video and menu. A three position switch works too, for example up for Angle and down for Acro.

Connect an FPV radio (for example a RadioMaster Boxer with EdgeTX) over USB in **USB Joystick (HID)** mode.

## Sound

The sound is based on propeller acoustics: the base tone is the blade pass frequency (RPM × 3 blades) for each motor separately, plus motor whine, air chop, hiss at full throttle, wind, prop wash and impact sounds. You can switch to "from the ground", where you hear the drone from the pilot's spot including the Doppler effect. You can also load a recording of your own drone.

## Controls

| Action | Keyboard | Radio / gamepad |
| --- | --- | --- |
| Throttle | W, S | left stick up and down |
| Yaw | A, D | left stick sideways |
| Pitch | arrows up and down | right stick up and down |
| Roll | arrows sideways | right stick sideways |
| Angle / Acro | 1, 2 | your choice (default Y) |
| Reset | R | your choice (default B) |
| Unstuck (move up) | U, or the button bottom right | your choice |
| Save / load waypoint | Q / E | your choice |
| God mode | G | your choice |
| Analog video | V | your choice |
| Diagnostics | F3 | |
| Fullscreen | F11 (Mac: Ctrl Cmd F) | |
| Menu | Esc, M | Start |

Keys and buttons can be changed in the Controller tab. The OSD shows the battery (percent, voltage under load, current, mAh) with the speed next to it in km/h or mph, set in Settings.

The game is in 8 languages: Czech, English, German, Slovak, Polish, French, Spanish and Italian.

## Development

```
npm install      # downloads Electron and CesiumJS and copies it to app/cesium
npm start        # runs the game
npm test         # physics, map cache and update tests
npm run dist     # Windows build (the installer needs Windows or Wine)
npm run dist:mac # Mac build (Mac only)
```

GitHub Actions builds the Windows and Mac versions when a new release is published and attaches the files to it.

Layout: `app/physics.js` physics and flight controller (no dependencies), `app/audio.js` sound engine, `app/game.js` game, Cesium and menus, `app/i18n.js` texts in 8 languages, `main.js` the Electron window, `tilecache.js` the map cache, `updater.js` updates in the game.

## License

The code is MIT licensed. CesiumJS is Apache 2.0, the Chakra Petch, Inter and Saira (banner) fonts are under the SIL Open Font License. Map data belongs to Google and its providers and follows the Google Maps Platform and Cesium ion terms.

## Support the project

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi.svg" width="760" alt="This project runs on coffee. Support it on Ko-fi, ko-fi.com/martinfilip"></a></p>

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi-button.svg" width="360" alt="Support me on Ko-fi"></a><br><a href="https://ko-fi.com/martinfilip">ko-fi.com/martinfilip</a></p>

Click the banner or the button, or point your phone at the QR code. The same QR code is in the game too: *Menu, Podpořit*.

<p align="center"><a href="https://github.com/TheBerwin/M-FPV-simulator/stargazers"><img src="https://img.shields.io/github/stars/TheBerwin/M-FPV-simulator?style=for-the-badge&logo=github&label=Star&color=ffb21e&labelColor=161b26" alt="Star on GitHub"></a></p>

<p align="center"><b>A star on GitHub helps too.</b></p>
