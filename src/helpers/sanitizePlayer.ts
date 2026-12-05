/** Bersihkan halaman pemutar pihak ketiga: buang iklan, popunder, dan tracker. */
export function sanitizePlayerHtml(html: string, origin: string, proxyBase: string): string {
  let out = html;

  // Base URL → host pemutar asli (aset & API relatif tetap ke sana).
  if (!out.includes("<base ")) {
    out = out.replace(/<head[^>]*>/i, (match) => `${match}<base href="${origin}/">`);
  }

  // Buang tracker analytics.
  out = out.replace(/<!--\s*Histats\.com START\s*-->[\s\S]*?<!--\s*Histats\.com END\s*-->/gi, "");

  // Buang script eksternal (iklan) yang bukan aset pemutar.
  out = out.replace(
    /<script\b[^>]*\bsrc=["']((?:\/\/|https?:\/\/)[^"']+)["'][^>]*>\s*<\/script>/gi,
    (match, src: string) => (origin && src.includes(origin.replace(/^https?:\/\//, "")) ? match : ""),
  );

  // Aset relatif → host pemutar asli.
  out = out
    .replace(/(src|href)="\/(assets|api)\//g, `$1="${origin}/$2/`)
    .replace(/(src|href)='\/(assets|api)\//g, `$1='${origin}/$2/`);

  // API pemutar (/api/pk, /api/view) → proxy kita (hindari CORS).
  out = out.replace(
    /fetch\(\s*(['"])\/api\/(pk|view)/g,
    (_match, q1: string, endpoint: string) => `fetch(${q1}${proxyBase}/${endpoint}`,
  );

  // Buang pemanggilan iklan sinkron awal.
  out = out.replace(/paintAds\(\{[\s\S]*?\}\s*\);/g, "");

  // Bersihkan elemen iklan sisa + pastikan noop di akhir.
  out = out.replace(
    /<\/body>/i,
    `<script>
      try {
        window.paintAds = function () {};
        window.armPopunder = function () {};
        window.renderAd = function () {};
        document.querySelectorAll('.ad-overlay,.ad-banner').forEach(function (n) { n.remove(); });
        window.open = function () { return null; };
      } catch (e) {}
    </script></body>`,
  );

  return out;
}
