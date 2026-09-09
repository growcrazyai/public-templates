#!/usr/bin/env python3
import json
from pathlib import Path
import re
import sys
import tomllib


def violations(root: Path) -> list[str]:
    faults = []
    try:
        config = tomllib.loads((root / "sdlc.toml").read_text())
        justfile = (root / "justfile").read_text()
    except (OSError, tomllib.TOMLDecodeError) as error:
        return [f"declaration-unreadable: {error}"]
    for name, component in config.items():
        if not isinstance(component, dict):
            continue
        builds = component.get("build", {})
        if component.get("infra_code"):
            if set(builds) != {"bundle"}:
                faults.append(f"law-1 {name}: infra_code requires exactly one bundle build")
            elif builds["bundle"].get("build_cmd") != "just build-dev-serving-host":
                faults.append(f"law-1 {name}: bundle must build independently of quality gates")
            continue
        build = builds.get("dev-loop", {})
        includes = build.get("build_inputs", {}).get("include", [])
        excludes = build.get("build_inputs", {}).get("exclude", [])
        if "justfile" not in includes:
            faults.append(f"law-3 {name}: launcher inputs must include justfile")
        if build.get("build_cmd") != f"just pack-{name}":
            faults.append(f"law-7 {name}: dev-loop must only pack its launcher")
        destination = build.get("build_destination", "")
        if not destination.startswith("file://") or destination[7:] not in excludes:
            faults.append(f"law-7 {name}: file artifact must be emitted and excluded from inputs")
        serve = re.search(rf"^serve-{name}:\s*$(.*?)(?=^\S|\Z)", justfile, re.M | re.S)
        command = serve.group(1) if serve else ""
        if re.search(r"\b(?:lint|test|prettier|doctor|export:ios|export:android|build:web)\b|pnpm build\b|pnpm install\b|uv sync\b|just gate", command):
            faults.append(f"law-11 {name}: dev serving invokes preparation or quality gates")
        if name == "db":
            if "${SDLC_COMPONENT_STATE_DIR:?" not in command:
                faults.append("law-8 db: stable explicit component state required")
        elif "${SDLC_WORKSPACE_ROOT:?" not in command:
            faults.append(f"law-8 {name}: explicit workspace binding required")
        if "pnpm dev" in command:
            package = root / name / "package.json"
            if not package.exists() or "dev" not in json.loads(package.read_text()).get("scripts", {}):
                faults.append(f"law-4 {name}: watch-serving command lacks dev script")
    host = root / "dev-serving-host/src/index.ts"
    if host.exists():
        text = host.read_text()
        if 'world: "enactor-resident"' not in text:
            faults.append('law-2 dev-serving-host: missing enactor-resident world')
        if "...process.env" in text:
            faults.append("law-9 dev-serving-host: private enactor environment inherited wholesale")
    package = root / "web/package.json"
    if package.exists():
        scripts = json.loads(package.read_text()).get("scripts", {})
        gate = re.search(r"^gate-web:\s*$(.*?)(?=^\S|\Z)", justfile, re.M | re.S)
        if "next dev" in scripts.get("dev", "") and gate and re.search(r"pnpm build|next build", gate.group(1)):
            faults.append("law-5 gate-web: Next watch-serving gate runs a redundant production build")
    layout = root / "web/app/layout.tsx"
    if layout.exists() and layout.read_text().count("suppressHydrationWarning") < 2:
        faults.append("law-6 web/app/layout.tsx: html and body need suppressHydrationWarning")
    app = root / "app/package.json"
    if app.exists():
        serve = re.search(r"^serve-app:\s*$(.*?)(?=^\S|\Z)", justfile, re.M | re.S)
        command = serve.group(1) if serve else ""
        if "${API_URL:?" not in command or "expo start --web" not in command or not (root / "app/metro.config.cjs").is_file():
            faults.append("law-10 app: preview requires a resolved API binding and same-origin proxy")
    return faults


def main(line_dir: str) -> int:
    root = Path(line_dir)
    faults = violations(root)
    for fault in faults:
        print(fault)
    print(("NONCONFORMANT " if faults else "CONFORMANT ") + str(root))
    return int(bool(faults))


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1]))
