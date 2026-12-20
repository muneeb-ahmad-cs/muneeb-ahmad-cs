import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUT_PATH = path.join(DATA_DIR, "github.json");

const REPO_FIELDS = `
  followers { totalCount }
  repositories(
    first: 100
    ownerAffiliations: OWNER
    isFork: false
    orderBy: { field: STARGAZERS, direction: DESC }
  ) {
    totalCount
    nodes {
      name
      isPrivate
      pushedAt
      stargazerCount
      languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
        edges {
          size
          node { name color }
        }
      }
    }
  }
  contributionsCollection {
    totalCommitContributions
    totalPullRequestContributions
    totalIssueContributions
    totalRepositoryContributions
    restrictedContributionsCount
    contributionCalendar {
      totalContributions
      weeks {
        contributionDays {
          date
          contributionCount
          weekday
        }
      }
    }
  }
`;

const VIEWER_QUERY = `query { viewer { login name ${REPO_FIELDS} } }`;
const USER_QUERY = `query($login: String!) { user(login: $login) { login name ${REPO_FIELDS} } }`;

function computeStreaks(days) {
  let longest = { count: 0, start: "", end: "" };
  let runCount = 0;
  let runStart = "";

  for (const day of days) {
    if (day.contributionCount > 0) {
      if (runCount === 0) runStart = day.date;
      runCount += 1;
      if (runCount >= longest.count) {
        longest = { count: runCount, start: runStart, end: day.date };
      }
    } else {
      runCount = 0;
      runStart = "";
    }
  }

  let current = { count: 0, start: "", end: "" };
  let idx = days.length - 1;
  if (idx >= 0 && days[idx].contributionCount === 0) idx -= 1;
  if (idx >= 0 && days[idx].contributionCount > 0) {
    const end = days[idx].date;
    let start = end;
    let count = 0;
    while (idx >= 0 && days[idx].contributionCount > 0) {
      start = days[idx].date;
      count += 1;
      idx -= 1;
    }
    current = { count, start, end };
  }

  return { current, longest };
}

function aggregateLanguages(repoNodes, excludeRepoName = "") {
  // Equal weight per project repo so one large TypeScript monorepo doesn't drown out Python/Dart/Kotlin
  const totals = new Map();
  const lowerExclude = excludeRepoName.toLowerCase();
  for (const repo of repoNodes) {
    if (lowerExclude && repo.name.toLowerCase() === lowerExclude) continue;
    const edges = repo.languages?.edges ?? [];
    const repoBytes = edges.reduce((sum, e) => sum + e.size, 0);
    if (repoBytes <= 0) continue;
    for (const edge of edges) {
      const name = edge.node.name;
      const share = edge.size / repoBytes;
      const prev = totals.get(name) ?? { name, color: edge.node.color || "#3FB950", size: 0 };
      prev.size += share;
      totals.set(name, prev);
    }
  }
  const sorted = [...totals.values()].sort((a, b) => b.size - a.size);
  const totalWeight = sorted.reduce((sum, l) => sum + l.size, 0);
  if (totalWeight === 0) return [];
  return sorted.map((l) => ({
    name: l.name,
    color: l.color,
    size: Number(l.size.toFixed(4)),
    percent: (l.size / totalWeight) * 100,
  }));
}

function buildRecentActivity(repoNodes, excludeRepoName = "") {
  // Never store private repo names, commit messages, or URLs in public github.json!
  const lowerExclude = excludeRepoName.toLowerCase();
  const sorted = [...repoNodes]
    .filter((r) => r.pushedAt && r.name.toLowerCase() !== lowerExclude)
    .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));

  const latestPrivate = sorted.find((r) => r.isPrivate);
  const latestPublic = sorted.find((r) => !r.isPrivate);
  const items = [];

  if (latestPrivate) {
    items.push({
      isPrivate: true,
      message: "pushed updates to a private repo",
      pushedAt: latestPrivate.pushedAt,
    });
  }
  if (latestPublic) {
    items.push({
      isPrivate: false,
      message: `updated ${latestPublic.name}`,
      pushedAt: latestPublic.pushedAt,
    });
  }

  return items.sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));
}

