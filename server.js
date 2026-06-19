const express = require('express');
const axios = require('axios');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const fs = require('fs');
require('dotenv').config();

const app = express();
app.use(helmet());
app.use(express.json());

// IP logging middleware: appends timestamp, IP, method and URL to access-ips.log
// WARNING: access-ips.log may contain personal data. Keep it private and do not commit to version control.
app.use((req, res, next) => {
  try{
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (forwarded && String(forwarded).split(',').shift().trim()) || req.socket.remoteAddress || '';
    const line = `${new Date().toISOString()} ${ip} ${req.method} ${req.originalUrl}\n`;
    fs.appendFile('access-ips.log', line, { encoding: 'utf8' }, (err) => { if(err) console.error('failed to write access-ips.log', err); });
  }catch(e){ console.error('ip log error', e); }
  next();
});

const limiter = rateLimit({ windowMs: 60 * 1000, max: 30 });
app.use(limiter);

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

app.post('/report', async (req, res) => {
  if (!WEBHOOK_URL) return res.status(500).json({ error: 'webhook not configured' });
  const { event, note } = req.body || {};
  if (!event) return res.status(400).json({ error: 'event required' });

  // Build an anonymous payload — do NOT include IP, UA, referrer or other PII
  const payload = {
    content: `Event: ${event}\nTime: ${new Date().toISOString()}${note ? '\nNote: ' + String(note) : ''}`
  };

  try {
    await axios.post(WEBHOOK_URL, payload, { timeout: 5000 });
    res.json({ ok: true });
  } catch (err) {
    console.error('forward error', err && err.message);
    res.status(502).json({ error: 'failed to forward' });
  }
});

// Generate an anonymous summary from access-ips.log and send to webhook
async function generateAndSendSummary(respond=false){
  if(!WEBHOOK_URL) {
    if(respond) return { error: 'webhook not configured' };
    return;
  }
  const logFile = 'access-ips.log';
  let text = '';
  try{
    if(!fs.existsSync(logFile)){
      text = 'No log file found.';
    } else {
      const data = fs.readFileSync(logFile, 'utf8');
      const lines = data.split('\n').filter(Boolean);
      const totalRequests = lines.length;
      const ips = new Set();
      const endpoints = {};
      const now = Date.now();
      let last24 = 0;
      lines.forEach(l=>{
        // expected format: ISOts IP METHOD URL
        const parts = l.split(' ');
        const ts = parts[0];
        const ip = parts[1];
        const method = parts[2];
        const url = parts.slice(3).join(' ');
        ips.add(ip);
        endpoints[url] = (endpoints[url]||0)+1;
        const t = Date.parse(ts);
        if(!isNaN(t) && (now - t) <= 24*60*60*1000) last24++;
      });
      const uniqueIPs = ips.size;
      // top endpoints
      const top = Object.entries(endpoints).sort((a,b)=>b[1]-a[1]).slice(0,5).map(e=>`${e[0]} (${e[1]})`).join('\n');
      text = `Anonim Özet:\nTotal requests: ${totalRequests}\nUnique IPs: ${uniqueIPs}\nRequests (last 24h): ${last24}\nTop endpoints:\n${top}`;
    }
    // send to discord
    await axios.post(WEBHOOK_URL, { content: text }, { timeout: 5000 });
    if(respond) return { ok:true, message: 'summary sent' };
  }catch(err){
    console.error('summary error', err && err.message);
    if(respond) return { error: 'failed' };
  }
}

app.post('/summary', async (req, res) => {
  const result = await generateAndSendSummary(true);
  if(result && result.ok) res.json(result); else res.status(500).json(result || { error: 'unknown' });
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Webhook proxy listening on ${port}`));
