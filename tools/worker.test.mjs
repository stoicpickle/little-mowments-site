import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/worker.mjs';

test('HTTP and www permanently redirect to HTTPS apex, preserving path and query', async () => {
  for (const origin of ['http://littlemowments.com','http://www.littlemowments.com','https://www.littlemowments.com']) {
    const response = await worker.fetch(new Request(`${origin}/support?from=test&value=a%20b`), {});
    assert.equal(response.status, 301);
    assert.equal(response.headers.get('Location'), 'https://littlemowments.com/support?from=test&value=a%20b');
  }
});

test('other canonical and local requests pass through with headers and body intact', async () => {
  for (const origin of ['https://littlemowments.com', 'http://localhost:8788']) {
    const request = new Request(`${origin}/assets/hero-mowing.jpg`, {headers: {Range: 'bytes=0-1023'}});
    const original = new Response('partial media', {status: 206, headers: {'Content-Range': 'bytes 0-12/200'}});
    const response = await worker.fetch(request, {ASSETS: {fetch: received => {
      assert.equal(received, request);
      assert.equal(received.headers.get('Range'), 'bytes=0-1023');
      return original;
    }}});
    assert.equal(response, original);
    assert.equal(await response.text(), 'partial media');
  }
});

const clipUrl = 'https://littlemowments.com/assets/hero-mowing.mp4';
const clipEnv = { ASSETS: { fetch: request => new Response(request.method === 'HEAD' ? null : '0123456789', {
  headers: { 'Content-Type': 'video/mp4', ETag: '"clip-v1"' }
}) } };

for (const file of ['hero-1-1.mp4', 'hero-1-5.mp4']) {
  test(file + ' supports Safari range playback and keeps asset headers', async () => {
    const url = 'https://littlemowments.com/assets/' + file;
    const response = await worker.fetch(new Request(url, {headers: {Range: 'bytes=0-1'}}), clipEnv);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('Content-Range'), 'bytes 0-1/10');
    assert.equal(response.headers.get('Content-Length'), '2');
    assert.equal(response.headers.get('Content-Type'), 'video/mp4');
    assert.equal(response.headers.get('ETag'), '"clip-v1"');
    assert.equal(await response.text(), '01');
    const head = await worker.fetch(new Request(url, {method: 'HEAD'}), clipEnv);
    assert.equal(head.headers.get('Accept-Ranges'), 'bytes');
    assert.equal(await head.text(), '');
  });
}

test('video supports Safari probes, suffixes, open ranges and clamped ends', async () => {
  for (const [range, expected, contentRange] of [
    ['bytes=0-1', '01', 'bytes 0-1/10'],
    ['bytes=-3', '789', 'bytes 7-9/10'],
    ['bytes=7-', '789', 'bytes 7-9/10'],
    ['bytes=8-999', '89', 'bytes 8-9/10']
  ]) {
    const response = await worker.fetch(new Request(clipUrl, {headers: {Range: range}}), clipEnv);
    assert.equal(response.status, 206);
    assert.equal(response.headers.get('Content-Range'), contentRange);
    assert.equal(response.headers.get('Content-Length'), String(expected.length));
    assert.equal(await response.text(), expected);
  }
});

test('video rejects unsatisfiable ranges and ignores stale If-Range or multiple ranges', async () => {
  for (const range of ['bytes=99-', 'bytes=8-2', 'bytes=-0']) {
    const response = await worker.fetch(new Request(clipUrl, {headers: {Range: range}}), clipEnv);
    assert.equal(response.status, 416);
    assert.equal(response.headers.get('Content-Range'), 'bytes */10');
  }
  for (const headers of [{Range: 'bytes=0-1', 'If-Range': '"old"'}, {Range: 'bytes=0-1,4-5'}]) {
    const response = await worker.fetch(new Request(clipUrl, {headers}), clipEnv);
    assert.equal(response.status, 200);
    assert.equal(await response.text(), '0123456789');
  }
  const head = await worker.fetch(new Request(clipUrl, {method: 'HEAD'}), clipEnv);
  assert.equal(head.headers.get('Accept-Ranges'), 'bytes');
  assert.equal(await head.text(), '');
});


test('video range buffering is bounded when the asset has no length header', async () => {
  const oversized = { ASSETS: { fetch: () => new Response(new Uint8Array(4 * 1024 * 1024 + 1)) } };
  const response = await worker.fetch(new Request(clipUrl, {headers: {Range: 'bytes=0-1'}}), oversized);
  assert.equal(response.status, 503);
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('soundtrack supports seeking without changing audio type', async () => {
  const url = 'https://littlemowments.com/assets/spring-showers-preview.mp3';
  const env = { ASSETS: { fetch: () => new Response('0123456789', { headers: { 'Content-Type': 'audio/mpeg' } }) } };
  const response = await worker.fetch(new Request(url, { headers: { Range: 'bytes=3-5' } }), env);
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 3-5/10');
  assert.equal(response.headers.get('Content-Type'), 'audio/mpeg');
  assert.equal(await response.text(), '345');
});
