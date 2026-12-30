# Deploy the frontend on Vercel and the JSON API on Railway

The JSON files must live on Railway's persistent volume. Vercel's filesystem is temporary, so configure the public pages to call the Railway API directly.

## Deployment steps

1. Create a Railway service from this repository, using the project root and `npm start` (or `node index.js`) as the start command. Railway supplies `PORT`.
2. Add a Railway Volume mounted at `/app/data`. Keep the service working directory at `/app` so `data/products.json`, `orders.json`, `subscribers.json`, `messages.json`, and `uploads/` use that volume.
3. Set Railway's `FRONTEND_ORIGIN` to the Vercel origin, for example `https://your-site.vercel.app`. Multiple origins can be comma-separated. Add the other backend environment variables the service needs, then deploy and copy its public HTTPS URL.
4. In every `public/*.html` file, set the `window.__API_BASE__` fallback immediately before `/js/config.js` to the Railway URL, without a trailing slash. For example: `<script>window.__API_BASE__ = window.__API_BASE__ || "https://your-service.up.railway.app";</script>`.
5. Deploy the project on Vercel with the repository root as the project root. The HTML, CSS, JS, and image files in `public/` are served as the frontend; the API-base setting sends API requests to Railway.
6. Verify the frontend loads products, submit a test order, open `/track.html?code=IGB-XXXXXX` with the returned code, and restart the Railway service to confirm that order tracking still finds the saved order.

Admin uploads are also stored under `data/uploads/`, so they persist when the Railway volume is mounted at `/app/data`.
