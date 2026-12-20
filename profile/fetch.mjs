import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, "config.json");
const DATA_DIR = path.join(__dirname, "data");
const OUT_PATH = path.join(DATA_DIR, "github.json");

const QUERY = `
query($login: String!) {
  user(login: $login) {
    login
    name
    followers {
      totalCount
    }
    repositories(
      first: 100
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      totalCount
      nodes {
        name
        stargazerCount
        languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
          edges {
            size
            node {
              name
              color
            }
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
  }
}
`;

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
  if (idx >= 0 && days[idx].contributionCount === 0) {
    idx -= 1;
  }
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

function aggregateLanguages(repoNodes) {
  const totals = new Map();
  for (const repo of repoNodes) {
    const edges = repo.languages?.edges ?? [];
    for (const edge of edges) {
      const name = edge.node.name;
      const prev = totals.get(name) ?? { name, color: edge.node.color || "#3FB950", size: 0 };
      prev.size += edge.size;
      totals.set(name, prev);
    }
  }
  const sorted = [...totals.values()].sort((a, b) => b.size - a.size);
  const totalBytes = sorted.reduce((sum, l) => sum + l.size, 0);
  if (totalBytes === 0) return [];
  return sorted.map((l) => ({
    name: l.name,
    color: l.color,
    size: l.size,
    percent: (l.size / totalBytes) * 100,
  }));
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log("GITHUB_TOKEN is not set. Skipping GitHub API fetch (render will use existing data or sample data).");
    return;
  }

  const config = JSON.parse(await fs.readFile(CONFIG_PATH, "utf8"));
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": `${config.username}-profile-cards`,
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login: config.username },
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub GraphQL failed (${res.status}): ${text}`);
  }

  const payload = await res.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(payload.errors)}`);
  }

  const user = payload.data?.user;
  if (!user) {
    throw new Error(`GitHub user "${config.username}" not found.`);
  }

  const cc = user.contributionsCollection;
  const weeks = cc.contributionCalendar.weeks;
  const allDays = weeks.flatMap((w) => w.contributionDays);
  const streaks = computeStreaks(allDays);
  const repoNodes = user.repositories.nodes ?? [];
  const stars = repoNodes.reduce((sum, r) => sum + (r.stargazerCount ?? 0), 0);
  const languages = aggregateLanguages(repoNodes);

  const output = {
    fetchedAt: new Date().toISOString(),
    sample: false,
    login: user.login,
    followers: user.followers?.totalCount ?? 0,
    stats: {
      contributions: cc.contributionCalendar.totalContributions ?? 0,
      commits: cc.totalCommitContributions ?? 0,
      restricted: cc.restrictedContributionsCount ?? 0,
      prs: cc.totalPullRequestContributions ?? 0,
      issues: cc.totalIssueContributions ?? 0,
      stars,
      repos: user.repositories.totalCount ?? 0,
    },
    streaks,
    languages,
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
      `${output.stats.repos} public repos, longest streak ${output.streaks.longest.count} days.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
