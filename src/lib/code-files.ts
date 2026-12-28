export type Language = "js" | "jsx" | "ts" | "tsx" | "python";

const LANGUAGES: Record<string, Language> = {
  js: "jsx", // many projects keep JSX in .js files, and jsx reads plain JS too
  mjs: "js",
  cjs: "js",
  jsx: "jsx",
  ts: "ts",
  mts: "ts",
  tsx: "tsx",
  py: "python",
};

// Code the student didn't write, or that makes poor questions.
const SKIP_FOLDERS = /(^|\/)(node_modules|dist|build|out|vendor|coverage|migrations|__tests__|tests?|\.[^/]+)\//;
const SKIP_FILES = /(\.min\.js|\.d\.ts|\.(test|spec|config)\.\w+)$/;

export function languageOf(path: string): Language | null {
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return Object.hasOwn(LANGUAGES, extension) ? LANGUAGES[extension] : null;
}

export function isCodeFile(path: string): boolean {
  if (path.split("/").includes("..")) return false;
  return languageOf(path) !== null && !SKIP_FOLDERS.test(path) && !SKIP_FILES.test(path);
}
