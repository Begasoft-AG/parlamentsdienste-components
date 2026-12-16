# Release-Checkliste

Für die gemeinsame Veröffentlichung von Core, Angular-, React- und Vue-Wrapper.
Alle Befehle im Repository-Root ausführen. Kästchen erst nach erfolgreicher Prüfung abhaken;
nicht zutreffende Punkte mit Begründung markieren.

- Zielversion:
- Release-Datum:
- Geprüfter Commit:
- Verantwortliche Person:

## 1. Release vorbereiten

- [ ] Release-Umfang festlegen und Änderungen seit dem letzten Release prüfen.
- [ ] Version nach Semantic Versioning bestimmen: Patch für Fehlerkorrekturen, Minor für rückwärtskompatible neue Funktionen, Major für Breaking Changes.
- [ ] Breaking Changes und nötige Anpassungen für Anwender dokumentieren.
- [ ] Arbeitsstand mit `git status --short` erfassen; keine fremden oder unfertigen Änderungen versehentlich aufnehmen.
- [ ] Node und pnpm gemäss [package.json](./package.json) verwenden: aktuell Node `>=24.15.0 <25` und pnpm `11.23.0`.
- [ ] Zugriff auf die vorgesehene npm-Registry und Publish-Berechtigungen für alle vier Produktpakete prüfen; keine Zugangsdaten ins Repository aufnehmen.

## 2. Versionen und Changelog aktualisieren

- [ ] Versionsskript ausführen und die Zielversion eingeben:

    ```bash
    pnpm run update-versions
    ```

- [ ] Root sowie Core, Angular, React und Vue haben dieselbe Zielversion.
- [ ] Interne Abhängigkeiten der Wrapper verweisen auf die passende Core-Version.
- [ ] Beachten: [update-versions.ts](./tools/update-versions.ts) lässt `workspace:`-Referenzen unverändert und aktualisiert weder Changelog noch Lockfile oder Kompatibilitätsmatrix.
- [ ] Lockfile nach den Versionsänderungen aktualisieren und die Änderungen prüfen:

    ```bash
    pnpm install --lockfile-only
    ```

- [ ] In [changelog.md](./changelog.md) die freizugebenden Einträge aus `Unreleased` unter `[VERSION] - YYYY-MM-DD` einordnen; `Unreleased` für spätere Änderungen beibehalten.
- [ ] Changelog auf Vollständigkeit prüfen: neue Funktionen, Fehlerkorrekturen, Verhaltensänderungen und Breaking Changes.
- [ ] Release-Link am Ende des Changelogs ergänzen: `https://github.com/Begasoft-AG/parlamentsdienste-components/releases/tag/vVERSION`.
- [ ] Keine Platzhalter oder ungeklärten Releasedaten im neuen Release-Eintrag belassen.

## 3. Komponenten, Wrapper und Dokumentation prüfen

- [ ] Komponentenlogik liegt in [packages/core/src/components/](./packages/core/src/components/), nicht in generierten Wrappern.
- [ ] Neue oder geänderte Properties, Events, Methoden und Typen werden in allen drei Frameworks korrekt angeboten; die Release-Änderungen betreffen keine öffentliche API.
- [ ] Bei neuen oder geänderten Form Controls die Angular- und Vue-Mappings in [stencil.config.ts](./packages/core/stencil.config.ts) sowie Angulars `INPUTMAP` in [value-accessor.ts](./packages/angular/src/lib/angular/value-accessor.ts) abgleichen (nicht zutreffend: keine Form Controls geändert).
- [ ] Generierte React-/Vue-Wrapper und Angular-Proxys nicht von Hand ändern; sie werden beim Core-Build neu erzeugt.
- [ ] Storybook-Beispiele und API-Dokumentation in [docs/stories/](./docs/stories/) aktualisieren; neue Komponenten, Events und CSS-Variablen berücksichtigen. (Veralteten `pd-combobox`-Event-Listener entfernt.)
- [ ] Unterstützte Frameworkversionen zwischen Peer-Dependencies, Setup-Anleitungen und [Kompatibilitätsmatrix](./docs/stories/compatibility.mdx) abgeglichen.
- [ ] Lizenzangaben, Repository-URL und Publish-Metadaten der Produktpakete geprüft; Root, Test-Apps und interne Build-Werkzeuge werden nicht von `pack:all` erfasst.

