import json
import os
from pathlib import Path
import subprocess
import sys
import shutil
import tarfile
import tempfile
import tomllib
import unittest

ROOT = Path(__file__).resolve().parents[1]
LINES = ROOT / "lines" if (ROOT / "lines").is_dir() else ROOT
FAMILIES = {
    "web-app": "saas-starter ai-assistant team-workspace internal-tools crm-sales booking-scheduling online-store marketplace-listings project-task-management course-learning developer-tool-console invoicing-billing".split(),
    "content-site": "launch-waitlist business-landing blog-newsletter portfolio docs-kb agency-services event-announcement".split(),
    "data-app": "ai-data-analyst analytics-dashboard financial-planning".split(),
    "mobile-app": "mobile-companion field-ops".split(),
}
UNITS = [(line, LINES / line) for line in FAMILIES] + [
    (line, ROOT / "products" / product)
    for line, products in FAMILIES.items() for product in products
]
CACHE = ROOT / ".cache" / "dev-loop-source"
CACHE.mkdir(parents=True, exist_ok=True)


class DevelopmentSourceTests(unittest.TestCase):
    def test_all_components_emit_launchers_without_quality_gates(self):
        for line, root in UNITS:
            with self.subTest(unit=root.name):
                config = tomllib.loads((root / "sdlc.toml").read_text())
                for name, component in config.items():
                    if not isinstance(component, dict):
                        continue
                    if component.get("infra_code"):
                        self.assertEqual(set(component["build"]), {"bundle"})
                        self.assertEqual(component["build"]["bundle"]["build_cmd"], "just build-dev-serving-host")
                        continue
                    build = component["build"]["dev-loop"]
                    self.assertEqual(build["build_cmd"], f"just pack-{name}")
                    destination = build["build_destination"].removeprefix("file://")
                    self.assertIn(destination, build["build_inputs"]["exclude"])
                    self.assertIn("justfile", build["build_inputs"]["include"])
                    self.assertTrue((root / component["version_file"]).is_file())

    def test_product_topology_and_shared_host_equal_line(self):
        reference = LINES / "web-app" / "dev-serving-host"
        host_files = ["src/index.ts", "src/index.test.ts", "src/__test-preload-pulumi.ts", "build.ts", "package.json", "bun.lock", "bunfig.toml", "tsconfig.json"]
        for line, root in UNITS:
            with self.subTest(unit=root.name):
                for filename in ("sdlc.toml", "shell.nix", "justfile", "scripts/pack-launcher.sh"):
                    self.assertEqual((root / filename).read_bytes(), (LINES / line / filename).read_bytes())
                for filename in host_files:
                    self.assertEqual((root / "dev-serving-host" / filename).read_bytes(), (reference / filename).read_bytes())

    def test_runtime_recipe_changes_invalidate_every_build(self):
        for _, root in UNITS:
            with self.subTest(unit=root.name):
                self.assertTrue((root / "shell.nix").is_file())
                self.assertFalse((root / "flake.nix").exists())
                config = tomllib.loads((root / "sdlc.toml").read_text())
                for component in config.values():
                    if not isinstance(component, dict):
                        continue
                    for build in component["build"].values():
                        included = build["build_inputs"]["include"]
                        self.assertIn("shell.nix", included)
                        self.assertIn("sdlc.toml", included)

    def test_real_pack_recipes_contain_only_launchers(self):
        for line, root in UNITS:
            config = tomllib.loads((root / "sdlc.toml").read_text())
            for name, component in config.items():
                if not isinstance(component, dict) or component.get("infra_code"):
                    continue
                with self.subTest(line=line, component=name):
                    result = subprocess.run(["just", f"pack-{name}"], cwd=root, env={**os.environ, "TMPDIR": str(CACHE), "E2B_SANDBOX_ID": "source-test-carriage"}, capture_output=True, text=True)
                    self.assertEqual(result.returncode, 0, result.stderr)
                    archive = root / component["build"]["dev-loop"]["build_destination"].removeprefix("file://")
                    try:
                        with tarfile.open(archive) as bundle:
                            expected = {"justfile", "sdlc.toml", "db/package.json", "resident-workspace.json"} if name == "db" else {"justfile", "resident-workspace.json"}
                            self.assertEqual(set(bundle.getnames()), expected)
                            binding = json.load(bundle.extractfile("resident-workspace.json"))
                            self.assertEqual(binding, {"protocol": "sdlc-resident-workspace-v2", "component": name, "workspace_root": str(root.resolve()), "sandbox_id": "source-test-carriage", "runtime_path": os.environ["PATH"]})
                            self.assertFalse((root / "resident-workspace.json").exists())
                    finally:
                        archive.unlink(missing_ok=True)

    def test_conformance_all_units(self):
        for _, root in UNITS:
            with self.subTest(unit=root.name):
                result = subprocess.run([sys.executable, str(ROOT / "harness/conform.py"), str(root)], capture_output=True, text=True)
                self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_conformance_rejects_quality_commands_in_serving(self):
        from conform import violations
        with tempfile.TemporaryDirectory(dir=CACHE) as temporary:
            root = Path(temporary)
            shutil.copyfile(LINES / "web-app/sdlc.toml", root / "sdlc.toml")
            recipe = (LINES / "web-app/justfile").read_text()
            (root / "justfile").write_text(recipe.replace("serve-web:\n", "serve-web:\n    pnpm lint\n"))
            self.assertIn("law-11 web: dev serving invokes preparation or quality gates", violations(root))

    def test_workspace_and_state_admission(self):
        for line, root in UNITS:
            config = tomllib.loads((root / "sdlc.toml").read_text())
            for name, component in config.items():
                if not isinstance(component, dict) or component.get("infra_code"):
                    continue
                with self.subTest(line=line, component=name), tempfile.TemporaryDirectory(dir=CACHE) as temporary:
                    work = Path(temporary)
                    bin_dir = work / "bin"
                    bin_dir.mkdir()
                    log = work / "calls"
                    script = '#!/bin/bash\nprintf "%s|%s|%s|%s|%s\\n" "$PWD" "$0" "$*" "${EXPO_PUBLIC_API_BASE_URL:-}" "${SDLC_COMPONENT_STATE_DIR:-}" >> "$CALL_LOG"\n'
                    for tool in ("pnpm", "npx", "node", "uv", "mongod", "postgres", "initdb"):
                        executable = bin_dir / tool
                        executable.write_text(script)
                        executable.chmod(0o755)
                    env = {k: v for k, v in os.environ.items() if k not in {"SDLC_WORKSPACE_ROOT", "SDLC_COMPONENT_STATE_DIR", "EXPO_PUBLIC_API_BASE_URL", "API_URL"}}
                    env.update(PATH=f"{bin_dir}:{env['PATH']}", CALL_LOG=str(log))
                    missing = subprocess.run(["just", f"serve-{name}"], cwd=root, env=env, capture_output=True, text=True)
                    self.assertNotEqual(missing.returncode, 0, missing.stdout)
                    self.assertFalse(log.exists(), "missing binding must not invoke toolchain")
                    env.update(SDLC_WORKSPACE_ROOT=str(root), SDLC_COMPONENT_STATE_DIR=str(work / "state"), EXPO_PUBLIC_API_BASE_URL="https://api.preview.example", API_URL="https://api.preview.example")
                    valid = subprocess.run(["just", f"serve-{name}"], cwd=root, env=env, capture_output=True, text=True)
                    self.assertEqual(valid.returncode, 0, valid.stderr)
                    calls = log.read_text()
                    if name != "db":
                        self.assertTrue(all(row.startswith(f"{root / name}|") for row in calls.splitlines()), calls)
                    else:
                        self.assertIn(str(work / "state"), calls)
                        self.assertNotIn("seed", calls)
                    if name == "app":
                        self.assertIn("exec expo start --web --port", calls)
                        self.assertNotIn("build:web", calls)
                        self.assertNotIn("scripts/serve.mjs", calls)
                        log.unlink()
                        del env["API_URL"]
                        absent_api = subprocess.run(["just", "serve-app"], cwd=root, env=env, capture_output=True, text=True)
                        self.assertNotEqual(absent_api.returncode, 0)
                        self.assertFalse(log.exists())
                    if name != "db":
                        log.unlink(missing_ok=True)
                        env["SDLC_WORKSPACE_ROOT"] = str(work)
                        wrong = subprocess.run(["just", f"serve-{name}"], cwd=root, env=env, capture_output=True, text=True)
                        self.assertNotEqual(wrong.returncode, 0)
                        self.assertFalse(log.exists())

    def test_pack_binding_preserves_spaces_quotes_and_unicode_without_fabricating_carriage(self):
        with tempfile.TemporaryDirectory(prefix='source "space" é ', dir=CACHE) as temporary:
            root = Path(temporary)
            (root / "web").mkdir()
            (root / "scripts").mkdir()
            for filename in ("justfile", "sdlc.toml", "scripts/pack-launcher.sh"):
                shutil.copyfile(LINES / "web-app" / filename, root / filename)
            env = {key: value for key, value in os.environ.items() if key != "E2B_SANDBOX_ID"}
            env["TMPDIR"] = str(CACHE)
            env["PATH"] = str(root) + ":" + env["PATH"]
            result = subprocess.run(["just", "pack-web"], cwd=root, env=env, capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            with tarfile.open(root / "web/dev-loop.tgz") as archive:
                binding = json.load(archive.extractfile("resident-workspace.json"))
                self.assertEqual(binding["workspace_root"], str(root.resolve()))
                self.assertIsNone(binding["sandbox_id"])
                self.assertEqual(binding["runtime_path"], env["PATH"])
            self.assertFalse((root / "resident-workspace.json").exists())

    def test_pack_rejects_ambiguous_runtime_paths_and_declares_tar(self):
        for _, root in UNITS:
            config = tomllib.loads((root / "sdlc.toml").read_text())
            self.assertIn("gnutar", config["pkgs"])
        root = LINES / "web-app"
        for runtime_path in ("", "relative:/bin", "/bin::/usr/bin", "/bin:", "/bin:\n/usr/bin"):
            with self.subTest(runtime_path=runtime_path):
                result = subprocess.run(["/bin/bash", "scripts/pack-launcher.sh", "web", str(CACHE / "invalid-path.tgz")], cwd=root, env={**os.environ, "PATH": runtime_path}, capture_output=True, text=True)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse((CACHE / "invalid-path.tgz").exists())

    def test_bootstrap_entries_preserve_reserved_control_and_topology(self):
        for line, root in UNITS:
            if line == "content-site":
                continue
            with self.subTest(unit=root.name):
                python = line == "data-app"
                entry = root / ("api/src/bootstrap/start.py" if python else "api/src/bootstrap/start.ts")
                self.assertTrue(entry.is_file())
                recipe = (root / "justfile").read_text()
                self.assertIn("src.bootstrap.start" if python else "tsx src/bootstrap/start.ts", recipe)
                seed = (root / ("api/src/seed/seed.py" if python else "api/src/seed/seed.ts")).read_text()
                self.assertNotRegex(seed, r"(?i)dropDatabase|DROP\s+(DATABASE|SCHEMA)|_sdlc_bootstrap")

    def test_static_build_and_device_gates_remain(self):
        data = (LINES / "data-app/justfile").read_text()
        self.assertIn("cd web && pnpm build", data)
        mobile = (LINES / "mobile-app/justfile").read_text()
        for gate in ("pnpm run doctor", "pnpm export:ios", "pnpm export:android", "pnpm build:web"):
            self.assertIn(gate, mobile)

    def test_products_inherit_dev_adapters_without_replacing_content_domains(self):
        for line, root in UNITS:
            parent = LINES / line
            with self.subTest(unit=root.name):
                if line == "data-app":
                    self.assertEqual((root / "web/scripts/dev.mjs").read_bytes(), (parent / "web/scripts/dev.mjs").read_bytes())
                elif line == "mobile-app":
                    self.assertEqual((root / "app/metro.config.cjs").read_bytes(), (parent / "app/metro.config.cjs").read_bytes())
                    self.assertIn('display === "app/metro.config.cjs"', (root / "scripts/check-boundary.mjs").read_text())
                elif line == "content-site":
                    config = (root / "site/astro.config.mjs").read_text()
                    self.assertIn('server: { allowedHosts: [".e2b.app"], strictPort: true }', config)
                    self.assertIn('site: "https://', config)


if __name__ == "__main__":
    unittest.main()
