import { ActiveDocument } from "../types";

export const SAMPLE_HTML_DOCUMENT = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Transformasi Fourier dan Persamaan Difusi</title>
  <script>
  window.MathJax = { tex: { inlineMath: [['\\\\(','\\\\)']], displayMath: [['\\\\[','\\\\]']] } };
  </script>
  <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
  <style>
    :root {
      color-scheme: light;
    }
    body {
      font-family: Georgia, "Times New Roman", serif;
      line-height: 1.72;
      color: #111827;
      background-color: #ffffff;
      margin: 0;
      padding: 2.25rem 1.25rem;
    }
    article {
      max-width: 760px;
      margin: 0 auto;
    }
    header {
      border-bottom: 1px solid #d1d5db;
      padding-bottom: 1rem;
      margin-bottom: 2rem;
    }
    h1 {
      font-size: 1.85rem;
      line-height: 1.25;
      margin: 0 0 0.4rem 0;
      color: #0f172a;
    }
    h2 {
      font-size: 1.3rem;
      margin-top: 2rem;
      margin-bottom: 0.6rem;
      color: #0f172a;
    }
    p {
      margin: 0 0 1rem 0;
      text-align: justify;
    }
    .subtitle {
      color: #475569;
      font-size: 0.95rem;
      margin: 0;
    }
    table.data-table {
      width: 100%;
      border-collapse: collapse;
      margin: 1.5rem 0;
      font-size: 0.94rem;
    }
    table.data-table th,
    table.data-table td {
      border: 1px solid #cbd5e1;
      padding: 0.6rem 0.75rem;
      text-align: left;
    }
    table.data-table thead th {
      background-color: #f1f5f9;
      font-weight: 600;
    }
    figure {
      margin: 1.75rem 0;
      text-align: center;
    }
    figure img,
    figure svg {
      max-width: 100%;
      height: auto;
      display: block;
      margin: 0 auto;
      border: 1px solid #e2e8f0;
      background-color: #ffffff;
      border-radius: 6px;
    }
    figcaption {
      font-size: 0.88rem;
      color: #475569;
      margin-top: 0.5rem;
    }
    code, pre {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.88rem;
      background-color: #f1f5f9;
    }
    code {
      padding: 0.1rem 0.3rem;
      border-radius: 3px;
    }
  </style>
