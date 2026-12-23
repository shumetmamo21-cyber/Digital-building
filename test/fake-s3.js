// A small storage that speaks S3. It works out each signature by itself, so a wrongly signed request is refused as the real ones do.
import crypto from 'node:crypto';
import http from 'node:http';

const sha = (b) => crypto.createHash('sha256').update(b).digest('hex'), mac = (k, s) => crypto.createHmac('sha256', k).update(s).digest();
export async function fakeS3({ keyId = 'AKIDTEST', secretKey = 'secret/key+1', bucket = 'my-backups', region = 'auto' } = {}) {
  const w = { files: new Map(), calls: [], broken: null, pageSize: 3 };
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = Buffer.concat(chunks), url = new URL(req.url, 'http://x'), end = (status, out = '') => { res.writeHead(status); res.end(out); }, bad = (status, code) => end(status, `<Error><Code>${code}</Code></Error>`);
      w.calls.push(`${req.method} ${url.pathname}`);
      const no = w.broken?.(req.method, url.pathname);
      if (no) return bad(no, 'InternalError');
      const h = req.headers, m = /^AWS4-HMAC-SHA256 Credential=([^/]+)\/(\d{8})\/([^/]+)\/s3\/aws4_request, SignedHeaders=([^,]+), Signature=(\w{64})$/.exec(h.authorization || '');
      if (!m || m[1] !== keyId || m[3] !== region || h['x-amz-date'].slice(0, 8) !== m[2]) return bad(403, 'InvalidAccessKeyId');
      if (h['x-amz-content-sha256'] !== sha(body)) return bad(400, 'XAmzContentSHA256Mismatch');
      const query = url.search.slice(1).split('&').filter(Boolean).sort().join('&');
      const canonical = [req.method, url.pathname, query, ...m[4].split(';').map((n) => `${n}:${h[n]}`), '', m[4], sha(body)].join('\n');
      const key = ['s3', 'aws4_request'].reduce(mac, mac(mac(`AWS4${secretKey}`, m[2]), region));
      if (mac(key, ['AWS4-HMAC-SHA256', h['x-amz-date'], `${m[2]}/${region}/s3/aws4_request`, sha(canonical)].join('\n')).toString('hex') !== m[5]) return bad(403, 'SignatureDoesNotMatch');
      const [, b, ...rest] = url.pathname.split('/'), name = decodeURIComponent(rest.join('/'));
      if (b !== bucket) return bad(404, 'NoSuchBucket');
      if (req.method === 'PUT') { w.files.set(name, body); return end(200); }
      if (req.method === 'DELETE') { w.files.delete(name); return end(204); }
      if (name) return w.files.has(name) ? end(200, w.files.get(name)) : bad(404, 'NoSuchKey');
      // Lists come in small pages, so following them is tested too.
      const all = [...w.files.keys()].filter((k) => k.startsWith(url.searchParams.get('prefix'))).sort(), from = Number(url.searchParams.get('continuation-token')?.replace('t+', '') || 0), more = from + w.pageSize < all.length;
      return end(200, `<ListBucketResult><IsTruncated>${more}</IsTruncated>${more ? `<NextContinuationToken>t+${from + w.pageSize}</NextContinuationToken>` : ''}${all.slice(from, from + w.pageSize).map((k) => `<Contents><Key>${k}</Key></Contents>`).join('')}</ListBucketResult>`);
    });
  });
  await new Promise((r) => { server.listen(0, '127.0.0.1', r); });
  w.form = { endpoint: `http://127.0.0.1:${server.address().port}`, region, bucket, keyId, secretKey };
  w.close = () => new Promise((r) => { server.closeAllConnections(); server.close(r); });
  return w;
}
