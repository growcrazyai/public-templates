#!/usr/bin/env bash
set -euo pipefail
component="${1:?component-required}"
destination="${2:?destination-required}"
workspace="$(pwd -P)"
sandbox="${E2B_SANDBOX_ID:-}"
runtime_path="${PATH:?runtime-path-required}"
[[ ! "$runtime_path" =~ [[:cntrl:]] ]] || { echo runtime-path-invalid >&2; exit 1; }
remaining="$runtime_path"
while true; do
    entry="${remaining%%:*}"
    [[ "$entry" = /* ]] || { echo runtime-path-invalid >&2; exit 1; }
    [[ "$remaining" == *:* ]] || break
    remaining="${remaining#*:}"
done
json_string() {
    local value="$1"
    [[ ! "$value" =~ [[:cntrl:]] ]] || { echo binding-control-character >&2; exit 1; }
    value="${value//\\/\\\\}"
    value="${value//\"/\\\"}"
    printf '"%s"' "$value"
}
[[ "$component" =~ ^[a-z][a-z0-9-]*$ && -f justfile && -f sdlc.toml ]] || { echo launcher-source-invalid >&2; exit 1; }
staging="$(mktemp -d)"
trap 'rm -rf "$staging"' EXIT
{
    printf '{"protocol":"sdlc-resident-workspace-v2","workspace_root":'
    json_string "$workspace"
    printf ',"component":'
    json_string "$component"
    printf ',"sandbox_id":'
    if [[ -n "$sandbox" ]]; then json_string "$sandbox"; else printf null; fi
    printf ',"runtime_path":'
    json_string "$runtime_path"
    printf '}\n'
} > "$staging/resident-workspace.json"
files=(justfile)
if [[ "$component" == db ]]; then files+=(sdlc.toml db/package.json); fi
COPYFILE_DISABLE=1 tar -czf "$staging/launcher.tgz" "${files[@]}" -C "$staging" resident-workspace.json
mv "$staging/launcher.tgz" "$destination"
