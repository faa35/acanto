// Markdown files are imported as plain text (see the webpack rule in next.config.mjs).
declare module "*.md" {
  const text: string;
  export default text;
}