## 4. Reproduzierbar bauen

- [ ] Vorhandene Build-Ausgaben gezielt entfernen, Abhängigkeiten reproduzierbar installieren und vollständig bauen:

    ```bash
    pnpm run clean:dist
    pnpm install --frozen-lockfile
    pnpm run build:all
    ```

- [ ] Build-Reihenfolge ist vollständig: lokaler Angular Output Target, Core, Angular, React, Vue, Storybook.
- [ ] Alle Builds sind erfolgreich; Build-Warnungen geprüft (Lottie-`eval`, Stencil-`main`-Empfehlung und Vite-Chunk-Grösse; keine durch diese Release-Änderungen verursachte Warnung).
- [ ] Erwartete Ausgaben und generierte Wrapper sind vorhanden; keine generierten Änderungen gegenüber dem erfassten Git-Ausgangszustand.
- [ ] Generierte Dateien nur dann in den Release-Commit aufnehmen, wenn sie im Repository versioniert werden.

**Wichtig:** `pack:all` und `publish:all` führen keinen Build aus. Nach Änderungen an
Quellcode, Versionen oder Paketmetadaten erneut bauen, betroffene Tests wiederholen,
neu packen und die neuen Tarballs erneut prüfen.

## 5. Automatisierte Tests ausführen

- [ ] Chromium für die Wrapper-E2E-Tests installieren, falls noch nicht vorhanden (bereits installiert):

    ```bash
    pnpm --filter angular-test exec playwright install chromium
    ```

- [ ] Core-Tests und alle Wrapper-E2E-Tests erfolgreich ausgeführt (Core nach SIGSEGV eines Workers erneut mit einem Worker: 75 Suites, 106 Tests bestanden):

    ```bash
    pnpm run test:core
    pnpm run test:angular
    pnpm run test:react
    pnpm run test:vue
    ```

- [ ] Wrapper-Tests nacheinander ausgeführt. Alle drei Playwright-Konfigurationen nutzen Port `4200` und können einen vorhandenen Server wiederverwenden; vor jedem Lauf sichergestellt, dass kein Server einer anderen Test-App läuft.
- [ ] GitHub Actions für den endgültigen Release-Commit prüfen: [Stencil-Tests](./.github/workflows/stencil-tests.yml) und [Wrapper-E2E-Tests](./.github/workflows/wrapper-e2e.yml) sind erfolgreich. (Noch offen: Release-Commit ist lokal, `main` liegt drei Commits vor `origin/main`.)
- [ ] Fehlgeschlagene oder übersprungene erforderliche Prüfungen nicht als bestanden behandeln; Remote-CI bleibt offen.

## 6. Framework-Kompatibilität bestätigen

- [ ] Docker bereitstellen und die für den Release zugesagten Kombinationen mit den [Kompatibilitätstests](./tools/compat/README.md) prüfen. Sie laufen nicht automatisch in GitHub Actions.
- [ ] Aktuelle Peer-Bereiche berücksichtigen: Angular 19–22, React 18–19 und Vue `>=3.4.38 <4`.
- [ ] Framework-, Node- und gegebenenfalls create-vite-Version bewusst wählen und im Prüfergebnis festhalten. Beispielaufrufe, keine vollständige Testmatrix:

    ```bash
    ./tools/compat/angular/run.sh 22 --node-version=24.18.0 --e2e
    ./tools/compat/react/run.sh 19 --node-version=24.18.0 --e2e
    ./tools/compat/vue/run.sh 3.5.39 --node-version=24.18.0 --e2e
    ```

