# Class 4 TV Weather Studio

**100 % lokales Wetterstudio für den Englisch- und Medienkompetenz-Unterricht in der 4. Klasse**

Mit dem **Class 4 TV Weather Studio** verwandeln sich Schul-iPads, Laptops oder PCs in wenigen Sekunden in ein echtes Fernseh-Wetterstudio. Kinder planen ihren eigenen englischen *Weekly Weather Forecast*, entdecken spielerisch das Prinzip hinter Greenscreen-Tricks (Chroma-Keying) und nehmen anschließend ihre eigene Wettervorhersage als Video auf – vollständig offline-fähig und ohne jegliche Datenübertragung ins Internet.

---

## Der 3-Schritte-Ablauf im Unterricht

1. **Wetter planen**  
   Die Kinder wählen eine Wetterkarte (*Great Britain*, *Europe*, *Weather Island* oder *Week Only*), vergeben einen eigenen Sendernamen (z. B. `CLASS 4 WEATHER NEWS`) und stellen für alle sieben Wochentage (`Monday`–`Sunday`) das passende Wetter zusammen (`sunny`, `cloudy`, `rainy`, `windy`, `snowy`, `stormy`, `foggy`). Per Umschalter lässt sich die Anzeige zwischen **Wort** (`Monday – sunny`) und **Satz** (`On Monday, it will be sunny.`) differenzieren.

2. **Greenscreen-Labor – Entdecke den Trick!**  
   Bevor die Aufnahme startet, erforschen die Kinder selbst, wie Fernsehstudios Hintergründe austauschen – ganz ohne „Zauberei“ oder KI. Durch Antippen der eigenen Wand legen sie eine **Geheimfarbe (Chroma-Key)** fest und können zwischen drei Ansichten wechseln:
   - **TV-Studio:** Live-Vorschau im fertigen Fernsehstudio
   - **Durchsichtig:** Zeigt als Schachbrettmuster, welche Bildbereiche der Computer ausgeblendet hat
   - **Computer-Blick:** Zeigt die Schwarz-Weiß-Maske, mit der der Computer Vordergrund und Hintergrund trennt  
   *(Alternativ gibt es den Modus **„Ohne Greenscreen (TV-Bilderrahmen)“**, falls im Klassenzimmer keine einfarbige Wand zur Verfügung steht.)*

3. **Live-TV-Aufnahme**  
   Nach einem kurzen **3-2-1-Countdown** läuft die Aufnahme in HD (16:9). Während ein Kind moderiert, tippt das Partnerkind unter dem Bild auf die großen Wochentags-Tasten (`Mon`–`Sun`), um die Wettergrafik und das Nachrichten-Laufband live umzuschalten. Direkt nach dem Stoppen lässt sich das Video ansehen und lokal auf dem Gerät speichern.

---

## Datenschutz-Garantie (100 % lokal)

Gerade im Grundschul-Unterricht mit Kamera und Mikrofon hat Datenschutz oberste Priorität. Diese Web-App ist technisch so gebaut, dass **zu keinem Zeitpunkt Video-, Audio- oder sonstige personenbezogene Daten das iPad oder den Computer verlassen**:

- **Reine statische Dateien:** Das Projekt besteht ausschließlich aus HTML, CSS, JavaScript und lokalen Bilddateien. Es gibt keinen Server, keine Datenbank, keine Anmeldung und keine Cloud-Speicherung.
- **Strenge Content-Security-Policy (`connect-src 'none'`):** Eine Sicherheitsregel direkt in `index.html` weist den Browser an, **jede ausgehende Netzwerkverbindung der App technisch zu blockieren**.
- **Null externe Anfragen:** Keine externen Schriftarten, keine CDNs, keine Analyse-Skripte, keine Tracker, keine Werbung.
- **Keine Cloud-KI im Unterricht:** Sowohl die Greenscreen-Berechnung (Chroma-Keying) als auch die Videoaufnahme laufen zu 100 % lokal im Arbeitsspeicher und auf der Grafik-Einheit des eigenen Geräts.
- **Volle Kontrolle über Aufnahmen:** Aufgenommene Videos existieren zunächst nur temporär im Browser und werden erst dann lokal auf dem Gerät abgelegt, wenn aktiv auf **„Video auf diesem Gerät speichern“** getippt wird. Beim Schließen der Seite werden ungespeicherte Aufnahmen automatisch verworfen.

---

## Schnellstart: Kostenlos auf GitHub Pages bereitstellen

Damit **iPad Safari** den Zugriff auf Kamera und Mikrofon erlaubt, muss die Seite über eine verschlüsselte **HTTPS**-Adresse aufgerufen werden. **GitHub Pages** bietet dafür kostenloses Hosting für statische Dateien:

1. Auf [github.com](https://github.com) ein neues öffentliches Repository anlegen (z. B. `weather-studio`).
2. Alle Dateien und Ordner dieses Projekts (`index.html`, `styles.css`, `js/`, `assets/`) in das Repository hochladen.
3. Im Repository zu **Settings → Pages** wechseln, unter *Branch* **`main`** und **`/ (root)`** auswählen und auf **Save** klicken.
4. Nach etwa 1–2 Minuten steht die fertige HTTPS-Adresse bereit (z. B. `https://<benutzername>.github.io/weather-studio/`).

Eine ausführliche, schrittweise Erklärung (inklusive QR-Code-Tipp für Schul-iPads, lokalem Test auf PC/Mac, Unterrichtsideen und Greenscreen-Praxistipps) finden Sie in der **[Lehrer-Anleitung (`ANLEITUNG_LEHRKRAFT.md`)](ANLEITUNG_LEHRKRAFT.md)**.

---

## Projektstruktur

```text
weather-studio/
├── index.html                 # Benutzeroberfläche (3-Schritte-Studio) & CSP-Schutz
├── styles.css                 # Touch-optimiertes Layout für iPad & Desktop
├── js/
│   ├── weather-data.js        # Wochentage, Wetter-Vokabeln, Karten & SVG-Symbole
│   ├── chroma-key.js          # Lokale WebGL-Greenscreen-Engine (mit 2D-Fallback)
│   ├── studio-renderer.js     # TV-Studio-Komposition (1280×720, Monitor, Laufband)
│   ├── recorder.js            # Lokale Video- & Tonaufnahme im Browser
│   └── app.js                 # Steuerung, Kamera-Zugriff & UI-Logik
├── assets/                    # Lokale Studio- & Wetterkarten-Grafiken
├── README.md                  # Projektüberblick & Datenschutz-Garantie
└── ANLEITUNG_LEHRKRAFT.md     # Schritt-für-Schritt-Praxisanleitung für Lehrkräfte
```
