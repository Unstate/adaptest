/** @type {import('next').NextConfig} */
const nextConfig = (phase) => ({
  distDir: phase === "phase-development-server" ? ".next-dev" : ".next-build",
  serverExternalPackages: ["pdfkit"],
});

export default nextConfig;
