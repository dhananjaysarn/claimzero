# ClaimMadad
React + Supabase, with a small Express news server. Needs Node 20+.

    npm install && npm run dev

Test: `npm test`

## Deploy
1. Vercel: import this folder (settings are in vercel.json).
2. Render (news only): build `npm install --omit=dev`, start `npm start`, NODE_ENV=production. Update the URL in vercel.json if it differs.
3. Supabase > Authentication > URL Configuration: set Site URL to your Vercel address, add http://localhost:5173 to redirect URLs.
4. Supabase > Authentication > SMTP: add your own email provider, or strangers will not receive sign-up emails.
