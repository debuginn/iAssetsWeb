#!/bin/sh
set -eu
root=$(CDPATH='' cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"
variant=${1:-global}
shift || true
case "$variant" in
  global) out=public ;;
  cn) out=public-cn; set -- --environment cn "$@" ;;
  dev) out=; set -- server --disableFastRender "$@" ;;
  check) out=; set -- --destination /tmp/iassets-hugo-check "$@" ;;
  *) echo "Unknown build variant: $variant" >&2; exit 1 ;;
esac
export BUILD_VERSION_DATE=$(date +%Y%m%d)
export HUGO_PARAMS_ASSETS_VERSION="$BUILD_VERSION_DATE$(git rev-parse --short=7 HEAD)"
# The theme label links to that theme rather than the consuming site.
revision=$(git -C themes/pebble rev-parse --short=7 HEAD)
export HUGO_PARAMS_THEME_VERSION="$BUILD_VERSION_DATE$revision"
if [ -n "$out" ]; then
  hugo --destination "$out" "$@"
  scripts/write-build-version.sh "$out"
else
  exec hugo "$@"
fi
