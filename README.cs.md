<div align="center">

<img src="build/icon.png" width="128" alt="">

# MFPV Simulator

[English](README.md) &nbsp;|&nbsp; **Čeština**

FPV dronový simulátor nad fotorealistickou 3D Zemí. Létáš nad skutečnými městy z Google Photorealistic 3D Tiles (přes CesiumJS), se skutečnou fyzikou kvadrokoptéry a s Betaflight konfigurací jako na opravdovém dronu.

### [Stáhnout pro Windows a Mac](https://github.com/TheBerwin/M-FPV-simulator/releases/latest) &nbsp;|&nbsp; [Klíč k mapám](#klíč-k-mapám-google-nebo-cesium-ion) &nbsp;|&nbsp; [Betaflight](#betaflight-konfigurace) &nbsp;|&nbsp; [Podpořit](https://ko-fi.com/martinfilip)

</div>

<p align="center"><img src="docs/img/menu-cs.png" width="760" alt="Hlavní menu s návodem pro Google a Cesium ion"></p>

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

## Aktualizace ve hře

Od verze 1.3.0 se hra při spuštění podívá na GitHub, jestli je nová verze, a ukáže, co je nového. Klikni na **Aktualizovat** a hra stáhne správný soubor, ověří jeho SHA256 otisk z GitHubu a nainstaluje ho:

* Windows instalace: nainstaluje se potichu a hra se sama znovu spustí.
* Windows portable: nový portable soubor se uloží vedle starého, spustí se a starý se smaže.
* Mac: aplikace se nahradí novou a znovu spustí. Když nemůže zapisovat do své složky, otevře místo toho stažený dmg.

Verzi jde přeskočit, kontrolu vypnout nebo spustit ručně v Nastavení, Aplikace. Verze 1.2.0 a starší to ještě neumí, takže 1.3.0 si jednou stáhni z Releases.

## Klíč k mapám: Google nebo Cesium ion

Mapy se stahují za letu. V hlavním menu (záložka **Hrát**) vyber jeden ze dvou zdrojů. Ke každému je přímo ve hře návod krok za krokem s odkazy.

