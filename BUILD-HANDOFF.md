# Gurbani Controller — latest icon and APK handoff

Version target: 20261238 (all six Android flavors). The approved original PNG assets are under assets/brand/approved, with a Git blob manifest. Do not redraw these as vector artwork. Controller uses combined approved controller artwork; other app icons use their approved crops. OBS and Monitor are web views, not Android APK flavors.

Quick Bani More supports opening saved catalog entries, pinning, hiding and reordering existing or catalog buttons. Existing buttons retain their handlers. User preferences are stored locally.

Check GitHub Actions for the latest successful build for the current commit. Download six APK artifacts from that run. Do not claim signed automatic updates until the release signing key is verified and the published android-updates.json URLs point to the actual signed APKs. Existing update manifest intentionally remains unchanged until signed releases are available. Physical-device tests remain required.
