import "server-only";
import { isCodeFile } from "./code-files";
import type { Repo } from "./parse-repo-url";

export type RepoFile = { path: string; size: number };

/** An error whose message is safe and useful to show to the student. */
export class GitHubError extends Error {}

const MAX_FILE_BYTES = 200_000;

async function get(url: string, headers: HeadersInit = {}) {
  let response: Response;
  try {
    // Reuse answers for 5 minutes: GitHub allows only 60 requests an hour without a token.
    response = await fetch(url, { headers, next: { revalidate: 300 }, signal: AbortSignal.timeout(15_000) });
  } catch {
    throw new GitHubError("Couldn't reach GitHub. Check your connection and try again.");
  }
  if (response.ok) return response;
  if (response.status === 404) throw new GitHubError("GitHub can't find that. Check the spelling, and that the repo is public.");
  if (response.status === 409) throw new GitHubError("This repo is empty.");
  if (response.status === 403 || response.status === 429) {
    throw new GitHubError("GitHub's hourly limit is used up. Try again later, or add a GITHUB_TOKEN to .env.local.");
  }
  throw new GitHubError("GitHub had a problem. Try again in a minute.");
}

/** Lists the code files in a repo's main branch that we can ask questions about. */
export async function listCodeFiles({ owner, name }: Repo): Promise<{ files: RepoFile[]; truncated: boolean }> {
  const token = process.env.GITHUB_TOKEN;
  const response = await get(`https://api.github.com/repos/${owner}/${name}/git/trees/HEAD?recursive=1`, {
    Accept: "application/vnd.github+json",
    ...(token && { Authorization: `Bearer ${token}` }),
  });
  const data: { truncated: boolean; tree: { path: string; type: string; size?: number }[] } = await response.json();
  const files = data.tree
    .filter((item) => item.type === "blob" && isCodeFile(item.path))
    .map((item) => ({ path: item.path, size: item.size ?? 0 }))
    .filter((file) => file.size > 0 && file.size <= MAX_FILE_BYTES);
  return { files, truncated: data.truncated };
}

/** Reads one file. This address serves public repos only and doesn't count towards the API limit. */
export async function readFile({ owner, name }: Repo, path: string): Promise<string> {
  const safePath = path.split("/").map(encodeURIComponent).join("/");
  const response = await get(`https://raw.githubusercontent.com/${owner}/${name}/HEAD/${safePath}`);
  const text = await response.text();
  if (text.length > MAX_FILE_BYTES) throw new GitHubError("That file is too big to quiz on.");
  return text;
}
