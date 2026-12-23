<div align="center">

<img src="build/icon.png" width="128" alt="">

# MFPV Simulator

**English** &nbsp;|&nbsp; [Čeština](README.cs.md)

FPV drone simulator over a photorealistic 3D Earth. Fly over real cities from Google Photorealistic 3D Tiles (via CesiumJS), with real quadcopter physics and a Betaflight configuration just like on a real drone.

### [Download for Windows and Mac](https://github.com/Berwiin/mfpv-simulator/releases/latest) &nbsp;|&nbsp; [What you need](#what-you-need) &nbsp;|&nbsp; [Betaflight](#betaflight-configuration) &nbsp;|&nbsp; [Support](https://ko-fi.com/martinfilip)

</div>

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

## What you need

The maps stream while you fly, so you need an internet connection and a token:

1. Create a free account at [ion.cesium.com](https://ion.cesium.com/signup) (no credit card).
2. Under Access Tokens, copy the Default Token.
3. Paste it into the game. The free Cesium ion account is for personal, non commercial use and gives you 1,000 launches a month.

Instead of a token you can paste a Google Maps API key with the Map Tiles API enabled. Without a token, try "Zkušební let bez mapy" (test flight without a map).

The game menus are in Czech for now.

## Physics

Each of the four motors is simulated separately:

* motor RPM with a time constant, thrust grows with the square of RPM
* propeller reaction torque and rotor inertia (the drone twitches sideways on a hard throttle punch)
* frame drag on each axis and rotor side drag
* ground effect close to the surface
* prop wash: descending into your own downwash shakes the drone and costs thrust
* wind that gets stronger with altitude, plus turbulence
* battery: cell voltage by charge, voltage sag under load, less RPM on a drained pack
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

## Sound

The sound is based on propeller acoustics: the base tone is the blade pass frequency (RPM × 3 blades) for each motor separately, plus motor whine, air chop, hiss at full throttle, wind, prop wash and impact sounds. You can switch to "from the ground", where you hear the drone from the pilot's spot including the Doppler effect. You can also load a recording of your own drone.

## Controls

| Action | Keyboard | Radio / gamepad |
| --- | --- | --- |
| Throttle | W, S | left stick up and down |
| Yaw | A, D | left stick sideways |
| Pitch | arrows up and down | right stick up and down |
| Roll | arrows sideways | right stick sideways |
| Angle / Acro | 1, 2 | Y button |
| Restart and recharge battery | R | B button |
| God mode | G | |
| Analog video | V | |
| Diagnostics | F3 | |
| Fullscreen | F11 (Mac: Ctrl Cmd F) | |
| Menu | M, Esc | Start |

Connect your FPV radio (for example a RadioMaster Boxer with EdgeTX) over USB in **USB Joystick (HID)** mode and run the setup wizard in the Ovladač (controller) menu. It detects the axes and their direction by itself.

## Development

```
npm install      # downloads Electron and CesiumJS and copies it to app/cesium
npm start        # runs the game
npm test         # numerical physics tests
npm run dist     # Windows build (the installer needs Windows or Wine)
npm run dist:mac # Mac build (Mac only)
```

GitHub Actions builds the Windows and Mac versions when a new release is published and attaches the files to it.

Layout: `app/physics.js` physics and flight controller (no dependencies), `app/audio.js` sound engine, `app/game.js` game, Cesium and menus, `main.js` the Electron window.

## License

The code is MIT licensed. CesiumJS is Apache 2.0, the Chakra Petch, Inter and Saira (banner) fonts are under the SIL Open Font License. Map data belongs to Google and its providers and follows the Google Maps Platform and Cesium ion terms.

## Support the project

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi.svg" width="760" alt="This project runs on coffee. Support it on Ko-fi, ko-fi.com/martinfilip"></a></p>

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi-button.svg" width="360" alt="Support me on Ko-fi"></a><br><a href="https://ko-fi.com/martinfilip">ko-fi.com/martinfilip</a></p>

Click the banner or the button, or point your phone at the QR code. The same QR code is in the game too: *Menu, Podpořit*.

<p align="center"><a href="https://github.com/Berwiin/mfpv-simulator/stargazers"><img src="https://img.shields.io/github/stars/Berwiin/mfpv-simulator?style=for-the-badge&logo=github&label=Star&color=ffb21e&labelColor=161b26" alt="Star on GitHub"></a></p>

<p align="center"><b>A star on GitHub helps too.</b></p>
