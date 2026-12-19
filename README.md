# Hoover It! (hoover-it.vercel.app)

Craig and Ruaridh's 3D school hoover game, plus its moderated leaderboard.

- The game is plain static files (index.html, bagsort/, js/, models/, sounds/, ...), built from the project's game source by build.sh (self-hosted three.js and font, no outside CDNs, so it runs on school Chromebooks).
- api/scores.js leaderboard, api/admin.js + admin.html moderation (/admin), filter.js rude-name filter (client and server).
- Leaderboard data: Upstash Redis via the Vercel Marketplace (env KV_REST_API_URL / KV_REST_API_TOKEN). Admin password: env ADMIN_KEY.
- Every push to main deploys to production.
