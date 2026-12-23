import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Kontener albo serwer Node: jeden katalog z serwerem i zależnościami (ADR-0096)
  output: "standalone",
  poweredByHeader: false,
  // Znaczek trybu deweloperskiego w prawym dolnym rogu, żeby nie zasłaniał przycisku zwijania paska bocznego
  devIndicators: { position: "bottom-right" },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Core sprawdza nagłówek `Origin` formularza wejścia w tryb wsparcia; `no-referrer` by go wyzerowało
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