- [ ] Auch die unteren unterstützten Versionen prüfen, soweit deren Unterstützung für den Release zugesagt wird; passende Node-Versionen verwenden.
- [ ] Peer-Konflikte nicht mit `--legacy-peer-deps` als erfolgreiche reguläre Kompatibilität deklarieren.
- [ ] In der [Kompatibilitätsmatrix](./docs/stories/compatibility.mdx) nur tatsächlich bestätigte Kombinationen für die Zielversion als kompatibel eintragen; ungeprüfte Kombinationen entsprechend kennzeichnen.
- [ ] Beachten: Die Docker-Tests bauen und packen eigene Artefakte. Sie ersetzen nicht die Prüfung der später lokal veröffentlichten Tarballs.
- [ ] Nach Änderungen an der Kompatibilitätsdokumentation Storybook erneut bauen.

## 7. Manuelle Abnahme durchführen

- [ ] Storybook öffnen und geänderte Komponenten visuell sowie funktional prüfen:

    ```bash
    pnpm run start:storybook
    ```

- [ ] Tastaturbedienung, Fokusführung, Labels, Disabled-/Readonly-Zustände und Fehlermeldungen bei betroffenen Komponenten prüfen.
- [ ] Angular-Formulare, React-Controlled-Components und Vue-`v-model` für betroffene Form Controls prüfen.
- [ ] CSS, Icons und Schriften werden geladen; keine unerwarteten globalen Styles oder Browser-Konsolenfehler.
- [ ] Darstellung in den für den Release vorgesehenen Browsern und Bildschirmgrössen abnehmen; die Wrapper-E2E-Tests decken aktuell nur Chromium ab.

## 8. Genau die Release-Pakete prüfen

- [ ] Nach den letzten Änderungen einen vollständigen Build ausführen und die finalen Tarballs erzeugen:

    ```bash
    pnpm run build:all
    pnpm run pack:all
    ```

- [ ] Unter `dist/core/`, `dist/angular/`, `dist/react/` und `dist/vue/` liegt jeweils genau ein Tarball der Zielversion; keine alten Release-Artefakte verwendet.
- [ ] Inhalt und Paketmetadaten jedes Tarballs geprüft, nicht nur die Quelldateien. Beim Angular-Paket insbesondere die von `ng-packagr` erzeugten Metadaten kontrolliert (generiertes Manifest, ESM und Typdeklarationen; kein separates `.metadata.json` im aktuellen Pack-Output).
- [ ] Alle exportierten Entry-Points und Typdeklarationen sind enthalten und auflösbar; Core-Loader, Custom Elements, Utilities, CSS und benötigte Assets sind vorhanden.
- [ ] Gepackte Abhängigkeiten enthalten keine unaufgelösten `workspace:`-/`catalog:`-Referenzen oder lokalen Dateipfade.
- [ ] README und Lizenz sind enthalten; Paketgrössen plausibel; keine Secrets, lokalen Konfigurationen, Testberichte oder unbeabsichtigten Dateien im Paket gefunden.
- [ ] Die finalen Tarballs in frischen Consumer-Projekten für Angular, React und Vue installiert; Imports, TypeScript-Build und Styles geprüft. Grundlegende Interaktion durch die erfolgreichen Wrapper-E2E-Tests aus Schritt 5 geprüft.
- [ ] Für alle vier finalen Tarballs eine Publish-Simulation durchgeführt:

    ```bash
    VERSION=$(node -p "require('./package.json').version")
    npm publish --dry-run --ignore-scripts "dist/core/parlamentsdienste-pdcomponents-core-${VERSION}.tgz"
    npm publish --dry-run --ignore-scripts "dist/angular/parlamentsdienste-pdcomponents-angular-${VERSION}.tgz"
    npm publish --dry-run --ignore-scripts "dist/react/parlamentsdienste-pdcomponents-react-${VERSION}.tgz"
    npm publish --dry-run --ignore-scripts "dist/vue/parlamentsdienste-pdcomponents-vue-${VERSION}.tgz"
    ```

- [ ] Dry-Runs sind erfolgreich; beachten: Sie garantieren weder Publish-Berechtigungen noch, dass die Version in der Registry noch frei ist.

## 9. Security und Supply Chain prüfen

