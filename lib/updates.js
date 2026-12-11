// Which version is running (Vercel tells the app), and what is newest on GitHub.
const repo = () => ({
  owner: process.env.VERCEL_GIT_REPO_OWNER || 'Growtheworldtogether',
  name: process.env.VERCEL_GIT_REPO_SLUG || 'mochi',
  branch: process.env.VERCEL_GIT_COMMIT_REF || 'main',
});

export function current() {
  const sha = process.env.VERCEL_GIT_COMMIT_SHA || null;
  return { sha, short: sha ? sha.slice(0, 7) : null, message: process.env.VERCEL_GIT_COMMIT_MESSAGE?.split('\n')[0] || null, env: process.env.VERCEL_ENV || 'local' };
}

async function gh(path) {
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'mochi-updater', 'X-GitHub-Api-Version': '2022-11-28' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const r = await fetch(`https://api.github.com${path}`, { headers, cache: 'no-store' });
  if (r.status === 404) throw new Error('GitHub did not find the repository. If it is private, add a GITHUB_TOKEN with read access in Vercel.');
  if (!r.ok) throw new Error(`GitHub answered ${r.status}.`);
  return r.json();
}

/** Newest commit on the branch, and what changed since the running one. */
export async function latest() {
  const { owner, name, branch } = repo();
  const c = await gh(`/repos/${owner}/${name}/commits/${branch}`);
  const cur = current();
  let changes = [];
  if (cur.sha && cur.sha !== c.sha) {
    try {
      const cmp = await gh(`/repos/${owner}/${name}/compare/${cur.sha}...${c.sha}`);
      changes = cmp.commits.map((x) => x.commit.message.split('\n')[0]).reverse().slice(0, 10);
    } catch {}
  }
  return { sha: c.sha, short: c.sha.slice(0, 7), message: c.commit.message.split('\n')[0], date: c.commit.committer.date, newer: !!cur.sha && cur.sha !== c.sha, changes };
}

/** Asks Vercel to build and publish the newest version, through the project's deploy hook. */
export async function deployNow() {
  const hook = process.env.DEPLOY_HOOK_URL;
  if (!hook) throw new Error('Add a DEPLOY_HOOK_URL in Vercel first (steps on this page).');
  if (!/^https:\/\/api\.vercel\.com\/v1\/integrations\/deploy\//.test(hook)) throw new Error('DEPLOY_HOOK_URL does not look like a Vercel deploy hook.');
  const r = await fetch(hook, { method: 'POST' });
  if (!r.ok) throw new Error(`Vercel answered ${r.status}.`);
  return true;
}