async function runGraphQL(token, query, variables, userAgent) {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": userAgent,
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL failed (${res.status}): ${text}`);
  }
  return res.json();
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("GITHUB_TOKEN is not set. Skipping GitHub API fetch.");
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  const ua = `${config.username}-profile-cards`;

  let existing = null;
  try {
    existing = JSON.parse(await fs.readFile(OUT_PATH, "utf8"));
  } catch {
    existing = null;
  }

  // Try viewer first (returns private repos when token has repo scope); fall back to user(login) for Actions GITHUB_TOKEN
  let user = null;
  const viewerPayload = await runGraphQL(token, VIEWER_QUERY, {}, ua);
  if (!viewerPayload.errors?.length && viewerPayload.data?.viewer?.login?.toLowerCase() === config.username.toLowerCase()) {
    user = viewerPayload.data.viewer;
  } else {
    const userPayload = await runGraphQL(token, USER_QUERY, { login: config.username }, ua);
    if (userPayload.errors?.length) {
      throw new Error(`GitHub GraphQL errors: ${JSON.stringify(userPayload.errors)}`);
    }
    user = userPayload.data?.user;
  }

  if (!user) {
    throw new Error(`GitHub user "${config.username}" not found.`);
  }

  const cc = user.contributionsCollection;
  const weeks = cc.contributionCalendar.weeks;
  const allDays = weeks.flatMap((w) => w.contributionDays);
  const streaks = computeStreaks(allDays);
  const repoNodes = user.repositories.nodes ?? [];
  const privateCount = repoNodes.filter((r) => r.isPrivate).length;
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);
  const freshLanguages = aggregateLanguages(repoNodes, config.username);
  const freshRecentActivity = buildRecentActivity(repoNodes, config.username);

  // If this run could NOT read private repos (e.g. default Actions GITHUB_TOKEN),
  // preserve existing private-inclusive languages, repo count & private activity timestamp.
  const keepExistingPrivate = privateCount === 0 && existing?.includesPrivateRepos === true;
  let recentActivity = freshRecentActivity;
  if (keepExistingPrivate && Array.isArray(existing?.recentActivity)) {
    const prevPriv = existing.recentActivity.find((a) => a.isPrivate);
    const curPub = freshRecentActivity.find((a) => !a.isPrivate);
    recentActivity = [prevPriv, curPub]
      .filter(Boolean)
      .sort((a, b) => new Date(b.pushedAt) - new Date(a.pushedAt));
  }

  const output = {
    fetchedAt: new Date().toISOString(),
    sample: false,
    login: user.login,
    includesPrivateRepos: keepExistingPrivate ? true : privateCount > 0,
    followers: user.followers?.totalCount ?? 0,
    stats: {
      contributions: cc.contributionCalendar.totalContributions ?? 0,
      commits: cc.totalCommitContributions ?? 0,
      restricted: cc.restrictedContributionsCount ?? 0,
      prs: cc.totalPullRequestContributions ?? 0,
      issues: cc.totalIssueContributions ?? 0,
      stars: keepExistingPrivate ? Math.max(stars, existing.stats.stars ?? 0) : stars,
      repos: keepExistingPrivate ? existing.stats.repos : user.repositories.totalCount ?? 0,
    },
    streaks,
    languages: keepExistingPrivate ? existing.languages : freshLanguages,
    recentActivity,
    weeks: weeks.map((w) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        weekday: d.weekday,
      }))
    ),
  };

  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(OUT_PATH, JSON.stringify(output, null, 2) + "\n", "utf8");
  console.log(
    `Fetched GitHub data for ${output.login}: ${output.stats.contributions} contributions, ` +
      `${output.stats.repos} repos (${output.includesPrivateRepos ? "public + private" : "public only"}), ` +
      `longest streak ${output.streaks.longest.count} days.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