Blocker sind manipulierte Lockfiles, unerwartete Lifecycle-Skripte, abgeschwächte
Supply-Chain-Einstellungen und unbewertete High-/Critical-Findings in ausgelieferten
Abhängigkeiten.

- [ ] Sicherheitsrelevante Änderungen seit dem letzten Release ermitteln (`vLAST` durch den letzten Release-Tag ersetzen) und jede Änderung bewusst prüfen:

    ```bash
    git diff vLAST -- '*package.json' pnpm-lock.yaml pnpm-workspace.yaml .npmrc .github/ docs/docker/ tools/
    ```

- [ ] Supply-Chain-Einstellungen in [pnpm-workspace.yaml](./pnpm-workspace.yaml) sind nicht abgeschwächt: `minimumReleaseAge`, `trustPolicy: no-downgrade` und eine minimale `allowBuilds`-Liste; kein `dangerouslyAllowAllBuilds`, `trustLockfile: true`, `strictDepBuilds: false` oder `blockExoticSubdeps: false`. Neue Einträge in `trustPolicyExclude` nennen nur exakte Versionen und sind begründet.
- [ ] `pnpm install --frozen-lockfile` aus Schritt 4 hat das Lockfile gegen diese Regeln geprüft (`Lockfile passes supply-chain policies`).
- [ ] Neue oder geänderte Dependencies, Registry-Quellen, `overrides` und Kataloge sind begründet.
- [ ] Keine Lifecycle-Skripte in den `package.json`-Dateien; erwartete Ausgabe ist leer:

    ```bash
    git grep -nE '"(preinstall|install|postinstall|prepare|prepack|postpack|prepublish|prepublishOnly|publish|postpublish)"\s*:' -- '*package.json'
    ```

- [ ] CVEs in ausgelieferten Abhängigkeiten prüfen. `--prod` erfasst die `dependencies` aller Workspace-Projekte, auch der Test-Apps; für Nutzer relevant sind nur Pfade, die mit `packages__core`, `packages__angular`, `packages__react` oder `packages__vue` beginnen. High/Critical beheben oder mit Begründung zur Erreichbarkeit festhalten:

    ```bash
    pnpm audit --prod
    ```

- [ ] CVEs in den Entwicklungswerkzeugen prüfen. Diese laufen bei Installation, Build und Tests lokal; High/Critical in Werkzeugen, die dabei ausgeführt werden, vor dem Release aktualisieren oder bewusst zurückstellen:

    ```bash
    pnpm audit
    ```

- [ ] Beachten: `overrides` wirken nur im Workspace, nicht bei Nutzern. CVEs in ausgelieferten Abhängigkeiten über die direkte Abhängigkeit beheben. Fehlender Netzwerkzugriff gilt nicht als bestanden.
- [ ] [GitHub Actions](./.github/workflows/): minimale `permissions`, keine gefährliche `pull_request_target`-Nutzung, keine Injection über nicht vertrauenswürdige Context-Werte in `run:`. Drittanbieter-Actions per Commit-SHA gepinnt; Major-Tags von `actions/*` und `docker/*` sind akzeptiert.
- [ ] Build-, Release- und Compat-Skripte enthalten keine ungeprüften Downloads, kein `curl | sh` und keine dynamische Codeausführung.
- [ ] [Storybook-Image](./docs/docker/Dockerfile.storybook): gepinntes Basis-Image, keine Root-Ausführung im finalen Image, keine unbeabsichtigt kopierten Repository-Inhalte. Für die lokal genutzten Images unter [tools/compat/](./tools/compat/) sind fehlendes Digest-Pinning und Root-Ausführung akzeptiert, solange keine sensiblen Verzeichnisse oder Docker-Sockets eingebunden werden.

## 10. Freigabe vor dem Publish

