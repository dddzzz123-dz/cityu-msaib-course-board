/** @type {import('next').NextConfig} */
const pagesBasePath = process.env.PAGES_BASE_PATH || "";
const nextConfig = process.env.GITHUB_PAGES === "true"
  ? {
      output: "export",
      trailingSlash: true,
      basePath: pagesBasePath,
      assetPrefix: pagesBasePath,
    }
  : {};

export default nextConfig;
