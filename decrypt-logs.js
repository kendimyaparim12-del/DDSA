const fs = require('fs');
const zlib = require('zlib');
const crypto = require('crypto');

const IN_FILE = process.argv[2];
const PASS = process.env.EXPORT_PASS;
if(!IN_FILE){
  console.error('Usage: EXPORT_PASS="password" node decrypt-logs.js <file.gz.enc>');
  process.exit(1);
}
if(!PASS){
  console.error('ERROR: set EXPORT_PASS environment variable before running this script.');
  process.exit(1);
}
if(!fs.existsSync(IN_FILE)){
  console.error('ERROR: input file not found:', IN_FILE);
  process.exit(1);
}

const outName = IN_FILE.replace(/\.gz\.enc$/, '') || 'access-ips.log.decrypted';
const raw = fs.createReadStream(IN_FILE);

// read first 16 bytes (IV)
const ivBuf = Buffer.alloc(16);
let readBytes = 0;

raw.on('readable', () => {
  let chunk;
  while((chunk = raw.read()) !== null){
    // buffer enough to extract iv
    if(readBytes < 16){
      const need = Math.min(16 - readBytes, chunk.length);
      chunk.copy(ivBuf, readBytes, 0, need);
      readBytes += need;
      if(need < chunk.length){
        // put remainder back into stream pipeline by creating a new stream from remainder
        const remainder = chunk.slice(need);
        proceed(remainder);
        raw.removeAllListeners('readable');
        return;
      }
    } else {
      proceed(chunk);
      raw.removeAllListeners('readable');
      return;
    }
  }
});

function proceed(firstChunk){
  const key = crypto.scryptSync(PASS, 'export-salt', 32);
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, ivBuf);
  const gunzip = zlib.createGunzip();
  const out = fs.createWriteStream(outName);

  // create a passthrough stream: first push the leftover chunk, then pipe the rest
  const { PassThrough } = require('stream');
  const pass = new PassThrough();
  pass.write(firstChunk);
  raw.pipe(pass);

  pass.pipe(decipher).pipe(gunzip).pipe(out).on('finish', ()=>{
    console.log('Decryption complete:', outName);
  }).on('error', (e)=>{ console.error('Decryption error', e); });
}
