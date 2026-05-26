/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // pdf-lib and bcryptjs are server-only; keep them external so they are not
  // pulled into the edge/client bundle graph.
  serverExternalPackages: ["pdf-lib", "@pdf-lib/fontkit", "bcryptjs"],
  // Ensure the Thai font files ship with the name-tag route on Vercel.
  outputFileTracingIncludes: {
    "/api/admin/registrations/[id]/nametag": ["./src/assets/fonts/**"],
  },
};

export default nextConfig;
