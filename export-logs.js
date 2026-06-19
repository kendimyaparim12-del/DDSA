const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');

const LOG_FILE = 'access-ips.log';
const PASS = process.env.EXPORT_PASS;
if(!PASS){
  console.error('ERROR: set EXPORT_PASS environment variable before running this script.');
  console.error('Example: EXPORT_PASS="yourpassword" node export-logs.js');
  process.exit(1);
}

if(!fs.existsSync(LOG_FILE)){
  console.error('ERROR: no log file found:', LOG_FILE);
  process.exit(1);
}

const outName = `access-ips-${Date.now()}.gz.enc`;
const key = crypto.scryptSync(PASS, 'export-salt', 32);
const iv = crypto.randomBytes(16);

const inp = fs.createReadStream(LOG_FILE);
const gzip = zlib.createGzip();
const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
const out = fs.createWriteStream(outName);

out.write(iv); // prepend IV so we can decrypt later
inp.pipe(gzip).pipe(cipher).pipe(out).on('finish', ()=>{
  console.log('Export complete:', outName);
  console.log('Share the file and the password over separate channels.');
});
