import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CONFIG_PATH = path.join(ROOT, "data", "config.json");
const STATS_PATH = path.join(ROOT, "data", "stats.json");

function getToken() {
  return (process.env.GH_TOKEN || process.env.GITHUB_TOKEN || "").trim();
}

function apiHeaders(token) {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": "stilljade-profile-builder",
    "X-GitHub-Api-Version": "2022-11-28"
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function fetchJson(url, token) {
  const res = await fetch(url, { headers: apiHeaders(token) });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`HTTP ${res.status} for ${url}: ${text.slice(0, 140)}`);
  }
  return res.json();
}

async function fetchContributionsGraphQL(login, token) {
  if (!token) return null;
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      ...apiHeaders(token),
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ query, variables: { login } })
  });
  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}`);
  }
  const json = await res.json();
  const cal = json?.data?.user?.contributionsCollection?.contributionCalendar;
  if (!cal || !Array.isArray(cal.weeks)) {
    throw new Error("GraphQL response missing contributionCalendar");
  }
  const days = [];
  for (const w of cal.weeks) {
    for (const d of w.contributionDays || []) {
      days.push({ date: d.date, count: Number(d.contributionCount) || 0 });
    }
  }
  return {
    total: Number(cal.totalContributions) || days.reduce((s, d) => s + d.count, 0),
    days
  };
}

async function fetchContributionsHtmlFallback(login) {
  const res = await fetch(`https://github.com/users/${encodeURIComponent(login)}/contributions`, {
    headers: { "User-Agent": "stilljade-profile-builder" }
  });
  if (!res.ok) throw new Error(`Contributions HTML HTTP ${res.status}`);
  const html = await res.text();

  const totalMatch = html.match(/([0-9,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const totalParsed = totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : null;

  // Map cell id -> date and tooltip text -> count
  const idToDate = new Map();
  const cellRe = /<td[^>]*id="(contribution-day-component-[^"]+)"[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*data-level="(\d+)"[^>]*>/g;
  const levelMap = new Map();
  let m;
  while ((m = cellRe.exec(html)) !== null) {
    idToDate.set(m[1], m[2]);
    levelMap.set(m[2], Number(m[3]));
  }
  // Also handle reversed attribute order
  const cellReAlt = /<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*id="(contribution-day-component-[^"]+)"[^>]*>/g;
  while ((m = cellReAlt.exec(html)) !== null) {
    if (!idToDate.has(m[2])) idToDate.set(m[2], m[1]);
  }

  const dateCount = new Map();
  const tipRe = /<tool-tip[^>]*for="(contribution-day-component-[^"]+)"[^>]*>([^<]+)<\/tool-tip>/g;
  while ((m = tipRe.exec(html)) !== null) {
    const date = idToDate.get(m[1]);
    if (!date) continue;
    const countMatch = m[2].match(/(\d+)\s+contribution/i);
    dateCount.set(date, countMatch ? Number(countMatch[1]) : 0);
  }

  const dates = [...new Set([...levelMap.keys(), ...dateCount.keys()])].sort();
  if (dates.length === 0) throw new Error("No contribution days parsed from HTML");

  const days = dates.map((date) => ({
    date,
    count: dateCount.has(date) ? dateCount.get(date) : (levelMap.get(date) || 0) * 2
  }));
  const sum = days.reduce((s, d) => s + d.count, 0);
  return {
    total: totalParsed ?? sum,
    days
  };
}

function mapFetchRepo(workRepo, cfgUser, fetchUser) {
  if (fetchUser && fetchUser !== cfgUser && workRepo.startsWith(`${cfgUser}/`)) {
    return `${fetchUser}/${workRepo.slice(cfgUser.length + 1)}`;
  }
  return workRepo;
}

