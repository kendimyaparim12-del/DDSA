Webhook proxy (recommended)

This small Express app accepts anonymous events from the client and forwards them to your Discord webhook.

Why use the proxy?
- Keeps the real webhook URL secret (do not expose in client-side code)
- Enables simple rate-limiting and request validation
- Prevents clients from sending arbitrary content directly to the webhook

Setup
1. Copy `.env.example` to `.env` and set `DISCORD_WEBHOOK_URL`.
2. Install dependencies and start:

```bash
npm install
npm start
```

Client changes
- Update the client to POST to `/report` instead of calling the webhook directly.
- The server will post only the provided `event` and `note` (no IPs or headers forwarded).

Security notes
- Keep `.env` out of version control.
- Consider running the proxy behind your host firewall or using HTTPS.
- For higher security, add authentication between client and server (signed token).

Exporting logs securely
 - To create an encrypted export of the `access-ips.log` file, set a strong password in the `EXPORT_PASS` environment variable and run:

```bash
EXPORT_PASS="your-password" npm run export-logs
```

 - This creates a timestamped `.gz.enc` file that contains a gzipped, AES-256-CBC encrypted archive of the log. Share the file and password over separate channels only with authorized parties.

Decrypting an export
 - To decrypt the archive on a machine that has Node.js, set the same `EXPORT_PASS` and run:

```bash
EXPORT_PASS="your-password" npm run decrypt-logs -- path/to/access-ips-*.gz.enc
```

 - The script will produce the decompressed plaintext log file.

Notes
 - The export scripts require Node.js and are included in the project as `export-logs.js` and `decrypt-logs.js`.
 - Never transmit the password in the same channel as the file.
