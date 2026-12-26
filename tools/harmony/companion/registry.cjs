// A read-only loopback registry for the consumer tests. Only serves explicitly packed files.
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

function registryEntry(dir){
  const records=JSON.parse(fs.readFileSync(path.join(dir,'registry.json'),'utf8'));
  const entries=Object.values(records).filter(row=>row.manifest.harmony?.alias==='expo');
  if(entries.length!==1)throw Error('Expected exactly one Harmony SDK entry');
  return entries[0];
}
function registry(dir, prefix = '/') {
  const packages = JSON.parse(fs.readFileSync(path.join(dir, 'registry.json'), 'utf8'));
  const files = new Set(Object.values(packages).map((item) => item.file));
  const server = http.createServer((req, res) => {
    let name;
    try {
      if (!req.url.startsWith(prefix)) return res.writeHead(404).end();
      name = decodeURIComponent(req.url.split('?')[0].slice(prefix.length));
    } catch {
      return res.writeHead(400).end();
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') return res.writeHead(405).end();
    if (files.has(name) && path.basename(name) === name) {
      const file = path.join(dir, name);
      res.writeHead(200, {
        'content-length': fs.statSync(file).size,
        'content-type': 'application/octet-stream',
      });
      return fs
        .createReadStream(file)
        .on('error', () => res.destroy())
        .pipe(res);
    }
    if (!Object.hasOwn(packages, name)) return res.writeHead(404).end();
    const { manifest, file, integrity } = packages[name];
    const tarball = 'http://127.0.0.1:' + server.address().port + prefix + file;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        name,
        'dist-tags': { latest: manifest.version },
        versions: {
          [manifest.version]: { ...manifest, dist: { tarball, integrity } },
        },
      })
    );
  });
  return server;
}
module.exports = { registry,registryEntry };
if (require.main === module) {
  const server = registry(process.argv[2]);
  server.listen(Number(process.argv[3] || 0), '127.0.0.1', () =>
    console.log(registryEntry(process.argv[2]).manifest.name.split('/')[0]+':registry=http://127.0.0.1:' + server.address().port + '/')
  );
}
