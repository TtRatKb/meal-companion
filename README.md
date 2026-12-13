# Meal Companion v0.3.0

Ein lokaler, regelbasierter Essensplaner für einen festen Gerichtepool. Ohne Framework, Server, Konto oder API.

Die aktuell geladene App-Version steht oben neben dem App-Namen.

## Starten

`index.html` in einem aktuellen Browser öffnen. Auf GitHub Pages: ein neues Repository erstellen, die Dateien hochladen, unter **Settings → Pages** eine Veröffentlichung aus dem Hauptbranch (`main`, Root) konfigurieren, sofern der Tarif/die Repository-Sichtbarkeit Pages unterstützt. Die App speichert Daten im Browser, nicht im Repository.

1. Unter **Gerichte** einen Namen pro Zeile als Liste einfügen oder einzelne Gerichte anlegen.
2. Kategorien durch Anklicken zuordnen, die Dauer (standardmäßig 2 Tage) und optional einen erlaubten Pausentag zwischen den Esstagen festlegen, optional das letzte Kochdatum eintragen.
3. Unter **Regeln** Mindestabstand und Wochenlimits bearbeiten.
4. Einen Wochenvorschlag generieren. Fixierte Blöcke bleiben bei einer Neugenerierung bestehen. Tauschen zeigt Alternativen nach Regelabweichungen, Kategorieähnlichkeit und Dauer an. Ziehe Kochblöcke aufeinander oder nutze die Pfeile zum Umsortieren. Pro Tag lässt sich die Anwesenheit einstellen; offene Esstage können einzeln belegt werden.
5. Unter **Daten** die Sammlung und die Planungshistorie als JSON sichern. Beim Wechsel von einer lokalen Datei zu GitHub Pages die Sicherung importieren.

## Planungslogik

- Kochblöcke von 1–3 Esstagen, mit Übertrag in die Folgewoche. Nur gemeinsame Esstage werden geplant. Bei Einzelanwesenheit, Abwesenheit beider oder keinem Essensbedarf wird der Tag ausgelassen. Standardmäßig müssen die Esstage eines Gerichts aufeinanderfolgen; die Checkbox erlaubt höchstens einen dazwischenliegenden freien Kalendertag pro Kochblock. Diese Eigenschaft ist eine Planungspräferenz, keine Aussage zur Lebensmittelsicherheit. Ein Übertrag zählt in beiden Wochen für die jeweiligen Kategorienlimits, aber nicht als neuer Kochstart in der Folgewoche.
- Standard: 14 Tage Mindestabstand zwischen den Kochstarts eines Gerichts. Nudeln, Kartoffeln, Suppe und Fleisch jeweils höchstens ein Block pro Woche. Regelgrenzen können angepasst oder entfernt werden. Fleisch erhält zusätzlich einen kleinen Malus.
- Kategorienlimits und Wiederholungsabstand sind weiche Ziele; gemeinsame Esstage und erlaubte Pausentage sind verbindliche Bedingungen. bei zu kleinem Pool wird ein möglichst guter Vorschlag mit sichtbaren Abweichungen gesucht. Begrenzte Beam Search, kein mathematischer Optimalitätsnachweis.
- Bereits geplante Wochen sind die Historie, nicht bestätigte tatsächlich gegessene Mahlzeiten. Nachträgliche Änderungen der Gerichtsdauer aktualisieren die laufende und zukünftige Planung, abgeschlossene Wochen bleiben unverändert. Beim Tauschen gilt die Dauer des neuen Gerichts. Bei Bedarf werden folgende Kochblöcke nach hinten verschoben, auch über Wochengrenzen hinweg; es werden keine Gerichte automatisch gelöscht. Durch Verkürzung frei werdende Tage können einzeln belegt werden. Fixierte Blöcke sind bei Neugenerierung geschützt, nicht bei ausdrücklichen manuellen Änderungen. Beim Wiederfreigeben eines essensfreien Tages werden verschobene Kochstarts nicht automatisch zurückverschoben.
- Kategorien sind Mehrfach-Tags. Eine Kartoffelsuppe kann beide Limits belegen.
- Keine Synchronisierung zwischen Geräten; browserlokale Speicherung (localStorage). Browserdaten können verloren gehen, JSON-Backup empfohlen. Verhalten von localStorage bei direkt geöffneten lokalen Dateien hängt vom Browser ab.

## Update von älteren Versionen

Vor dem Austausch unter Daten eine JSON-Sicherung exportieren. Die App verwendet denselben Speicherschlüssel und kann alte Sicherungen importieren. Beim Laden werden noch geplante Blöcke mit abweichender Dauer ab der aktuellen Woche automatisch korrigiert. Seit v0.3.0 werden vorhandene Gerichte standardmäßig ohne Pausentag geplant. Betroffene aktuelle und zukünftige Kochblöcke werden bei der Migration auf passende Termine verschoben; bereits abgeschlossene Wochen aus älteren Versionen behalten ihre bisherigen Esstage. Falls der Browser die neue lokale Datei als separate Herkunft behandelt, die Sicherung importieren.

## Tests

`node tests.cjs` prüft Dauerkorrektur, Reihenfolge, essensfreie Tage, Planabdeckung, Wochenübertrag, Tauschdauer, Migration, Einzelanwesenheit und die maximal erlaubte Pause. Es gibt keine externen Abhängigkeiten.

## Später

Zutaten, Mengen, Einkaufsliste, Synchronisierung und explizite Markierung tatsächlich gekochter Gerichte.
