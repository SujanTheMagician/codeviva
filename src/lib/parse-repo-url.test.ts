import { describe, expect, test } from "vitest";
import { parseRepoUrl } from "./parse-repo-url";

const repo = { owner: "octocat", name: "hello" };

describe("a normal link", () => {
  test("finds the owner and name", () => {
    expect(parseRepoUrl("https://github.com/octocat/hello")).toEqual(repo);
  });
});

describe("messy links people really paste", () => {
  test.each([
    ["spaces around it", "  https://github.com/octocat/hello  "],
    ["a slash at the end", "https://github.com/octocat/hello/"],
    ["a clone link", "https://github.com/octocat/hello.git"],
    ["a link to a file inside the repo", "https://github.com/octocat/hello/blob/main/src/app.js"],
    ["no https", "github.com/octocat/hello"],
    ["www", "http://www.github.com/octocat/hello"],
    ["a tab in the link", "https://github.com/octocat/hello?tab=readme-ov-file"],
  ])("%s", (_name, input) => {
    expect(parseRepoUrl(input)).toEqual(repo);
  });
});

describe("things that are not a repo", () => {
  test.each([
    ["empty text", ""],
    ["random words", "hello there"],
    ["a profile with no repo", "https://github.com/octocat"],
    ["another website", "https://example.com/octocat/hello"],
    ["a name with odd characters", "https://github.com/octocat/he%20llo"],
    ["a fake GitHub", "https://github.com.evil.com/octocat/hello"],
  ])("%s", (_name, input) => {
    expect(parseRepoUrl(input)).toBeNull();
  });
});
