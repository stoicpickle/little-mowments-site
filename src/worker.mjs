// Static Assets currently ignores byte ranges. Safari needs them for MP4s.
// Keep buffering bounded to these small, build-validated clips (max 4 MiB each).
async function mediaWithRanges(request, env) {
  const response = await env.ASSETS.fetch(request);
  if (response.status !== 200 || !['GET', 'HEAD'].includes(request.method)) return response;
  const headers = new Headers(response.headers);
  headers.set('Accept-Ranges', 'bytes');
  const full = () => new Response(response.body, { status: 200, headers });
  const range = request.headers.get('Range');
  if (!range || request.method === 'HEAD') return full();
  const validator = request.headers.get('If-Range');
  if (validator && validator !== headers.get('ETag') && validator !== headers.get('Last-Modified')) return full();
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  // Ignore unsupported/malformed/multiple ranges as HTTP permits.
  if (!match || (!match[1] && !match[2])) return full();
  // The binding omits Content-Length; derive it from a bounded read.
  const chunks = [];
  let size = 0;
  const reader = response.body?.getReader();
  if (!reader) return full();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > 4 * 1024 * 1024) {
      await reader.cancel();
      return new Response('Media unavailable', { status: 503, headers: { 'Cache-Control': 'no-store' } });
    }
    chunks.push(value);
  }
  const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
  const end = match[1] && match[2] ? Math.min(Number(match[2]), size - 1) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start >= size || end < start) {
    headers.set('Content-Range', `bytes */${size}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  headers.set('Content-Range', `bytes ${start}-${end}/${size}`);
  headers.set('Content-Length', String(end - start + 1));
  return new Response(bytes.slice(start, end + 1), { status: 206, headers });
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const isProduction = ['littlemowments.com', 'www.littlemowments.com'].includes(url.hostname);
    if (isProduction && (url.hostname.startsWith('www.') || url.protocol !== 'https:')) {
      url.hostname = 'littlemowments.com';
      url.protocol = 'https:';
      url.port = '';
      return Response.redirect(url.href, 301);
    }
    if (['/assets/hero-mowing.mp4', '/assets/hero-1-1.mp4', '/assets/hero-1-5.mp4', '/assets/spring-showers-preview.mp3'].includes(url.pathname)) return mediaWithRanges(request, env);
    // Other content remains streamed directly by the asset binding.
    return env.ASSETS.fetch(request);
  }
};
