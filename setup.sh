#!/usr/bin/env bash
# One-shot bootstrap: Node, ffmpeg, whisper.cpp, npm install, headless Chrome, skill links.
set -euo pipefail
cd "$(dirname "$0")"

have() { command -v "$1" >/dev/null 2>&1; }

if [[ "$(uname)" == "Darwin" ]]; then
  have brew || { echo "installing Homebrew…"; /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"; }
  have ffmpeg      || brew install ffmpeg
  have whisper-cli || brew install whisper-cpp
  have node        || brew install node
else
  if   have apt-get; then SUDO=${SUDO:-sudo}; $SUDO apt-get update -qq && $SUDO apt-get install -y ffmpeg curl unzip build-essential cmake git
  elif have dnf;     then SUDO=${SUDO:-sudo}; $SUDO dnf install -y ffmpeg curl unzip gcc-c++ cmake git
  elif have pacman;  then SUDO=${SUDO:-sudo}; $SUDO pacman -Sy --noconfirm ffmpeg curl unzip base-devel cmake git
  fi
  if ! have node; then
    echo "installing node 22 via nvm…"
    export NVM_DIR="$HOME/.nvm"
    [ -d "$NVM_DIR" ] || curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.1/install.sh | bash
    . "$NVM_DIR/nvm.sh"; nvm install 22; nvm use 22
  fi
  # no distro ships whisper.cpp — build it
  if ! have whisper-cli; then
    echo "building whisper.cpp into ~/.local …"
    tmp=$(mktemp -d); git clone --depth 1 https://github.com/ggml-org/whisper.cpp "$tmp/w"
    cmake -S "$tmp/w" -B "$tmp/w/build" -DCMAKE_BUILD_TYPE=Release -DCMAKE_INSTALL_PREFIX="$HOME/.local" >/dev/null
    cmake --build "$tmp/w/build" -j --config Release >/dev/null
    cmake --install "$tmp/w/build" >/dev/null
    rm -rf "$tmp"
    export PATH="$HOME/.local/bin:$PATH"
    echo 'add ~/.local/bin to your PATH to keep whisper-cli available'
  fi
fi

npm install
npx puppeteer browsers install chrome-headless-shell
node scripts/setup.js --no-install
echo
echo "ready. Run: npm run image"
