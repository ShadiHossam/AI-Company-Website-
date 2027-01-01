#!/bin/bash
# Deploys lenooai.com following the three-branch rule. Runs ON the o2switch server
# (installed as ~/bin/lenoo-deploy.sh).
#   lenoo-deploy.sh staging   local-edits -> staging, then stops
#   lenoo-deploy.sh live      local-edits -> staging -> verify -> main
# A branch on GitHub only moves after its site is built and verified, so `staging`
# always matches the staging site and `main` always matches the live site.
# Log: ~/logs/lenoo-deploy.log
set -uo pipefail

TARGET="${1:-}"
case "$TARGET" in staging|live) ;; *) echo "Usage: $0 staging|live"; exit 2 ;; esac

STAGING_ROOT=apps/ai-company-website/astro-site
PROD_ROOT=apps/lenooai-com/repo/astro-site
STAGING_DIR="$HOME/$STAGING_ROOT"
PROD_DIR="$HOME/$PROD_ROOT"
GIT_SSH_REMOTE="git@github.com:ShadiHossam/AI-Company-Website-.git"
# GitHub port 22 is refused from this host, so go through ssh.github.com:443.
export GIT_SSH_COMMAND="ssh -i $HOME/.ssh/id_ed25519_lenooai_deploy -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new -o HostName=ssh.github.com -o Port=443"

# Plain append: this host has no /dev/fd, so `> >(tee ...)` does not work here.
exec >> "$HOME/logs/lenoo-deploy.log" 2>&1
log() { echo "[$(date '+%F %T %Z')] $*"; }
log "=== deploy $TARGET ==="

LOCKDIR="$HOME/publish-repo-scripts/.publish.lock"
WAIT=0
while ! mkdir "$LOCKDIR" 2>/dev/null; do
  WAIT=$((WAIT + 5)); [ "$WAIT" -ge 900 ] && { log "FATAL: deploy lock busy for 15 min"; exit 1; }
  sleep 5
done
trap 'rmdir "$LOCKDIR" 2>/dev/null' EXIT

git -C "$STAGING_DIR" fetch -q origin && git -C "$PROD_DIR" fetch -q origin || { log "FAIL: fetch"; exit 1; }
SHA=$(git -C "$STAGING_DIR" rev-parse origin/local-edits) || exit 1
PREV_STAGING=$(git -C "$STAGING_DIR" rev-parse HEAD)
PREV_PROD=$(git -C "$PROD_DIR" rev-parse HEAD)

# Every branch may only move forward. If one has commits local-edits lacks, stop.
for b in staging main; do
  [ "$b" = main ] && [ "$TARGET" = staging ] && continue
  git -C "$STAGING_DIR" merge-base --is-ancestor "origin/$b" "$SHA" \
    || { log "FAIL: $b has commits that local-edits does not. Merge $b into local-edits first."; exit 1; }
done

# Key pages, plus every static page changed since the live version.
URLS=(/ /ar /blog /ar/blog /services /ar/services /industries /contact /post-sitemap.xml)
while IFS= read -r f; do
  case "$f" in ''|*'['*|*/api/*|*/admin/*|*404.astro) continue ;; esac
  u="${f#astro-site/src/pages}"; u="${u%.astro}"; u="${u%/index}"; URLS+=("${u:-/}")
done <<< "$(git -C "$STAGING_DIR/.." diff --name-only --diff-filter=AM "$PREV_PROD" "$SHA" -- 'astro-site/src/pages/*.astro')"

verify() { # base label
  local bad=0 code u a
  for u in "${URLS[@]}"; do
    for a in 1 2 3 4 5; do
      code=$(curl -sL -o /dev/null -w '%{http_code}' --max-time 30 "$1$u")
      [ "$code" = 200 ] && break; sleep 5
    done
    [ "$code" = 200 ] || { echo "  $2 $u -> $code"; bad=1; }
  done
  return $bad
}
noindexed() { curl -sI --max-time 30 "$1/" | grep -qi '^x-robots-tag: noindex'; }

build() { # app_root is_staging site_url domain branch sha
  (
    set +u
    cd "$HOME/$1" || exit 1
    source "$HOME/nodevenv/$1/22/bin/activate" || exit 1
    git checkout -q -B "$5" "$6" || exit 1
    npm install --include=dev --silent || exit 1
    set -a; source "$HOME/.env.deploy"; set +a
    # Live-only build env (origin lock secret). Staging must never get it.
    if [ "$2" = false ] && [ -f "$HOME/.env.prod-only" ]; then set -a; source "$HOME/.env.prod-only"; set +a; fi
    RAYON_NUM_THREADS=2 DEPLOY_TARGET=o2switch IS_STAGING="$2" SITE_URL="$3" NODE_ENV=production npx astro build || exit 1
    /usr/sbin/cloudlinux-selector restart --json --interpreter nodejs --domain "$4" --app-root "$1" >/dev/null || exit 1
  )
}
deploy() {
  local n
  for n in 1 2 3; do
    build "$@" && { sleep 8; return 0; }
    log "$5 build attempt $n failed"; sleep 30
  done
  return 1
}
staging_build() { deploy "$STAGING_ROOT" true https://aicompany.usine.site aicompany.usine.site staging "$1"; }
prod_build() { deploy "$PROD_ROOT" false https://lenooai.com lenooai.com main "$1"; }
move_branch() { # dir branch
  git -C "$1" push -q "$GIT_SSH_REMOTE" "$SHA:refs/heads/$2" || { log "FAIL: site is updated but the $2 branch was not pushed"; exit 1; }
  git -C "$1" fetch -q origin
  git -C "$1" branch -q --set-upstream-to="origin/$2" "$2"
}

# --- STAGING ---
if ! staging_build "$SHA" || ! verify http://aicompany.usine.site staging || ! noindexed http://aicompany.usine.site; then
  log "FAIL: staging. Live untouched. Putting staging back to ${PREV_STAGING:0:7}"
  staging_build "$PREV_STAGING" || log "STAGING ROLLBACK FAILED, check by hand"
  exit 1
fi
move_branch "$STAGING_DIR" staging
log "staging OK at ${SHA:0:7} (${#URLS[@]} pages checked)"
[ "$TARGET" = staging ] && { log "SUCCESS: staging only, live untouched"; exit 0; }

# --- LIVE ---
if ! prod_build "$SHA" || ! verify https://lenooai.com live || noindexed https://lenooai.com; then
  log "FAIL: live. Rolling back to ${PREV_PROD:0:7}"
  prod_build "$PREV_PROD" || log "LIVE ROLLBACK FAILED, check by hand"
  exit 1
fi
move_branch "$PROD_DIR" main
log "SUCCESS: live on staging and lenooai.com at ${SHA:0:7}"
