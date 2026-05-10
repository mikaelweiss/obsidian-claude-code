#!/bin/bash
# Install the plugin into the Obsidian vault for development

VAULT_DIR="$HOME/Library/Mobile Documents/iCloud~md~obsidian/Documents/Home"
PLUGIN_DIR="$VAULT_DIR/.obsidian/plugins/obsidian-claude-code"
SOURCE_DIR="$(cd "$(dirname "$0")" && pwd)"

# Create plugin directory in vault
mkdir -p "$PLUGIN_DIR/node_modules"

# Symlink build artifacts
ln -sf "$SOURCE_DIR/main.js" "$PLUGIN_DIR/main.js"
ln -sf "$SOURCE_DIR/styles.css" "$PLUGIN_DIR/styles.css"
ln -sf "$SOURCE_DIR/manifest.json" "$PLUGIN_DIR/manifest.json"

# Copy node-pty (native module needs to be a real copy, not symlink)
rm -rf "$PLUGIN_DIR/node_modules/node-pty"
cp -Rp "$SOURCE_DIR/node_modules/node-pty" "$PLUGIN_DIR/node_modules/node-pty"

echo "Installed to: $PLUGIN_DIR"
echo ""
echo "Restart Obsidian, then enable 'Claude Code' in Settings → Community Plugins."
