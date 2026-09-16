#!/bin/bash
# Install the plugin into an Obsidian vault for development
set -euo pipefail

DEFAULT_VAULT="$HOME/Library/Mobile Documents/iCloud~md~obsidian/Documents/Home"
VAULT_DIR="${1:-${OBSIDIAN_VAULT:-$DEFAULT_VAULT}}"
PLUGIN_DIR="$VAULT_DIR/.obsidian/plugins/obsidian-claude-code"
SOURCE_DIR="$(cd "$(dirname "$0")" && pwd)"

if [ ! -d "$VAULT_DIR/.obsidian" ]; then
	echo "Not an Obsidian vault: $VAULT_DIR" >&2
	echo "Usage: ./install.sh /path/to/vault   (or set OBSIDIAN_VAULT)" >&2
	exit 1
fi

[ -d "$SOURCE_DIR/node_modules" ] || npm --prefix "$SOURCE_DIR" install
[ -f "$SOURCE_DIR/main.js" ] && [ -f "$SOURCE_DIR/styles.css" ] || npm --prefix "$SOURCE_DIR" run build

mkdir -p "$PLUGIN_DIR/node_modules"

ln -sf "$SOURCE_DIR/main.js" "$PLUGIN_DIR/main.js"
ln -sf "$SOURCE_DIR/styles.css" "$PLUGIN_DIR/styles.css"
ln -sf "$SOURCE_DIR/manifest.json" "$PLUGIN_DIR/manifest.json"

# Native module resolves relative to its own path, so it cannot be a symlink
rm -rf "$PLUGIN_DIR/node_modules/node-pty"
cp -Rp "$SOURCE_DIR/node_modules/node-pty" "$PLUGIN_DIR/node_modules/node-pty"
chmod +x "$PLUGIN_DIR/node_modules/node-pty/prebuilds/"*/spawn-helper

echo "Installed to: $PLUGIN_DIR"
echo ""
echo "Restart Obsidian, then enable 'Claude Code' in Settings → Community Plugins."
