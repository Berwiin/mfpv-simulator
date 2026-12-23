<div align="center">

<img src="build/icon.png" width="128" alt="">

# MFPV Simulator

[English](README.md) &nbsp;|&nbsp; **Čeština**

FPV dronový simulátor nad fotorealistickou 3D Zemí. Létáš nad skutečnými městy z Google Photorealistic 3D Tiles (přes CesiumJS), se skutečnou fyzikou kvadrokoptéry a s Betaflight konfigurací jako na opravdovém dronu.

### [Stáhnout pro Windows a Mac](https://github.com/Berwiin/mfpv-simulator/releases/latest) &nbsp;|&nbsp; [Co potřebuješ](#co-potřebuješ) &nbsp;|&nbsp; [Betaflight](#betaflight-konfigurace) &nbsp;|&nbsp; [Podpořit](https://ko-fi.com/martinfilip)

</div>

## Stažení pro Windows

V části **Releases** stáhni jednu z verzí:

* `MFPV-Simulator-Setup-x.y.z.exe`: instalátor se zástupcem na ploše
* `MFPV-Simulator-x.y.z-portable.exe`: jeden soubor, nic se neinstaluje
* `MFPV-Simulator-win-x64.zip`: rozbal a spusť `MFPV Simulator.exe`

Aplikace není podepsaná certifikátem, takže Windows SmartScreen při prvním spuštění zobrazí varování. Klikni na „Další informace“ a „Přesto spustit“.

## Stažení pro Mac

Pro macOS 11 a novější:

* `MFPV-Simulator-x.y.z-mac-arm64.dmg`: Mac s Apple Silicon (M1, M2, M3, M4)
* `MFPV-Simulator-x.y.z-mac-x64.dmg`: Mac s procesorem Intel

Otevři dmg a přetáhni **MFPV Simulator** do složky Aplikace. Aplikace není notarizovaná u Applu, takže ji macOS při prvním spuštění zablokuje:

1. Klikni na aplikaci pravým tlačítkem (nebo s klávesou Control) a zvol **Otevřít**, pak znovu **Otevřít**.
2. Nebo otevři Nastavení systému, Soukromí a zabezpečení, a dole klikni na **Přesto otevřít**.
3. Kdyby macOS hlásil, že je aplikace poškozená, spusť v Terminálu:
   `xattr -dr com.apple.quarantine "/Applications/MFPV Simulator.app"`

## Co potřebuješ

Mapy se stahují za běhu, takže je potřeba internet a token:

1. Založ si zdarma účet na [ion.cesium.com](https://ion.cesium.com/signup) (bez platební karty).
2. V části Access Tokens zkopíruj Default Token.
3. Vlož ho do hry. Bezplatný účet Cesium ion je pro osobní a nekomerční použití a má 1 000 spuštění měsíčně.

Místo tokenu můžeš vložit Google Maps API klíč se zapnutým Map Tiles API. Bez tokenu jde vyzkoušet „Zkušební let bez mapy“.

## Fyzika

Každý ze čtyř motorů se počítá zvlášť:

* otáčky motoru s časovou konstantou, tah roste s druhou mocninou otáček
* reakční moment vrtulí a setrvačnost rotorů (dron se při prudkém přidání plynu cukne do strany)
* odpor rámu v každé ose a boční odpor rotorů
* efekt země těsně u povrchu
* prop wash: klesání do vlastního proudu vzduchu rozkmitá drona a sebere tah
* vítr, který s výškou sílí, a turbulence
* baterie: napětí článku podle nabití, pokles napětí pod zátěží (sag), méně otáček na vybité baterii
* letový kontrolér jako Betaflight: rate PID s D a feedforward, Angle režim, airmode

Na výběr je pět typů dronů: Cinewhoop 3", Freestyle 5", Těžký FPV 1,5 kg, Long range 7" a Cinelifter 8", nebo vlastní hmotnost a poměr tahu.

## Betaflight konfigurace

Záložka **Betaflight** v menu:

* rates typu Actual, Betaflight a KISS se stejnými vzorci jako v Betaflightu 4.5 (Actual 70 / 670 dává na plnou páku 670 °/s jako Configurator)
* graf rates pro roll, pitch a yaw
* PID pro každou osu (P, I, D, F)
* thr_mid, thr_expo, throttle limit, motor idle, angle limit
* **import z CLI**: v Betaflight Configuratoru napiš v CLI `diff all`, výstup vlož do hry a načtou se tvoje rates a PID
* export zpátky jako CLI příkazy

## Zvuk

Zvuk vychází z akustiky vrtulí: základní tón je frekvence průchodu listů (otáčky × 3 listy) pro každý motor zvlášť, k tomu kvílení motorů, sekání vzduchu, syčení při plném plynu, vítr, prop wash a zvuk nárazu. Poslech jde přepnout na „ze země“, kde slyšíš drona z místa pilota včetně Dopplerova jevu. Můžeš nahrát i vlastní nahrávku svého drona.

## Ovládání

| Akce | Klávesnice | Vysílačka / gamepad |
| --- | --- | --- |
| Plyn | W, S | levá páka nahoru a dolů |
| Yaw | A, D | levá páka do stran |
| Pitch | šipky nahoru a dolů | pravá páka nahoru a dolů |
| Roll | šipky do stran | pravá páka do stran |
| Angle / Acro | 1, 2 | tlačítko Y |
| Restart a nabití baterie | R | tlačítko B |
| God mode | G | |
| Analogový obraz | V | |
| Diagnostika | F3 | |
| Celá obrazovka | F11 | |
| Menu | M, Esc | Start |

FPV vysílačku (například RadioMaster Boxer s EdgeTX) připoj přes USB v režimu **USB Joystick (HID)** a v menu Ovladač spusť průvodce. Ten sám pozná osy i jejich směr.

## Vývoj

```
npm install      # stáhne Electron a CesiumJS a zkopíruje ho do app/cesium
npm start        # spustí hru
npm test         # numerické testy fyziky
npm run dist     # Windows build (instalátor potřebuje Windows nebo Wine)
npm run dist:mac # Mac build (jen na Macu)
```

Verze pro Windows a Mac staví GitHub Actions při zveřejnění nového vydání v Releases a soubory k němu přiloží.

Struktura: `app/physics.js` fyzika a letový kontrolér (bez závislostí), `app/audio.js` zvukový engine, `app/game.js` hra, Cesium a menu, `main.js` okno Electronu.

## Licence

Kód je pod licencí MIT. CesiumJS je pod licencí Apache 2.0, písma Chakra Petch, Inter a Saira (banner) pod SIL Open Font License. Mapová data patří Googlu a jeho dodavatelům a řídí se podmínkami Google Maps Platform a Cesium ion.

## Podpoř projekt

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi-cs.svg" width="760" alt="Tenhle projekt běží na kávě. Podpoř ho na Ko-fi, ko-fi.com/martinfilip"></a></p>

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi-button-cs.svg" width="360" alt="Podpoř mě na Ko-fi"></a><br><a href="https://ko-fi.com/martinfilip">ko-fi.com/martinfilip</a></p>

Klikni na banner nebo na tlačítko, nebo namiř telefon na QR kód. Stejný QR kód je i ve hře: *Menu, Podpořit*.

<p align="center"><a href="https://github.com/Berwiin/mfpv-simulator/stargazers"><img src="https://img.shields.io/github/stars/Berwiin/mfpv-simulator?style=for-the-badge&logo=github&label=Star&color=ffb21e&labelColor=161b26" alt="Dej hvězdičku na GitHubu"></a></p>

<p align="center"><b>Pomůže i hvězdička na GitHubu.</b></p>
