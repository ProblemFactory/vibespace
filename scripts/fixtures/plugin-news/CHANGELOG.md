# Changelog

What changed for you in Custom Browser Kernel, newest first.

## 0.2.6 — 2026-12-27

### Added
- Browser live views now show the active kernel, hardware profile, and time zone, with a direct Environment button to adjust that browser's settings in place.
- Browser windows running on Standard Chrome now show a clear notice and a one-click Switch to Custom Kernel button right on the status strip.
- The Agent browser profile list, browser switcher dialog, and browser window menu now include direct buttons to edit that profile's environment settings.
- Added user release notes in English, Chinese, and Japanese so VibeSpace can display what changed when an update is available.

## 0.2.5 — 2026-12-21

### Added
- Profiles without a proxy now follow your machine's local time zone automatically when Timezone is set to automatic.

### Fixed
- Automated clicks and typing no longer write temporary tracking attributes onto page elements or run helper code in the page's own script context.
- Animated date pickers and pop-up inputs now settle briefly after opening before typing begins, so the first characters are no longer dropped.
- Linux desktop profiles now start at the screen origin with normal top-bar workspace bounds so window coordinates stay inside the screen.
