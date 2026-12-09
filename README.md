# Meal Companion v0.1.0

Ein lokaler, regelbasierter Essensplaner für einen festen Gerichtepool. Ohne Framework, Server, Konto oder API.

## Starten

`index.html` in einem aktuellen Browser öffnen. Auf GitHub Pages: ein neues Repository erstellen, die Dateien hochladen, unter **Settings → Pages** eine Veröffentlichung aus dem Hauptbranch (`main`, Root) konfigurieren, sofern der Tarif/die Repository-Sichtbarkeit Pages unterstützt. Die App speichert Daten im Browser, nicht im Repository.

1. Unter **Gerichte** einen Namen pro Zeile als Liste einfügen oder einzelne Gerichte anlegen.
2. Kategorien durch Anklicken zuordnen, die Dauer (standardmäßig 2 Tage) festlegen, optional das letzte Kochdatum eintragen.
3. Unter **Regeln** Mindestabstand und Wochenlimits bearbeiten.
4. Einen Wochenvorschlag generieren. Fixierte Blöcke bleiben bei einer Neugenerierung bestehen. Tauschen zeigt Alternativen nach Regelabweichungen, Kategorieähnlichkeit und Dauer an.
5. Unter **Daten** die Sammlung und die Planungshistorie als JSON sichern. Beim Wechsel von einer lokalen Datei zu GitHub Pages die Sicherung importieren.

## Planungslogik

- Zusammenhängende Kochblöcke von 1–3 Tagen, mit Übertrag in die Folgewoche. Ein Übertrag zählt in beiden Wochen für die jeweiligen Kategorienlimits, aber nicht als neuer Kochstart in der Folgewoche.
- Standard: 14 Tage Mindestabstand zwischen den Kochstarts eines Gerichts. Nudeln, Kartoffeln, Suppe und Fleisch jeweils höchstens ein Block pro Woche. Regelgrenzen können angepasst oder entfernt werden. Fleisch erhält zusätzlich einen kleinen Malus.
- Alle Regeln sind weiche Ziele: bei zu kleinem Pool wird ein möglichst guter Vorschlag mit sichtbaren Abweichungen gesucht. Begrenzte Beam Search, kein mathematischer Optimalitätsnachweis.
- Bereits geplante Wochen sind die Historie, nicht bestätigte tatsächlich gegessene Mahlzeiten. Nachträgliche Änderungen sind möglich, wenn später angelegte Pläne zuerst gelöscht werden (verhindert inkonsistente Überträge). Eine Alternative beim Tauschen übernimmt die vorhandene Blockdauer, auch wenn ihre Standarddauer abweicht; dies wird angezeigt.
- Kategorien sind Mehrfach-Tags. Eine Kartoffelsuppe kann beide Limits belegen.
- Keine Synchronisierung zwischen Geräten; browserlokale Speicherung (localStorage). Browserdaten können verloren gehen, JSON-Backup empfohlen. Verhalten von localStorage bei direkt geöffneten lokalen Dateien hängt vom Browser ab.

## Tests

`node tests.cjs` prüft Datumsberechnung, Planabdeckung, Wochenübertrag, Regeln, Historie, Fixierung, Alternativen und Importvalidierung. Es gibt keine externen Abhängigkeiten.

## Später

Zutaten, Mengen, Einkaufsliste, Synchronisierung und explizite Markierung tatsächlich gekochter Gerichte.
