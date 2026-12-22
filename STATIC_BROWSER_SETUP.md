# Gurbani Searcher — GitHub Pages (no Node.js server)

## Pages
- Control: https://gamesplanet13.github.io/gurbanisearch/
- Projection: https://gamesplanet13.github.io/gurbanisearch/projection.html

These are static HTML sites, directly served by GitHub Pages. Controller and display pages use an HTTPS data relay hosted with Sangat View Live for updated clients, with PeerJS/WebRTC as a compatibility fallback. Pair using either screen's five-digit code on the same Wi-Fi or separate internet-connected networks. Camera media still uses WebRTC. A self-hosted Node.js server is not needed for internet pairing.

## Deployment
In the GitHub repository, go to Settings -> Pages -> Build and deployment -> Deploy from a branch -> main -> / (root), then Save. GitHub Pages activation and successful deployment are required before these URLs work.

## Usage
1. Open Projection on a TV / computer browser and keep it open. Note its 5-digit code.
2. Open Control on the mobile browser, enter that code and press Connect.
3. Alternatively enter the Control 5-digit code on the Projection page and press Connect.
4. Select the projection checkbox; search a Gurbani line using the BaniDB API, open a shabad and tap a line.
5. The slide persists in Projection browser's localStorage if the controller disconnects or is closed. Reopen/reconnect the Control page when needed.

## Limits and safety
- The HTTPS relay transports pairing, selection and settings independently of WebRTC. Both endpoints need internet access for this mode. Native Android Nearby / Cast remains available on supported hardware for offline in-room use. The Windows/browser data relay cannot work without a network path; a fully offline PC requires a local network service. Camera video continues to depend on direct/TURN WebRTC. The relay uses authenticated per-device leases, short-lived per-recipient queues and HTTPS; it is not a public broadcast. Five-digit pairing remains a trusted-device mechanism, not a confidential communications system.
- Five-digit codes can be guessed. This is a **trusted-device prototype**, not suitable as a publicly accessible service with confidential content or high-security authorization.
- Controller token stored on Projection persists to prevent an unrelated controller from replacing it. To switch owner, clear this site's Projection browser storage or use a future secure reset screen.
- BaniDB API is a third-party service, and may limit browser-origin requests (CORS), change schemas or be unavailable; search has not been verified in all browsers. Hindi/Punjabi translations and Hindi transliteration only display when the fetched data contains them; none are fabricated.
- Browsers must remain running for realtime updates; localStorage retains the last shown slide but does not synchronize it while browsers are fully closed.
- This version requires no Games Planet logo, QR payment, advertisements or live server deployment by the user.
- The older Node.js-based files are retained only for reference; use root `index.html` and root `projection.html` for GitHub Pages.
