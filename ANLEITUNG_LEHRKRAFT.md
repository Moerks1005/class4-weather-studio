# Anleitung für Lehrkräfte: Class 4 TV Weather Studio

Willkommen beim **Class 4 TV Weather Studio**! Diese Anleitung begleitet Sie Schritt für Schritt – von der schnellen Bereitstellung für Ihre Schul-iPads über den Test am eigenen Computer bis zum konkreten Ablauf im Englisch- und Medienkompetenz-Unterricht der 4. Klasse.

> **Das Wichtigste vorweg:** Alle Aufnahmen bleiben **zu 100 % auf dem jeweiligen iPad oder Computer**. Die App lädt nur einmalig die Webseite und sendet danach keinerlei Video-, Ton- oder Schülerdaten ins Internet (technisch abgesichert durch `connect-src 'none'`).

---

## 1. Veröffentlichung auf GitHub Pages (5-Minuten-Anleitung)

Damit **Safari auf dem iPad** Kamera und Mikrofon freigeben darf, benötigt die Web-App eine verschlüsselte **HTTPS-Adresse**. Mit GitHub Pages erhalten Sie diese kostenlos und ohne eigene Server-Einrichtung:

1. **Repository anlegen:**  
   Melden Sie sich bei [github.com](https://github.com) an (kostenloses Konto genügt) und klicken Sie oben rechts auf **„+“ → „New repository“**.  
   - Vergeben Sie einen kurzen Namen, z. B. `weather-studio`.  
   - Wählen Sie **Public** (für kostenlose GitHub Pages erforderlich – im Repository liegen nur die leeren Programmdateien, niemals Schülervideos!).  
   - Klicken Sie auf **„Create repository“**.

2. **Dateien hochladen:**  
   Klicken Sie auf **„uploading an existing file“** (oder **„Add file → Upload files“**) und ziehen Sie den gesamten Inhalt des Ordners `weather-studio/` per Drag & Drop in das Fenster:
   - `index.html`
   - `styles.css`
   - den Ordner `js/` (mit allen `.js`-Dateien)
   - den Ordner `assets/` (mit den Studio- und Kartenbildern)  
   Klicken Sie unten auf den grünen Button **„Commit changes“**.

3. **GitHub Pages aktivieren:**  
   - Öffnen Sie im Repository oben den Reiter **Settings** (Zahnrad-Symbol).  
   - Wählen Sie im linken Menü den Punkt **Pages**.  
   - Stellen Sie unter *Build and deployment → Source* auf **„Deploy from a branch“**.  
   - Wählen Sie unter *Branch* den Zweig **`main`** und den Ordner **`/ (root)`** und klicken Sie auf **Save**.

4. **HTTPS-Link abrufen & als QR-Code ausdrucken:**  
   Warten Sie 1–2 Minuten und laden Sie die Seite neu. Oben erscheint nun Ihr fertiger HTTPS-Link, zum Beispiel:  
   `https://ihr-benutzername.github.io/weather-studio/`  
   **Praxistipp für das Klassenzimmer:** Erstellen Sie aus diesem Link einen QR-Code, drucken Sie ihn groß aus und hängen Sie ihn an die Tafel oder legen Sie ihn an die Gruppentische. So öffnen alle Kinder das Wetterstudio in wenigen Sekunden über die iPad-Kamera – ganz ohne Abtippen!

---

## 2. Vorab lokal auf dem PC oder Mac testen

Wenn Sie das Wetterstudio vor dem Unterricht kurz auf Ihrem eigenen Laptop oder PC ausprobieren möchten, starten Sie im Projektordner `weather-studio` einen kleinen lokalen Webserver.

Öffnen Sie dazu das Terminal (Mac/Linux) bzw. die Eingabeaufforderung/PowerShell (Windows) im Ordner `weather-studio` und geben Sie ein:

```bash
python3 -m http.server 8000
```

Öffnen Sie anschließend im Browser (Chrome, Edge, Firefox oder Safari) die Adresse:

```text
http://localhost:8000
```

- Browser behandeln `localhost` als sichere Umgebung – Kamera und Mikrofon funktionieren dort also sofort.
- Sollte Ihr Arbeits-PC keine Webcam haben, können Sie die Planung (Schritt 1) und das Studio-Layout trotzdem in Ruhe testen.
- Zum Beenden des lokalen Servers drücken Sie im Terminal einfach `Strg + C` (Mac: `Control + C`).

---

## 3. Unterrichts-Ablauf (4. Klasse: Englisch + Medienkompetenz)

Die App verbindet den Englischunterricht (*Days of the Week & Weather*) nahtlos mit einem greifbaren Stück Medienbildung. Ein bewährter Ablauf für eine Einzel- oder Doppelstunde:

### Phase 1: Wetter planen (ca. 5–10 Minuten)
- Die Kinder wählen in **Schritt 1 („Wetter planen“)** zunächst eine Wetterkarte (*Great Britain*, *Europe*, *Weather Island* oder *Week Only*) und dürfen den Sendernamen anpassen (z. B. `CLASS 4A WEATHER NEWS`).
- Danach tippen sie jeden Wochentag (`Monday` bis `Sunday`) an und wählen das gewünschte Wetter (`sunny`, `cloudy`, `rainy`, `windy`, `snowy`, `stormy`, `foggy`).
- **Differenzierung über den Wort-/Satz-Umschalter:**  
  Über den Schalter *Wort / Satz* passen Sie die sprachliche Unterstützung direkt an das Lernniveau an – sowohl in der Planung als auch live im TV-Studio:
  - **Wort-Modus (`Monday – sunny`):** Ideal als knappe Stichworthilfe für stärkere Kinder, die frei formulieren, oder als übersichtliche Entlastung beim Einstieg.
  - **Satz-Modus (`On Monday, it will be sunny.`):** Blendet den vollständigen englischen Mustersatz auf dem TV-Monitor und im unteren Laufband ein – eine sichere Lese- und Sprechstütze während der Moderation.

### Phase 2: Das „Greenscreen-Labor“ als 5-Minuten-Aha-Moment (Medienkompetenz)
Bevor aufgenommen wird, lohnt sich ein kurzer gemeinsamer Halt in **Schritt 2 („Greenscreen-Labor“)**. Hier verstehen Viertklässler sofort, dass hinter Film- und Fernsehtricks weder Magie noch „KI“ steckt:

1. **Pixel & Geheimfarbe (Chroma-Key):**  
   Erklären Sie kurz (oder lesen Sie die Infokarte in der App gemeinsam): Das Kamerabild besteht aus tausenden kleinen Farbpunkten (**Pixeln**). Die Kinder tippen im Live-Bild auf ihre Wand und wählen damit ihre **Geheimfarbe** (den *Chroma-Key*). Überall, wo diese Farbe auftaucht, macht der Computer das Bild durchsichtig.
2. **Der Computer-Blick:**  
   Lassen Sie die Kinder zwischen den drei Ansichten umschalten:
   - **🎬 TV-Studio:** So sehen es die Zuschauer im Fernsehen.
   - **🏁 Durchsichtig:** Das Schachbrettmuster zeigt, welche Fläche der Computer „ausgeschnitten“ hat.
   - **👁️ Computer-Blick:** Die Schwarz-Weiß-Maske zeigt genau, wie der Computer entscheidet (*Weiß = bleibt sichtbar, Schwarz = wird gelöscht*).
3. **Das Experiment – „Was passiert mit einem grünen Pulli?“:**  
   Halten Sie (oder ein Kind) ein grünes Kleidungsstück, ein grünes Heft oder einen Stift in Wandfarbe vor die Kamera. Sofort entsteht ein „Loch“ im Bild und das Fernsehstudio scheint hindurch!  
   *Aha-Moment für die Klasse:* Deshalb tragen Wettermoderatoren im Fernsehen niemals Kleidung in der Farbe der Studiowand.
4. **Feineinstellung:**  
   Falls die Wand noch leicht fleckig ist, schieben die Kinder den Regler **Farb-Ähnlichkeit** vorsichtig etwas höher (zu hoch → Teile von Gesicht oder Kleidung verschwinden mit). Der Regler **Weiche Ränder** glättet die Übergänge an Haaren und Schultern.

### Phase 3: Partnerarbeit im Live-TV-Studio (ca. 10–15 Minuten)
In **Schritt 3 („TV-Studio & Aufnahme“)** arbeiten die Kinder idealerweise zu zweit als echtes kleines Fernsehteam:

- **Kind A (Moderation):** Steht vor der Wand und präsentiert den englischen Wetterbericht (*„Hello and welcome to Class 4 Weather News! On Monday, it will be sunny…“*).
- **Kind B (Regie am iPad):** Startet die Aufnahme über den roten **REC**-Knopf (ein **3-2-1-Countdown** gibt Kind A Zeit zum Durchatmen) und tippt während der Moderation passend zum gesprochenen Satz auf die großen Wochentags-Tasten (**`Mon`** bis **`Sun`**) unter dem Bild. So wechseln Wettergrafik und Text live auf dem TV-Monitor!
- Nach dem Stoppen schauen sich beide Kinder ihr Video direkt in der Vorschau an, speichern es auf dem iPad (oder nehmen es einfach noch einmal neu auf – alle Einstellungen bleiben erhalten) und tauschen dann die Rollen.

---

## 4. Praxistipps für Greenscreen & einfarbige Wände im Klassenzimmer

Ein professionelles Greenscreen-Tuch ist toll, aber **keine Pflicht**: Auch eine ruhige, einfarbige Klassenwand, eine grüne Tafel oder ein aufgehängtes einfarbiges Bettlaken funktioniert gut, wenn Sie die Farbe im Labor direkt antippen.

- **Gleichmäßige Ausleuchtung:**  
  Schalten Sie das Deckenlicht an und lassen Sie das Licht möglichst von vorne oder leicht seitlich auf das Kind fallen. Vermeiden Sie starkes Gegenlicht (z. B. direkt vor einem hellen Fenster).
- **1 bis 1,5 Meter Abstand zur Wand:**  
  Wenn das Kind nicht direkt an der Wand klebt, fallen deutlich weniger harte Schatten auf den Hintergrund. Je gleichmäßiger die Wandfarbe bleibt, desto sauberer gelingt das Freistellen.
- **Kleidung nicht in Wandfarbe:**  
  Vor einem grünen Tuch oder einer grünen Tafel sollten Kinder keinen grünen Pulli tragen (und vor einer hellen/blauen Wand entsprechend keine Kleidung im exakt selben Farbton).
- **Stressfreie Alternative – „Ohne Greenscreen (TV-Bilderrahmen)“:**  
  Wenn das Licht im Raum schwierig ist, keine freie Wand zur Verfügung steht oder es einfach schnell gehen soll, aktivieren Sie im Greenscreen-Labor den Schalter **„Ohne Greenscreen (TV-Bilderrahmen)“**. Das Kind erscheint dann sauber eingerahmt in einem schicken Fernseh-Bilderrahmen links neben dem großen Wetter-Monitor – ganz ohne Freistellen und immer gestochen scharf!

---

## 5. Tipps für Schul-iPads (Safari)

- **Immer in Safari öffnen:**  
  Wenn Kinder den QR-Code mit der iPad-Kamera scannen, öffnet sich der Link automatisch in **Safari**. Falls eine separate QR-Scanner-App genutzt wird, bitte über „In Safari öffnen“ wechseln, da eingebettete App-Browser Kamera und Download oft blockieren.
- **Querformat & Stativ/Buchstütze:**  
  Im **Querformat (Landscape)** ist das 16:9-Wetterstudio am größten und übersichtlichsten. Ein einfaches iPad-Stativ oder eine stabile Buchstütze sorgt für ein ruhiges Bild und freie Hände für das Regie-Kind.
- **Kamera- & Mikrofon-Freigabe einmalig erlauben:**  
  Beim ersten Tippen auf **„Kamera starten“** fragt Safari nach dem Zugriff auf Kamera und Mikrofon. Hier einmalig auf **„Erlauben“** tippen.
- **Wo landet das gespeicherte Video?**  
  Wenn die Kinder nach der Aufnahme auf **„Video auf diesem Gerät speichern“** tippen, fragt Safari ggf. kurz *„Möchtest du … laden?“* → auf **„Laden“** tippen. Das fertige Video landet lokal in der iPad-App **„Dateien“** im Ordner **„Downloads“**.
- **Video in die iPad-App „Fotos“ übernehmen:**  
  Möchten Sie die Wetterberichte anschließend über die „Fotos“-App sammeln oder über Apple TV / Beamer in der Klasse vorspielen?
  1. Öffnen Sie die App **„Dateien“** → **„Downloads“**.
  2. Tippen Sie auf das gespeicherte Video (`weather-forecast-….mp4`).
  3. Tippen Sie oben auf das **Teilen-Symbol** (Quadrat mit Pfeil nach oben) und wählen Sie **„Video sichern“**.  
  Das Video liegt nun direkt in der **„Fotos“**-App.
- **Aufräumen nach dem Unterricht:**  
  Da die Videos ausschließlich lokal auf dem iPad gespeichert sind, genügt es nach der Präsentation, die Dateien auf den Schul-iPads aus „Dateien“ und „Fotos“ zu löschen – im Internet muss nichts entfernt werden.
