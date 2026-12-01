# Studybyself Play Store preparation

## Build
- Finish the Capacitor Android project using the existing app name and identifier.
- Keep preview live-reload separate from the production package, which must use bundled app files.
- Reuse the current app icon and prepare Play Store listing text plus a release checklist under `docs/`.
- Address only the three outstanding scan findings: repeatable achievement rewards, editable quiz scores, and caller-supplied assistant messages.

## Verify
- Add focused regression tests for the three security fixes.
- Run the relevant tests and app build; recheck the security scan.
- Check whether this environment can produce an Android release bundle. If Android build tools or signing details are missing, document exactly what remains for a local Play Console release.

## Technical details
- Retain the existing Capacitor app ID and use “Studybyself” as the app name.
- Apply any database permission changes through the project's Drizzle migration workflow.
- Do not change unrelated app screens, features, or security findings.
