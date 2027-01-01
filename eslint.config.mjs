import obsidian from "eslint-plugin-obsidianmd";
export default [
  { ignores: ["main.js", "dist/**", "**/*.mjs"] },
  ...obsidian.configs.recommended,
  {
    files: ["src/**/*.ts"],
    languageOptions: { parserOptions: { projectService: true } },
  },
];
