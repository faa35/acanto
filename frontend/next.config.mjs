/** @type {import('next').NextConfig} */
const nextConfig = {
  webpack(config) {
    // `import notes from "@/data/about-me.md"` gives the file's text (the chatbot's knowledge file)
    config.module.rules.push({ test: /\.md$/, type: "asset/source" });
    return config;
  },
};

export default nextConfig;