**Google Maps Platform** (vlastní klíč z [console.cloud.google.com](https://console.cloud.google.com/))

1. V Google Cloud konzoli vytvoř projekt.
2. Zapni [fakturaci](https://console.cloud.google.com/billing). Photorealistic 3D Tiles mají 1 000 spuštění měsíčně zdarma. Jedno spuštění hry je jeden požadavek, dlaždice za letu se neúčtují.
3. Zapni [Map Tiles API](https://console.cloud.google.com/apis/library/tile.googleapis.com).
4. V [Credentials](https://console.cloud.google.com/apis/credentials) vytvoř API klíč (začíná `AIza`) a omez ho jen na Map Tiles API.
5. Tip: v Billing si nastav rozpočet a upozornění.

**Cesium ion** (účet zdarma, bez karty, pro osobní a nekomerční použití)

1. Zaregistruj se na [ion.cesium.com](https://ion.cesium.com/signup).
2. Otevři [Google Photorealistic 3D Tiles v Asset Depot](https://ion.cesium.com/assetdepot/2275207) a klikni na **Add to my assets**. Bez toho se mapa nenačte.
3. V [Access Tokens](https://ion.cesium.com/tokens) zkopíruj Default Token (začíná `eyJ`).

Klíč jde kdykoli změnit: ve hře stiskni Esc a zvol **Hlavní menu**. Bez klíče si zkus zkušební let bez mapy.

## Načítání, úroveň detailu a mezipaměť map

* **Průzkumný let při načítání**: před vzletem krouží kamera nad místem vzletu jako vojenský průzkumný dron a ukazuje průběh, dokud se mapa kolem tebe nenačte a neustálí. Velikost okolí se volí v hlavním menu (nic, 400 m, 900 m nebo 1,6 km) a tlačítkem jde vzlétnout hned.
* **Úroveň detailu**: dlaždice blízko dronu mají plný detail, vzdálené budovy menší (Nastavení, Mapy a výkon). Dohled určuje, jak daleko se mapa vůbec načítá. Nejdřív se načítá to, co je uprostřed obrazu.
* **Mezipaměť map na disku**: dlaždice, které hra zobrazila, se ukládají na disk, takže další let na stejném místě se načte mnohem rychleji. Google to dovoluje jen na dobu, kterou určí hlavička Cache-Control u každé dlaždice. Hra se jí řídí, staré dlaždice ověřuje přes ETag a nic nestahuje dopředu. Velikost mezipaměti a tlačítko pro vymazání jsou v Nastavení.

Google nedovoluje mapy stahovat dopředu ani pro použití bez internetu, a to ani za poplatek, takže úplná offline mapa možná není.

## Fyzika

Každý ze čtyř motorů se počítá zvlášť:

* otáčky motoru s časovou konstantou, tah roste s druhou mocninou otáček
* reakční moment vrtulí a setrvačnost rotorů (dron se při prudkém přidání plynu cukne do strany)
* odpor rámu v každé ose a boční odpor rotorů
* efekt země těsně u povrchu
* prop wash: klesání do vlastního proudu vzduchu rozkmitá drona a sebere tah
* vítr, který s výškou sílí, a turbulence
* LiPo baterie: křivka napětí podle nabití, vnitřní odpor, který u prázdné sady roste, polarizace, která se pár sekund po ubrání plynu vrátí, kapacita podle typu dronu, proud, mAh a odhad zbývajícího času v OSD. Neomezená baterie je zapnutá jako výchozí (napětí pod zátěží pořád klesá).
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

Výchozí rates jsou měkčí než v Betaflightu, aby se dalo dobře létat i s gamepadem: střed 20 °/s, maximum 500 °/s, expo 0,30 na roll a pitch. Přesné rates Betaflightu 4.5 (70 / 670) jsou v předvolbách.

## Ovladač

<p align="center"><img src="docs/img/controller-cs.png" width="760" alt="Záložka Ovladač s průvodcem, tlačítky a 3D náhledem dronu"></p>

V záložce **Ovladač** vyber **FPV vysílačka** nebo **Gamepad** a klikni na **Nastavit průvodcem**:

1. Pusť páky, plyn dej dolů (hra změří klidovou polohu).
2. Pár sekund, dokud běží stopky, krouž oběma pákami po okrajích. Hra pozná osy, jejich rozsah a která z nich je plyn.
3. Výsledek zkontroluj na 3D dronu vedle tabulky. Každou osu jde přehodit, obrátit nebo přiřadit znovu: klikni na **Přiřadit** a pohni pákou.

Tlačítka a přepínače: klikni na **Přiřadit** a stiskni tlačítko nebo přepni přepínač na vysílačce. Přiřadit jde reset, vyprostit, uložit a načíst waypoint, God mode, Angle, Acro nebo přepínání mezi nimi, analogový obraz a menu. Funguje i třípolohový přepínač, třeba nahoře Angle a dole Acro.

FPV vysílačku (například RadioMaster Boxer s EdgeTX) připoj přes USB v režimu **USB Joystick (HID)**.

## Zvuk

Zvuk vychází z akustiky vrtulí: základní tón je frekvence průchodu listů (otáčky × 3 listy) pro každý motor zvlášť, k tomu kvílení motorů, sekání vzduchu, syčení při plném plynu, vítr, prop wash a zvuk nárazu. Poslech jde přepnout na „ze země“, kde slyšíš drona z místa pilota včetně Dopplerova jevu. Můžeš nahrát i vlastní nahrávku svého drona.

## Ovládání

| Akce | Klávesnice | Vysílačka / gamepad |
| --- | --- | --- |
| Plyn | W, S | levá páka nahoru a dolů |
| Yaw | A, D | levá páka do stran |
| Pitch | šipky nahoru a dolů | pravá páka nahoru a dolů |
| Roll | šipky do stran | pravá páka do stran |
| Angle / Acro | 1, 2 | podle tebe (výchozí Y) |
| Reset | R | podle tebe (výchozí B) |
| Vyprostit (posunout výš) | U, nebo tlačítko vpravo dole | podle tebe |
| Uložit / načíst waypoint | Q / E | podle tebe |
| God mode | G | podle tebe |
| Analogový obraz | V | podle tebe |
| Diagnostika | F3 | |
| Celá obrazovka | F11 (Mac: Ctrl Cmd F) | |
| Menu | Esc, M | Start |

Klávesy i tlačítka jdou změnit v záložce Ovladač. OSD ukazuje baterii (procenta, napětí pod zátěží, proud, mAh) a vedle ní rychlost v km/h nebo mph podle Nastavení.

Hra je v 8 jazycích: čeština, angličtina, němčina, slovenština, polština, francouzština, španělština a italština.

## Vývoj

```
npm install      # stáhne Electron a CesiumJS a zkopíruje ho do app/cesium
npm start        # spustí hru
npm test         # testy fyziky, mezipaměti map a aktualizací
npm run dist     # Windows build (instalátor potřebuje Windows nebo Wine)
npm run dist:mac # Mac build (jen na Macu)
```

Verze pro Windows a Mac staví GitHub Actions při zveřejnění nového vydání v Releases a soubory k němu přiloží.

Struktura: `app/physics.js` fyzika a letový kontrolér (bez závislostí), `app/audio.js` zvukový engine, `app/game.js` hra, Cesium a menu, `app/i18n.js` texty v 8 jazycích, `main.js` okno Electronu, `tilecache.js` mezipaměť map, `updater.js` aktualizace ve hře.

## Licence

Kód je pod licencí MIT. CesiumJS je pod licencí Apache 2.0, písma Chakra Petch, Inter a Saira (banner) pod SIL Open Font License. Mapová data patří Googlu a jeho dodavatelům a řídí se podmínkami Google Maps Platform a Cesium ion.

## Podpoř projekt

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi-cs.svg" width="760" alt="Tenhle projekt běží na kávě. Podpoř ho na Ko-fi, ko-fi.com/martinfilip"></a></p>

<p align="center"><a href="https://ko-fi.com/martinfilip"><img src="docs/img/kofi-button-cs.svg" width="360" alt="Podpoř mě na Ko-fi"></a><br><a href="https://ko-fi.com/martinfilip">ko-fi.com/martinfilip</a></p>

Klikni na banner nebo na tlačítko, nebo namiř telefon na QR kód. Stejný QR kód je i ve hře: *Menu, Podpořit*.

<p align="center"><a href="https://github.com/TheBerwin/M-FPV-simulator/stargazers"><img src="https://img.shields.io/github/stars/TheBerwin/M-FPV-simulator?style=for-the-badge&logo=github&label=Star&color=ffb21e&labelColor=161b26" alt="Dej hvězdičku na GitHubu"></a></p>

<p align="center"><b>Pomůže i hvězdička na GitHubu.</b></p>