- [ ] Alle erforderlichen Prüfungen sind erfolgreich; offene Blocker behoben und verbleibende Hinweise dokumentiert.
- [ ] Release-Änderungen sind geprüft und committed; der veröffentlichte Stand entspricht exakt dem geprüften Commit.
- [ ] Zielversion ist für keines der vier Pakete bereits veröffentlicht; Ziel-Registry ist `https://registry.npmjs.org/`, der npm-Account hat Publish-Rechte für alle vier Pakete und 2FA ist aktiviert.
- [ ] Dist-Tag festlegen: reguläres Release üblicherweise `latest`, Vorabversion beispielsweise `next`.
- [ ] Git-Tag `vVERSION` ist noch frei; Release-Notes und GitHub-Release für denselben Commit vorbereiten.
- [ ] Nach der abschliessenden Prüfung weder Quellen noch Tarballs verändern. Bei Änderungen die betroffenen Prüfungen wiederholen.
- [ ] Storybook-Veröffentlichung vorbereiten: Der [Workflow](./.github/workflows/storybook-build.yml) wird manuell gestartet; den tatsächlich erzeugten Image-Tag und den vorgesehenen Deployment-Ablauf prüfen.

## 11. Veröffentlichung und Nachkontrolle

Erst nach ausdrücklicher Freigabe ausführen, nicht als Teil der Vorabprüfung.

Lokale Releases erfolgen mit interaktiver npm-Anmeldung und 2FA, ohne manuell
erstellten granularen Access Token. Es gibt keinen Staging- oder späteren
Freigabeschritt: Jedes erfolgreich veröffentlichte Paket ist sofort verfügbar.

- [ ] Interaktiv anmelden, die Anmeldung im Browser abschliessen und den erwarteten Account prüfen:

    ```bash
    npm login --registry=https://registry.npmjs.org/
    npm whoami --registry=https://registry.npmjs.org/
    ```

    `npm whoami` bestätigt die Identität, nicht die Publish-Rechte. npm speichert
    eine Sitzungskennung lokal, normalerweise in der benutzerspezifischen
    `.npmrc`; diese niemals ins Repository aufnehmen. Falls bereits ein manuell
    konfigurierter Token verwendet wird, sicherstellen, dass dieser die
    interaktive Anmeldung nicht übersteuert.

- [ ] Für einen regulären Release mit dem vorgesehenen Standard-Dist-Tag genau die geprüften Tarballs im interaktiven Terminal veröffentlichen:

    ```bash
    pnpm run publish:all
    ```

    Das Skript veröffentlicht Core, Angular, React und Vue nacheinander und
    stoppt beim ersten Fehler. Browser- oder 2FA-Aufforderungen direkt befolgen;
    gegebenenfalls ist eine Bestätigung pro Paket nötig. Zugangsdaten und
    2FA-Codes nicht in Skripten oder im Repository hinterlegen.

- [ ] Bei Vorabversionen die Tarballs stattdessen einzeln mit explizitem `npm publish … --tag next` veröffentlichen; das unveränderte `publish:all` setzt keinen eigenen Dist-Tag.
- [ ] Bei teilweisem Publish stoppen und den Registry-Stand prüfen. Bereits veröffentlichte Pakete bleiben verfügbar. Nur fehlende Pakete derselben geprüften Version mit `pnpm run publish:core`, `pnpm run publish:angular`, `pnpm run publish:react` oder `pnpm run publish:vue` veröffentlichen; nicht erneut `publish:all` ausführen und keine bereits veröffentlichte Version überschreiben.
- [ ] Alle vier Pakete samt Version und Dist-Tag in der Registry prüfen; Installation aus der Registry in einem frischen Consumer-Projekt bestätigen.
- [ ] Optional nach Abschluss abmelden, insbesondere auf gemeinsam genutzten Rechnern: `npm logout --registry=https://registry.npmjs.org/`.
- [ ] Git-Tag `vVERSION` auf dem geprüften Commit erstellen/pushen und GitHub-Release mit Changelog veröffentlichen.
- [ ] Storybook-Image für denselben Release-Stand bauen, deployen und die [öffentliche Dokumentation](https://parlamentsdienste-components.prod.sw.begasoft.ch) kontrollieren.
- [ ] Release kommunizieren, insbesondere Breaking Changes, Migration und bestätigte Framework-Kompatibilität.