export async function fetchStats() {
  const cfg = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  let prev = {};
  if (fs.existsSync(STATS_PATH)) {
    try {
      prev = JSON.parse(fs.readFileSync(STATS_PATH, "utf8"));
    } catch {
      prev = {};
    }
  }

  const token = getToken();
  const fetchUser = (process.env.PROFILE_FETCH_USER || cfg.user).trim() || cfg.user;
  const next = {
    fetchedAt: new Date().toISOString(),
    profileUser: cfg.user,
    user: prev.user || {
      publicRepos: 0,
      followers: 0,
      since: cfg.since || 2016
    },
    lately: prev.lately || {
      repo: cfg.lately?.fallback || "cowork-compendium",
      pushedAt: null
    },
    works: { ...(prev.works || {}) },
    contributions: prev.contributions || {
      total: 0,
      days: []
    }
  };

  // 1. User profile
  try {
    const u = await fetchJson(`https://api.github.com/users/${encodeURIComponent(fetchUser)}`, token);
    next.user = {
      publicRepos: Number(u.public_repos) || 0,
      followers: Number(u.followers) || 0,
      since: u.created_at ? new Date(u.created_at).getUTCFullYear() : (cfg.since || 2016)
    };
    console.log(`[fetch] User (${fetchUser}): ${next.user.publicRepos} public repos, since ${next.user.since}`);
  } catch (err) {
    console.warn(`[fetch] Warn: user fetch failed (${err.message}); keeping cached values.`);
  }

  // 2. Selected works
  for (const work of cfg.works) {
    const apiRepo = mapFetchRepo(work.repo, cfg.user, fetchUser);
    try {
      const r = await fetchJson(`https://api.github.com/repos/${apiRepo}`, token);
      next.works[work.repo] = {
        stars: Number(r.stargazers_count) || 0,
        forks: Number(r.forks_count) || 0,
        language: r.language || work.fallbackLanguage || "Code",
        createdAt: r.created_at || null,
        pushedAt: r.pushed_at || null
      };
      console.log(`[fetch] Repo ${work.repo} (via ${apiRepo}): ★${next.works[work.repo].stars}, ${next.works[work.repo].language}`);
    } catch (err) {
      console.warn(`[fetch] Warn: repo ${apiRepo} failed (${err.message}); keeping cached entry.`);
      if (!next.works[work.repo]) {
        next.works[work.repo] = {
          stars: 0,
          forks: 0,
          language: work.fallbackLanguage || "Code",
          createdAt: null,
          pushedAt: null
        };
      }
    }
  }

  // 3. Most recently pushed public repo (for "Lately" line)
  try {
    const repos = await fetchJson(
      `https://api.github.com/users/${encodeURIComponent(fetchUser)}/repos?sort=pushed&per_page=10&type=owner`,
      token
    );
    if (Array.isArray(repos)) {
      const skipNames = new Set([fetchUser.toLowerCase(), cfg.user.toLowerCase(), `${cfg.user.toLowerCase()}-profile`]);
      const candidate = repos.find((r) => !r.fork && !r.archived && !skipNames.has(String(r.name).toLowerCase()))
        || repos.find((r) => !skipNames.has(String(r.name).toLowerCase()));
      if (candidate?.name) {
        next.lately = {
          repo: candidate.name,
          pushedAt: candidate.pushed_at || null
        };
        console.log(`[fetch] Lately: ${next.lately.repo} (pushed ${next.lately.pushedAt})`);
      }
    }
  } catch (err) {
    console.warn(`[fetch] Warn: recent repos fetch failed (${err.message}); keeping cached lately.`);
  }

  // 4. 365-day contributions calendar
  let cal = null;
  try {
    cal = await fetchContributionsGraphQL(fetchUser, token);
  } catch (err) {
    console.warn(`[fetch] Warn: GraphQL contributions failed (${err.message}); trying HTML fallback.`);
  }
  if (!cal) {
    try {
      cal = await fetchContributionsHtmlFallback(fetchUser);
    } catch (err) {
      console.warn(`[fetch] Warn: HTML contributions fallback failed (${err.message}); keeping cached calendar.`);
    }
  }
  if (cal && Array.isArray(cal.days) && cal.days.length > 0) {
    next.contributions = cal;
    console.log(`[fetch] Contributions: ${cal.total} total across ${cal.days.length} days`);
  }

  fs.mkdirSync(path.dirname(STATS_PATH), { recursive: true });
  fs.writeFileSync(STATS_PATH, JSON.stringify(next, null, 2) + "\n", "utf8");
  return next;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fetchStats().catch((err) => {
    console.error(`[fetch] Error: ${err.message}`);
    process.exit(1);
  });
}
