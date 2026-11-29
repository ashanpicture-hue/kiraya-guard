const withNextIntl = require("next-intl/plugin")("./lib/i18n.ts");

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["next-intl"],
};

module.exports = withNextIntl(nextConfig);