</head>
<body>
  <article>
    <header>
      <h1>Transformasi Fourier dan Persamaan Difusi Satu Dimensi</h1>
      <p class="subtitle">Catatan Kuliah Analisis Terapan · Modul 4</p>
    </header>

    <section id="definisi">
      <h2>1. Definisi Transformasi Fourier</h2>
      <p>
        Misalkan fungsi \( f \in L^1(\mathbb{R}) \) bernilai kompleks dan terintegralkan mutlak pada seluruh garis real. Transformasi Fourier \(\mathcal{F}\{f\}\) didefinisikan untuk setiap frekuensi sudut \(\omega \in \mathbb{R}\) sebagai:
      </p>
      \[
      \hat{f}(\omega) = \mathcal{F}\{f\}(\omega) = \int_{-\infty}^{\infty} f(x)\, e^{-i\omega x}\,\mathrm{d}x \tag{1}
      \]
      <!-- UNCERTAIN: halaman 1, konvensi faktor normalisasi 1/sqrt(2*pi) pada catatan tepi kanan kurang tajam -->
      <p>
        Apabila \(\hat{f}\) juga termasuk dalam \(L^1(\mathbb{R})\), maka transformasi baliknya dinyatakan oleh:
      </p>
      \[
      \begin{align}
      f(x) &= \frac{1}{2\pi} \int_{-\infty}^{\infty} \hat{f}(\omega)\, e^{i\omega x}\,\mathrm{d}\omega \\
      \frac{\mathrm{d}^n f}{\mathrm{d}x^n} &= \mathcal{F}^{-1}\!\left\{(i\omega)^n \hat{f}(\omega)\right\} \tag{2}
      \end{align}
      \]
    </section>

    <section id="difusi">
      <h2>2. Penyelesaian Persamaan Difusi</h2>
      <p>
        Pertimbangkan persamaan panas satu dimensi dengan konstanta difusivitas \(\alpha &gt; 0\) untuk \(x \in \mathbb{R}\) dan \(t &gt; 0\):
      </p>
      \[
      \frac{\partial u}{\partial t} = \alpha \frac{\partial^2 u}{\partial x^2}, \qquad u(x,0) = g(x) \tag{3}
      \]
      <p>
        Sistem diskritisasi beda hingga orde dua menggunakan matriks tridiagonal \(\mathbf{A} \in \mathbb{R}^{3 \times 3}\) dapat dituliskan sebagai:
      </p>
      \[
      \mathbf{A} = \begin{pmatrix}
      -2 &amp; 1 &amp; 0 \\
      1 &amp; -2 &amp; 1 \\
      0 &amp; 1 &amp; -2
      \end{pmatrix}
      \]

      <figure>
        <svg viewBox="0 0 600 280" width="100%" style="max-width: 580px;" role="img" aria-label="Profil distribusi suhu u(x,t) pada t = 0,1, t = 0,5, dan t = 1,0">
          <!-- Grid lines -->
          <g stroke="#e2e8f0" stroke-width="1" stroke-dasharray="3,3">
            <line x1="64" y1="40" x2="560" y2="40" />
            <line x1="64" y1="90" x2="560" y2="90" />
            <line x1="64" y1="140" x2="560" y2="140" />
            <line x1="64" y1="190" x2="560" y2="190" />
            <line x1="188" y1="30" x2="188" y2="230" />
            <line x1="312" y1="30" x2="312" y2="230" />
            <line x1="436" y1="30" x2="436" y2="230" />
          </g>

          <!-- Axes -->
          <g stroke="#334155" stroke-width="1.5">
            <line x1="64" y1="230" x2="566" y2="230" />
            <line x1="64" y1="230" x2="64" y2="24" />
            <!-- Axis arrowheads -->
            <polygon points="566,226 574,230 566,234" fill="#334155" stroke="none" />
            <polygon points="60,24 64,16 68,24" fill="#334155" stroke="none" />
          </g>

          <!-- Axis labels -->
          <g font-family="system-ui, sans-serif" font-size="11.5" fill="#475569">
            <text x="54" y="234" text-anchor="end">0</text>
            <text x="54" y="194" text-anchor="end">0,25</text>
            <text x="54" y="144" text-anchor="end">0,50</text>
            <text x="54" y="94" text-anchor="end">0,75</text>
            <text x="54" y="44" text-anchor="end">1,00</text>

            <text x="64" y="248" text-anchor="middle">-4</text>
            <text x="188" y="248" text-anchor="middle">-2</text>
            <text x="312" y="248" text-anchor="middle">0</text>
            <text x="436" y="248" text-anchor="middle">2</text>
            <text x="560" y="248" text-anchor="middle">4</text>

            <text x="312" y="269" text-anchor="middle" font-style="italic" fill="#0f172a">x</text>
            <text x="20" y="128" text-anchor="middle" transform="rotate(-90 20 128)" font-style="italic" fill="#0f172a">u(x, t)</text>
          </g>

          <!-- Curve t = 0.1 (sharp peak) -->
          <path d="M 64 230 L 188 230 C 232 230, 260 226, 274 185 C 288 142, 298 44, 312 44 C 326 44, 336 142, 350 185 C 364 226, 392 230, 436 230 L 560 230" fill="none" stroke="#1d4ed8" stroke-width="2.4" stroke-linejoin="round" />

          <!-- Curve t = 0.5 (medium Gaussian) -->
          <path d="M 64 230 L 126 229 C 180 226, 224 202, 256 162 C 278 134, 295 112, 312 112 C 329 112, 346 134, 368 162 C 400 202, 444 226, 498 229 L 560 230" fill="none" stroke="#0f766e" stroke-width="2.2" stroke-dasharray="6,3" stroke-linejoin="round" />

          <!-- Curve t = 1.0 (wide flat Gaussian) -->
          <path d="M 64 227 C 130 223, 190 206, 236 184 C 266 170, 290 160, 312 160 C 334 160, 358 170, 388 184 C 434 206, 494 223, 560 227" fill="none" stroke="#b45309" stroke-width="2.2" stroke-dasharray="2,3" stroke-linecap="round" />

          <!-- Legend -->
          <g transform="translate(420, 38)" font-family="system-ui, sans-serif" font-size="11.5" fill="#1e293b">
            <rect x="0" y="0" width="132" height="64" rx="4" fill="#f8fafc" stroke="#e2e8f0" stroke-width="1" />
            <line x1="12" y1="16" x2="36" y2="16" stroke="#1d4ed8" stroke-width="2.4" />
            <text x="44" y="20">t = 0,1</text>
            <line x1="12" y1="34" x2="36" y2="34" stroke="#0f766e" stroke-width="2.2" stroke-dasharray="6,3" />
            <text x="44" y="38">t = 0,5</text>
            <line x1="12" y1="52" x2="36" y2="52" stroke="#b45309" stroke-width="2.2" stroke-dasharray="2,3" />
            <text x="44" y="56">t = 1,0</text>
          </g>
        </svg>
        <figcaption>Gambar 1. Evolusi distribusi suhu \(u(x,t)\) terhadap posisi \(x\) untuk tiga nilai waktu berbeda (digambar ulang sebagai vektor SVG).</figcaption>
      </figure>
    </section>

    <section id="ringkasan-sifat">
      <h2>3. Ringkasan Sifat Operasional</h2>
      <table class="data-table">
        <thead>
          <tr>
            <th>Sifat</th>
            <th>Domain Spasial \(f(x)\)</th>
            <th>Domain Frekuensi \(\hat{f}(\omega)\)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Linearitas</td>
            <td>\(a f(x) + b g(x)\)</td>
            <td>\(a \hat{f}(\omega) + b \hat{g}(\omega)\)</td>
          </tr>
          <tr>
            <td>Pergeseran</td>
            <td>\(f(x - x_0)\)</td>
            <td>\(e^{-i\omega x_0} \hat{f}(\omega)\)</td>
          </tr>
          <tr>
            <td>Turunan</td>
            <td>\(f'(x)\)</td>
            <td>\(i\omega \hat{f}(\omega)\)</td>
          </tr>
          <tr>
            <td>Konvolusi</td>
            <td>\((f * g)(x)\)</td>
            <td>\(\hat{f}(\omega)\,\hat{g}(\omega)\)</td>
          </tr>
        </tbody>
      </table>
      <p>
        Untuk verifikasi numerik cepat, implementasi FFT dapat dijalankan melalui perintah <code>fft(signal, N)</code> pada lingkungan komputasi ilmiah standar.
      </p>
    </section>
  </article>
</body>
</html>`;

export function createSampleDocument(): ActiveDocument {
  return {
    id: "sample-fourier-difusi",
    fileName: "contoh-transformasi-fourier.pdf",
    title: "Transformasi Fourier dan Persamaan Difusi Satu Dimensi",
    summary:
      "Contoh dokumen akademik bawaan yang mendemonstrasikan HTML5 semantik, MathJax v3, align, tag nomor, matriks, tabel, placeholder gambar, dan penanda UNCERTAIN.",
    fileSizeBytes: 248320,
    pageCount: 2,
    convertedAt: new Date().toISOString(),
    isSample: true,
    status: "ready",
    unreadablePages: [],
    html: SAMPLE_HTML_DOCUMENT,
    originalHtml: SAMPLE_HTML_DOCUMENT,
    patches: [],
  };
}

export const MATHJAX_SNIPPET = `<script>
window.MathJax = { tex: { inlineMath: [['\\\\(','\\\\)']], displayMath: [['\\\\[','\\\\]']] } };
</script>
<script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>`;
