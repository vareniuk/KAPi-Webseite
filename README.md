# KAPi – Kappelrodeck International · Webseite

Neue Webseite für **KAPi – Kappelrodeck International** („Stark durch Vielfalt“) und den **Bürgertreff KaM·in – Kappler Marktplatz** (Marktplatz 108, 77876 Kappelrodeck).

## Aktueller Stand: Logo „Ring“ gewählt, Farben und Schrift zur Entscheidung, zwei Prototypen

Die Startseite `index.html` ist eine Übersicht, die zu allen Entwürfen führt.

**Runde 4 – Logo-Anordnung und Stil D**:

| Seite | Ordner | Kurz |
|---|---|---|
| Zehn Logo-Anordnungen | `branding/anordnung/` | Fünf feste Farben (Beere #9a4696, Salbei #5f9f6c, Petrolblau #1f82a8, Terracotta #c9552e, Safran #e2a00e), zwei Anordnungen je Farbe oben, aus 120 Reihenfolgen bewertet. Empfehlung: 01 „Ruhe“, Petrolblau oben. |
| Stil D · Ruhe | `varianten/stil-klar/` | Startseite des Bürgertreffs KaM·in (Logo `assets/logo/kamin-ring.svg`, neue Farben + Caveat Brush). Fünf Bereiche = fünf Köpfe im Ring: KaM·in, Programm, Über uns (KAPi mit Original-Logo, Infos aus dem Antrag 2021), Mitmachen, Kontakt. Himmel nach Tageszeit, „Willkommen“ in zwölf Sprachen, „Heute im KaM·in“, Standort im Logo. |

**Runde 3 – Farben, Schrift und zwei Prototypen** (Header aus Stil C ist gesetzt; das Programm aus Stil B soll klarer werden):

| Seite | Ordner | Inhalt |
|---|---|---|
| Zehn Farbvarianten | `branding/farbvarianten/` | Zwei Rottöne auflösen, Orange ersetzen; je Variante alle Logo-SVGs, `palette.json` (Pastelle, Textfarben, AA-geprüft), Prüfwerte (Farbabstand, Farbfehlsichtigkeit), Jury-Schnitt. Reihenfolge nach Jury. |
| Zehn Schriftvarianten | `branding/schriftvarianten/` | Wortmarke „KAPi“ in fünf Handschriften, vier Sans, einer Serif; je Variante `kapi-primary.svg`, `kapi-stacked.svg`, `wortmarke.svg` (konturiert, ohne Schriftdatei). `04-eigene-handschrift/` ist aus den Buchstaben des Claims gebaut (Studie). Schriften selbst gehostet in `fonts/`. |
| Kalender „Alle Termine“ | `varianten/stil-klar/kalender.html` (+ `kalender.css`, `kalender.js`, `programm.json`) | Im Stil D, verlinkt unter der Wochenliste. Vorher Prototyp in `varianten/experimente/kalender/` (entfernt, steht in der Git-Historie). Woche/Monat/Jahr/Liste, Heute, Detail mit ICS-Export (Einzeltermin und „Alle Termine“), Druckansicht, statische Wochentabelle ohne JS. Daten in `programm.json` (Wiederholregeln; Feierabendtreff am ersten Mittwoch ist eine Annahme, Sondertermine sind Beispiele). |
| Prototyp Ring-Navigation | `varianten/experimente/ring-navigation/` | Stil C mit drei Mechaniken: Ring im Hero als Wegweiser, Header-Logo als Standortanzeige, Handy-Menü als Ring; Erklärkasten mit Einschätzung (Standortanzeige behalten, Wegweiser nur mit Namen, Menü-Ring erst nach Nutzertest). |

**Runde 2 – drei Stilrichtungen** (gleiche Inhalte und Texte, neues Ring-Logo, bewusst weg vom Kästchen-Raster):

| Stil | Ordner | Charakter |
|---|---|---|
| A – Magazin / Editorial | `varianten/stil-magazin/` | Serif-Headlines, asymmetrisches Raster mit Überlappungen, Hairline-Tabelle, Sticky-Bühne im KaM·in, horizontale Angebote |
| B – Plakativ und mutig | `varianten/stil-plakat/` | Volle Farbblöcke, riesige Typografie, Ring-Zeichen groß angeschnitten, Laufband, Stacking-Karten |
| C – Weich und organisch | `varianten/stil-organisch/` | Wellen-Übergänge, atmende Pastellformen, geschwungene Zeitleiste, Kiesel-Angebote, Parallaxe |

Die drei Stilrichtungen sind bisher nur auf Deutsch ausgeführt (Mockups zur Stilentscheidung). Sobald ein Stil gewählt ist, bekommt er die Übersetzungen (UK/EN) und wird zur eigentlichen Startseite.

**Runde 1 – erste Entwürfe** (altes Logo, dreisprachig):

| Variante | Ordner | Charakter |
|---|---|---|
| 1 – Studio | `varianten/studio/` | Pastellflächen, Handschrift-Claim, große Typografie – Favorit aus Runde 1, Basis der Texte |
| 2 – Aurora | `varianten/aurora/` | Weiß mit einer atmenden Aurora-Fläche als Signature, Manrope |
| 3 – Editorial | `varianten/editorial/` | Magazin-Raster, Serif-Akzent, große Zahlen, feine Linien |

**Logo:** Entscheidung für die Richtung „Ring“ (fünf Figuren um einen offenen Kreis). Die Dateien liegen in `assets/logo/ring-*.svg` (Primärlogo, Bildmarke, KaM·in-Fassung, Invers, Weiß, gestapelt, Tint); das Markenkonzept in `branding/`.

## Technik

- Reines HTML, CSS und JavaScript – **kein Build-Schritt**, keine Frameworks, keine externen Dienste.
- Keine Cookies, kein Tracking, keine Google-Fonts-Einbindung: die Schriften **Inter**, **Manrope** und **Instrument Serif** liegen selbst gehostet in `assets/fonts/` (SIL Open Font License), inklusive kyrillischer Zeichen für Ukrainisch.
- Dreisprachig: Deutsch (Standard), Ukrainisch, Englisch – Umschalter oben auf jeder Seite; die Übersetzungen stehen je Variante in `i18n.js`.
- Logos in `assets/logo/`.
- **Test-Schalter „Himmel“ in Stil D entfernen:** `varianten/stil-klar/test-himmel.js` löschen und in `varianten/stil-klar/index.html` die Zeile `<script src="test-himmel.js"></script>` (samt Kommentar darüber) löschen. Der Schalter ist nur zum Zeigen im Team da.
- **Termine aus dem Google Kalender (geplant, abhängig vom Hosting):** Das Team pflegt Termine im gemeinsamen Google Kalender des KaM·in (Titel, Zeit, Wiederholung, Ort, Farbe und eine kurze **Beschreibung**, die im Termin-Fenster der Webseite erscheint). Sobald das Hosting feststeht, wird `varianten/stil-klar/kalender.js` (und die Wochenliste auf der Startseite) von `programm.json` auf den Google Kalender umgestellt - bevorzugt über ein kleines Server-Skript (PHP, Zwischenspeicher alle ~15 Min.), damit Besucher keinen Kontakt zu Google haben. Bis dahin gilt `programm.json`. Zum Befüllen des Google Kalenders: `varianten/stil-klar/export/kam-in-programm.ics` importieren (in Google Kalender am Computer: Einstellungen → Importieren & Exportieren); die Datei ist aus `programm.json` erzeugt (feste Termine als Serien, Weihnachtspause ausgelassen, Musikwerkstatt und Trommeln ohne festen Termin fehlen).
- `impressum.html` und `datenschutz.html` sind **Platzhalter** und müssen vor Veröffentlichung ausgefüllt werden. Alle weiteren Platzhalter sind im HTML mit `<!-- TODO: prüfen -->` markiert und oben in jeder `index.html` aufgelistet.

## Lokal ansehen

Einfach `index.html` im Browser öffnen (Doppelklick) – ein Webserver ist nicht nötig.

## Veröffentlichen mit GitHub Pages (kostenlos)

1. Auf GitHub im Repository: **Settings → Pages**.
2. Unter „Build and deployment“ als Source **Deploy from a branch** wählen, Branch `main`, Ordner `/ (root)`.
3. Nach etwa einer Minute ist die Seite unter `https://<benutzername>.github.io/KAPi-Webseite/` erreichbar.
4. Eigene Domain (z. B. `kapi-kappelrodeck.de`): unter Pages → „Custom domain“ eintragen und beim Domain-Anbieter einen CNAME auf `<benutzername>.github.io` setzen.

## Inhalte pflegen

Texte, Termine und Öffnungszeiten stehen direkt in der `index.html` der gewählten Variante. Zum Ändern reicht ein Texteditor (oder direkt auf GitHub über das Stift-Symbol).

## Offene Punkte (bitte bestätigen)

Aus dem Förderantrag „Kappelrodeck International“ (29.01.2021, `uploads/`) geht hervor:

- **Träger:** Gemeinde Kappelrodeck (Körperschaft des öffentlichen Rechts), Hauptstraße 65, 77876 Kappelrodeck. Kein eingetragener Verein. → Impressum ist damit vorausgefüllt; falls inzwischen ein e. V. gegründet wurde, bitte Bescheid geben.
- **Förderung:** Baden-Württemberg Stiftung, Programm „Vielfalt gefällt! Orte der Toleranz“, Laufzeit 06/2021–05/2024. → Wer fördert aktuell?
- **Projektleitung laut Antrag:** Integrationsbeauftragte der Gemeinde (Name, Telefon und E-Mail stehen im Antrag). → Darf diese Person öffentlich als Ansprechpartnerin genannt werden? Solange das nicht bestätigt ist, bleibt auf der Seite ein Platzhalter.
- **Zahlen für „Über uns“:** rund 6.000 Einwohner:innen, über 560 mit Migrationsgeschichte, Menschen aus über 50 Ländern (Stand 2021). → Aktualisieren oder so übernehmen?

Weiterhin offen: Instagram-Link, genaue Öffnungszeiten, echte Fotos, Partner-Logos, Newsletter-Anbieter, Domain.

## Eigene Entwürfe

Die von dir hochgeladenen Prototypen (`KAPi Website.html`, `KaM-in Website.html`, `konzepte/`, `js/`, `styles/`) bleiben unverändert im Repository. Sie laden React und Schriften von externen Servern (unpkg, Google Fonts) und funktionieren deshalb nur online im Browser.
