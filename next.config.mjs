/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Local .mp4 assets in /public can be large — raise the dev body-size limits
  // for any future server actions and keep static file serving unrestricted.
  experimental: {
    largePageDataBytes: 256 * 1000,
  },
};

export default nextConfig;
