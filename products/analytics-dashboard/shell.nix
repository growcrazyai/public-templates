{ system ? builtins.currentSystem }:
let
  baseSource = builtins.fetchTarball {
    url = "https://github.com/NixOS/nixpkgs/archive/549bd84d6279f9852cae6225e372cc67fb91a4c1.tar.gz";
    sha256 = "sha256-hGdgeU2Nk87RAuZyYjyDjFL6LK7dAZN5RE9+hrDTkDU=";
  };
  applicationSource = builtins.fetchTarball {
    url = "https://github.com/NixOS/nixpkgs/archive/62e9df8937f07481eeac7daddabe01cd11c39675.tar.gz";
    sha256 = "sha256-LxHMCwsYfElZxUk58doCGO7CABUT/Yw5v8f1Sp64qS0=";
  };
  pkgs = import baseSource { inherit system; config.allowUnfree = true; };
  selectedPython = (import applicationSource { inherit system; }).python314;
  ruffWheels = {
    x86_64-linux = { url = "https://files.pythonhosted.org/packages/ee/34/ee245ca55f64443233034b3d02b03236b19242004281247c079390b7facd/ruff-0.16.5-py3-none-manylinux_2_17_x86_64.manylinux2014_x86_64.whl"; sha256 = "ef0f69e191a13a3c9816f63163c88790cb12cd157bbbb384e9c44745702ab105"; };
    aarch64-darwin = { url = "https://files.pythonhosted.org/packages/46/fd/c8720ca7a090abf0c2fef4abe8a5ef6e5127ed15196d8886ff75a2b370e2/ruff-0.16.5-py3-none-macosx_11_0_arm64.whl"; sha256 = "c5ae9a7b9a8875131f40f8fe967cc86abf899779efd663cb7ce3d572d01da7eb"; };
  };
  selectedRuff = pkgs.stdenvNoCC.mkDerivation {
    pname = "ruff-template-runtime";
    version = "0.16.5";
    src = pkgs.fetchurl ruffWheels.${system};
    nativeBuildInputs = [ pkgs.unzip ]
      ++ pkgs.lib.optionals pkgs.stdenv.isLinux [ pkgs.autoPatchelfHook ];
    buildInputs = pkgs.lib.optionals pkgs.stdenv.isLinux [ pkgs.glibc pkgs.stdenv.cc.cc.lib ];
    dontUnpack = true;
    dontConfigure = true;
    dontBuild = true;
    dontStrip = true;
    dontFixup = pkgs.stdenv.isDarwin;
    installPhase = ''
      mkdir -p "$out/bin"
      unzip -p "$src" ruff-0.16.5.data/scripts/ruff > "$out/bin/ruff"
      chmod 755 "$out/bin/ruff"
    '';
  };
  archives = {
    x86_64-linux = {
      name = "node-v24.20.0-linux-x64.tar.xz";
      sha256 = "2f2c0da162318f0de47665410c7c8c2ed3d36c8f3105de4bbc61176c70a7cbf2";
    };
    aarch64-darwin = {
      name = "node-v24.20.0-darwin-arm64.tar.gz";
      sha256 = "40e5607e5ecb3db9192723776da2d75d966260fc74a7a9e731c1bd67dda96bc8";
    };
  };
  archive = archives.${pkgs.stdenv.hostPlatform.system}
    or (throw "unsupported template runtime architecture");
  selectedNode = pkgs.stdenvNoCC.mkDerivation {
    pname = "nodejs-template-runtime";
    version = "24.20.0";
    src = pkgs.fetchurl {
      url = "https://nodejs.org/dist/v24.20.0/${archive.name}";
      inherit (archive) sha256;
    };
    nativeBuildInputs = [ pkgs.xz ]
      ++ pkgs.lib.optionals pkgs.stdenv.isLinux [ pkgs.autoPatchelfHook ];
    buildInputs = pkgs.lib.optionals pkgs.stdenv.isLinux [ pkgs.glibc pkgs.stdenv.cc.cc.lib ];
    dontConfigure = true;
    dontBuild = true;
    dontStrip = true;
    dontFixup = pkgs.stdenv.isDarwin;
    installPhase = ''
      mkdir -p "$out"
      cp -R bin include lib share "$out/"
    '';
    meta.platforms = builtins.attrNames archives;
  };
  selectedPnpm = pkgs.callPackage
    (applicationSource + "/pkgs/development/tools/pnpm/generic.nix") {
      version = "11.25.0";
      hash = "sha512-XN6SW08HX3Jetx+64YpC/+eEUkeJ8ZthxzHLhyHsKKruFg4BqNWvT+2ypCzb8wDv4j2zVrDUoXtNY+EfirfJVg==";
      nodejs = null;
      nodejs-slim = selectedNode;
    };
  manifest = builtins.fromTOML (builtins.readFile ./sdlc.toml);
  componentPackages = builtins.concatLists (map
    (entry: if builtins.isAttrs entry then entry.pkgs or [] else [])
    (builtins.attrValues manifest));
  names = pkgs.lib.sort builtins.lessThan
    (pkgs.lib.unique ((manifest.pkgs or []) ++ componentPackages));
  resolve = name:
    if name == "nodejs_24" then selectedNode
    else if name == "pnpm" then selectedPnpm
    else if name == "python314" then selectedPython
    else if name == "ruff" then selectedRuff
    else pkgs.lib.attrByPath (pkgs.lib.splitString "." name)
      (throw "unknown package designation: ${name}") pkgs;
in pkgs.mkShell {
  packages = [ selectedNode selectedPnpm ] ++ map resolve names;
  shellHook = ''
    test "$(node --version)" = v24.20.0 || exit 1
    test "$(pnpm --version)" = 11.25.0 || exit 1
    test "$(python3 --version)" = "Python 3.14.7" || exit 1
    test "$(ruff --version)" = "ruff 0.16.5" || exit 1
  '';
}
