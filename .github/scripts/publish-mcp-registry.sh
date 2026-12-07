#!/usr/bin/env bash
# Publish packages/ui-mcp/server.json for one already-chosen version.
# cosign must be on PATH. Run from the repository root.
#
# The registry reads the npm tarball before it accepts the metadata. A release
# that has just finished `npm publish` can still 404 there for a short time,
# so a "version was not found" response is retried. Any other failure stops.
set -euo pipefail

version="${1:?version required}"
publisher_version="${MCP_PUBLISHER_VERSION:-v1.8.23}"

if [[ ! "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "Refusing version '${version}'. Expected a plain X.Y.Z release." >&2
  exit 1
fi

if [[ "${REQUIRE_WORKING_TREE_VERSION:-}" == 1 ]]; then
  pkg_version="$(node -p "require('./packages/ui-mcp/package.json').version")"
  if [[ "$pkg_version" != "$version" ]]; then
    echo "Tagged ${version} but packages/ui-mcp/package.json is ${pkg_version}." >&2
    exit 1
  fi
else
  # A checkout of the tag still has 0.0.0-development in package.json.
  # The published tarball is what the registry checks, so require npm to
  # already be serving this version.
  code="$(curl --fail --silent --show-error --output /dev/null --write-out "%{http_code}" "https://registry.npmjs.org/@squonkstack/ui-mcp/${version}" || true)"
  if [[ "$code" != "200" ]]; then
    echo "npm is not serving @squonkstack/ui-mcp@${version} (HTTP ${code:-none})." >&2
    exit 1
  fi
fi

mcp_name="$(node -p "require('./packages/ui-mcp/package.json').mcpName")"
if [[ "$mcp_name" != "io.github.squonkstack/ui-mcp" ]]; then
  echo "packages/ui-mcp/package.json mcpName is '${mcp_name}'." >&2
  exit 1
fi

os="$(uname -s | tr '[:upper:]' '[:lower:]')"
arch="$(uname -m | sed 's/x86_64/amd64/;s/aarch64/arm64/')"
archive="mcp-publisher_${os}_${arch}.tar.gz"
base_url="https://github.com/modelcontextprotocol/registry/releases/download/${publisher_version}"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

curl --fail --location --silent --show-error --output "$work/$archive" "$base_url/$archive"
curl --fail --location --silent --show-error --output "$work/$archive.sigstore.json" "$base_url/$archive.sigstore.json"
cosign verify-blob \
  --bundle "$work/$archive.sigstore.json" \
  --certificate-identity "https://github.com/modelcontextprotocol/registry/.github/workflows/release.yml@refs/tags/${publisher_version}" \
  --certificate-oidc-issuer "https://token.actions.githubusercontent.com" \
  "$work/$archive"
tar xzf "$work/$archive" -C "$work" mcp-publisher
chmod +x "$work/mcp-publisher"

jq --arg v "$version" '.version = $v | .packages[0].version = $v' packages/ui-mcp/server.json > "$work/server.json"
mv "$work/server.json" packages/ui-mcp/server.json

(
  cd packages/ui-mcp
  "$work/mcp-publisher" validate
  "$work/mcp-publisher" login github-oidc
)

attempt=1
max_attempts=10
log="$(mktemp)"
while true; do
  if (cd packages/ui-mcp && "$work/mcp-publisher" publish) >"$log" 2>&1; then
    cat "$log"
    exit 0
  fi
  cat "$log" >&2
  if ! grep -q "was not found" "$log"; then
    exit 1
  fi
  if [[ "$attempt" -ge "$max_attempts" ]]; then
    echo "npm still has not surfaced @squonkstack/ui-mcp@${version} after ${max_attempts} attempts." >&2
    exit 1
  fi
  echo "npm has not surfaced ${version} yet (attempt ${attempt}/${max_attempts}); waiting 20s."
  attempt=$((attempt + 1))
  sleep 20
done
