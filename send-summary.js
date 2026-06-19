const fs = require('fs');
const axios = require('axios');
require('dotenv').config();

const WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;
if(!WEBHOOK_URL){
  console.error('DISCORD_WEBHOOK_URL not configured in .env');
  process.exit(1);
}

const logFile = 'access-ips.log';
if(!fs.existsSync(logFile)){
  console.error('No log file found:', logFile);
  process.exit(1);
}

try{
  const data = fs.readFileSync(logFile,'utf8');
  const lines = data.split('\n').filter(Boolean);
  const totalRequests = lines.length;
  const ips = new Set();
  const endpoints = {};
  const now = Date.now();
  let last24 = 0;
  lines.forEach(l=>{
    const parts = l.split(' ');
    const ts = parts[0];
    const ip = parts[1];
    const url = parts.slice(3).join(' ');
    ips.add(ip);
    endpoints[url] = (endpoints[url]||0)+1;
    const t = Date.parse(ts);
    if(!isNaN(t) && (now - t) <= 24*60*60*1000) last24++;
  });
  const uniqueIPs = ips.size;
  const top = Object.entries(endpoints).sort((a,b)=>b[1]-a[1]).slice(0,5).map(e=>`${e[0]} (${e[1]})`).join('\n');
  const text = `Anonim Özet:\nTotal requests: ${totalRequests}\nUnique IPs: ${uniqueIPs}\nRequests (last 24h): ${last24}\nTop endpoints:\n${top}`;
  axios.post(WEBHOOK_URL, { content: text }, { timeout: 5000 }).then(()=>{
    console.log('Summary sent to Discord.');
  }).catch(e=>{
    console.error('Failed to send to Discord:', e && e.message);
  });
}catch(e){
  console.error('Error generating summary:', e);
}
