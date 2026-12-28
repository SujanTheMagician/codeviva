export type Repo = { owner: string; name: string };

const OWNER = /^[a-z\d][a-z\d-]{0,38}$/i;
const NAME = /^[\w.-]{1,100}$/;

/** GitHub's own naming rules. Also stops odd values from changing the API address we call. */
export function isRepo({ owner, name }: Repo): boolean {
  return OWNER.test(owner) && NAME.test(name) && name !== "." && name !== "..";
}

/**
 * Turns "https://github.com/octocat/hello" into { owner: "octocat", name: "hello" }.
 * Returns null if the text is not a link to a GitHub repo.
 */
export function parseRepoUrl(input: string): Repo | null {
  const text = input.trim();
  let url: URL;
  try {
    // People often paste "github.com/owner/repo" without the https:// part.
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`);
  } catch {
    return null; // not a link at all
  }
  // Compare the whole hostname. Checking for "contains github.com" would accept github.com.evil.com.
  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") return null;

  const [owner, name] = url.pathname.split("/").filter(Boolean);
  if (!owner || !name) return null;
  const repo = { owner, name: name.replace(/\.git$/, "") };
  return isRepo(repo) ? repo : null;
}
