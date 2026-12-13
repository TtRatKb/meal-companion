# Meal Companion v0.6.0

Ein regelbasierter Essensplaner für einen festen Gerichtepool. Lokaler Modus ohne Konto; optional privater gemeinsamer Haushalt über Firebase.

Die aktuell geladene App-Version steht oben neben dem App-Namen.

## Starten

`index.html` in einem aktuellen Browser öffnen. Auf GitHub Pages: ein neues Repository erstellen, die Dateien hochladen, unter **Settings → Pages** eine Veröffentlichung aus dem Hauptbranch (`main`, Root) konfigurieren, sofern der Tarif/die Repository-Sichtbarkeit Pages unterstützt. Die App speichert Daten lokal oder im privaten Firebase-Haushalt, nie im Repository.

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
- Im lokalen Modus keine Synchronisierung zwischen Geräten; browserlokale Speicherung (localStorage). Browserdaten können verloren gehen, JSON-Backup empfohlen. Verhalten von localStorage bei direkt geöffneten lokalen Dateien hängt vom Browser ab.

## Update von älteren Versionen

Vor dem Austausch unter Daten eine JSON-Sicherung exportieren. Die App verwendet denselben Speicherschlüssel und kann alte Sicherungen importieren. Beim Laden werden noch geplante Blöcke mit abweichender Dauer ab der aktuellen Woche automatisch korrigiert. Seit v0.3.0 werden vorhandene Gerichte standardmäßig ohne Pausentag geplant. Betroffene aktuelle und zukünftige Kochblöcke werden bei der Migration auf passende Termine verschoben; bereits abgeschlossene Wochen aus älteren Versionen behalten ihre bisherigen Esstage. Falls der Browser die neue lokale Datei als separate Herkunft behandelt, die Sicherung importieren.

## Gemeinsamer Haushalt (v0.4.0)

1. Firebase Authentication: E-Mail/Passwort aktivieren; unter Users zwei Benutzer mit separaten E-Mail-Adressen und Passwörtern erstellen. Die beiden UIDs kopieren.
2. Cloud Firestore: Standard Edition, Datenbank (default), Produktionsmodus. In der Console unter Rules den Inhalt von firestore.rules einfügen, DEINE_UID und JANNIKS_UID durch die echten UIDs ersetzen, veröffentlichen. Keine privaten Daten oder Zugangsdaten ins Git-Repository schreiben.
3. Authentication → Settings → Authorized domains: ttratkb.github.io hinzufügen.
4. Vor der Migration die vorhandenen lokalen Daten als JSON exportieren. Auf dem Gerät mit den vorhandenen Daten in Meal Companion unter Haushalt mit dem Administratorkonto anmelden. Haushalt mit lokalen Daten erstellen bestätigen. Ein bestehender Haushalt wird nicht überschrieben.
5. Mit dem zweiten Konto auf einem anderen Gerät anmelden. Der gemeinsame Stand wird automatisch geladen. Beide Konten dürfen bearbeiten; nur das erste Konto darf initial erstellen.

Cloud-Änderungen werden transaktional mit Revisionsprüfung gespeichert und per Snapshot-Listener synchronisiert. Die ursprüngliche lokale Sammlung bleibt getrennt erhalten. Bei einem Konflikt oder Verbindungsfehler werden nicht gespeicherte Änderungen separat als JSON gesichert, statt den neueren Cloud-Stand zu überschreiben. Keine automatische Offline-Synchronisierung; aktive Cloud-Bearbeitung benötigt Internet. Pro Haushalt wird ein JSON-Dokument bis 200.000 Zeichen gespeichert. Die Regeln-Datei ist eine Vorlage, keine automatisch ausgerollte Firebase-Konfiguration. Firebase SDK wird über das offizielle CDN geladen.

## Zutaten und Crouton-Import (v0.5.0)

- Unter Gerichte → Crouton-Import eine komplette Crouton-ZIP-Sicherung (bis 150 MiB) oder einzelne .crumb-Dateien wählen. Die Dateien werden ausschließlich im Browser verarbeitet. Bilder, Rezeptschritte und andere Rezeptdaten werden nicht gespeichert.
- Die Zuordnung erfolgt zu vorhandenen aktiven Gerichten. Namensvorschläge prüfen, bei Bedarf Rezept manuell wählen oder abwählen. Es werden keine neuen Gerichte angelegt. Bestehende Zutaten werden nur nach ausdrücklicher Bestätigung ersetzt. Rezepte ohne Zutaten werden nicht vorgeschlagen.
- Der gespeicherte Crouton-Mengenfaktor wird als editierbarer Vorschlag übernommen; Faktor 1 übernimmt die ursprünglichen Mengen. Die Mengen müssen für einen gesamten Kochblock geprüft werden. Unbekannte Mengen bleiben leer, Einheiten bleiben erhalten. Keine automatische Umrechnung amerikanischer Volumenangaben.
- Im Bearbeiten-Dialog lassen sich Zutaten, Mengen und Einheiten einzeln bearbeiten oder als mehrzeilige Liste einfügen. Beilagen bei kombinierten Gerichten ggf. manuell ergänzen.
- Ausgewählte Zutaten werden gemeinsam mit dem restlichen Haushalt gespeichert/synchronisiert. Nicht ausgewählte Rezepte bleiben außerhalb des Haushalts. Bei Browsern ohne native deflate-raw-Unterstützung die ZIP-Datei entpacken und .crumb-Dateien auswählen.
- Der direkte Rezeptlinkimport ist noch nicht verfügbar.

## Einkaufslistenexport (v0.6.0)

Im Wochenplan auf „Einkaufsliste exportieren“ klicken. Die Zutatenmengen gelten für einen gesamten Kochblock, nicht für einen einzelnen Esstag. Standardmäßig werden nur die Kochstarts der ausgewählten Woche berücksichtigt; Reste aus der Vorwoche können optional eingeschlossen werden.

- Gleiche Zutatenbezeichnungen (Groß-/Kleinschreibung und Leerraum normalisiert) mit kompatiblen Einheiten werden addiert. Gramm/Kilogramm und Milliliter/Liter werden umgerechnet. Abweichende Bezeichnungen, inkompatible Einheiten und unbekannte Mengen bleiben getrennt. Es werden keine Mengen geschätzt.
- Die Supermarktbereiche sind automatische Vorschläge, keine dauerhafte Zutatenklassifikation.
- Gerichte ohne Zutaten werden als Warnung angezeigt. Einzelne Artikel können abgewählt, bearbeitet oder um weitere Einkaufszeilen ergänzt werden.
- „Einkaufsliste kopieren“ erzeugt standardmäßig eine reine Textliste mit einem Artikel pro Zeile. In Apple Notizen einfügen, die Zeilen markieren und das Checklisten-Symbol wählen. Optional mit Bereichsüberschriften, per System-Teilen (falls unterstützt) oder als Textdatei exportieren.
- Die temporären Exportänderungen werden weder gespeichert noch synchronisiert. Die vorhandenen Gerichte, Wochenpläne und Zutaten bleiben unverändert.

## Tests

`node tests.cjs` prüft Dauerkorrektur, Reihenfolge, essensfreie Tage, Planabdeckung, Wochenübertrag, Tauschdauer, Migration, Einzelanwesenheit und die maximal erlaubte Pause. Es gibt keine externen Abhängigkeiten.

## Später

Rezeptlinkimport und explizite Markierung tatsächlich gekochter Gerichte.
