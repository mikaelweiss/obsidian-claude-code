import { Plugin, WorkspaceLeaf, ItemView, Platform } from "obsidian";
import { Terminal } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";

const VIEW_TYPE = "claude-code-terminal";

class ClaudeCodeView extends ItemView {
	private terminal: Terminal | null = null;
	private fitAddon: FitAddon | null = null;
	private ptyProcess: any = null;
	private resizeObserver: ResizeObserver | null = null;

	getViewType(): string {
		return VIEW_TYPE;
	}

	getDisplayText(): string {
		return "Claude Code";
	}

	getIcon(): string {
		return "terminal";
	}

	async onOpen(): Promise<void> {
		const container = this.containerEl.children[1] as HTMLElement;
		container.empty();
		container.addClass("claude-code-terminal-container");

		const terminalEl = container.createDiv({ cls: "claude-code-terminal" });
		terminalEl.style.height = "100%";
		terminalEl.style.width = "100%";

		this.terminal = new Terminal({
			cursorBlink: true,
			fontSize: 13,
			fontFamily: "'MesloLGS NF', Menlo, Monaco, 'Courier New', monospace",
			theme: {
				background: "#1e1e2e",
				foreground: "#cdd6f4",
				cursor: "#f5e0dc",
				selectionBackground: "#585b7066",
				black: "#45475a",
				red: "#f38ba8",
				green: "#a6e3a1",
				yellow: "#f9e2af",
				blue: "#89b4fa",
				magenta: "#f5c2e7",
				cyan: "#94e2d5",
				white: "#bac2de",
				brightBlack: "#585b70",
				brightRed: "#f38ba8",
				brightGreen: "#a6e3a1",
				brightYellow: "#f9e2af",
				brightBlue: "#89b4fa",
				brightMagenta: "#f5c2e7",
				brightCyan: "#94e2d5",
				brightWhite: "#a6adc8",
			},
		});

		this.fitAddon = new FitAddon();
		this.terminal.loadAddon(this.fitAddon);
		this.terminal.open(terminalEl);

		setTimeout(() => this.fitAddon?.fit(), 50);

		this.spawnPty();

		this.resizeObserver = new ResizeObserver(() => {
			this.fitAddon?.fit();
			if (this.ptyProcess && this.terminal) {
				try {
					this.ptyProcess.resize(this.terminal.cols, this.terminal.rows);
				} catch (_) {}
			}
		});
		this.resizeObserver.observe(terminalEl);
	}

	private getPluginDir(): string {
		const path = require("path");
		return path.join(
			(this.app.vault.adapter as any).basePath,
			".obsidian/plugins/obsidian-claude-code"
		);
	}

	private spawnPty(): void {
		if (!Platform.isDesktop) return;

		try {
			const path = require("path");
			const pty = require(path.join(this.getPluginDir(), "node_modules", "node-pty"));
			const shell = process.env.SHELL || "/bin/zsh";
			const vaultPath = (this.app.vault.adapter as any).basePath;

			this.ptyProcess = pty.spawn(shell, ["--login"], {
				name: "xterm-256color",
				cols: this.terminal?.cols || 80,
				rows: this.terminal?.rows || 24,
				cwd: vaultPath,
				env: {
					...process.env,
					TERM: "xterm-256color",
					COLORTERM: "truecolor",
				},
			});

			this.ptyProcess.onData((data: string) => {
				this.terminal?.write(data);
			});

			this.terminal?.onData((data: string) => {
				this.ptyProcess?.write(data);
			});

			this.terminal?.onResize(({ cols, rows }: { cols: number; rows: number }) => {
				try {
					this.ptyProcess?.resize(cols, rows);
				} catch (_) {}
			});

			setTimeout(() => {
				this.ptyProcess?.write("claude\n");
			}, 500);
		} catch (e: any) {
			this.terminal?.write(`\r\n\x1b[31mFailed to start terminal: ${e.message}\x1b[0m\r\n`);
			console.error("claude-code-plugin: pty spawn failed", e);
		}
	}

	sendToTerminal(text: string): void {
		this.ptyProcess?.write(text);
	}

	async onClose(): Promise<void> {
		this.resizeObserver?.disconnect();
		this.ptyProcess?.kill();
		this.terminal?.dispose();
		this.terminal = null;
		this.ptyProcess = null;
	}
}

export default class ClaudeCodePlugin extends Plugin {
	async onload(): Promise<void> {
		this.registerView(VIEW_TYPE, (leaf) => new ClaudeCodeView(leaf));

		this.addRibbonIcon("terminal", "Open Claude Code", () => {
			this.activateView();
		});

		this.addCommand({
			id: "open-claude-code",
			name: "Open Claude Code terminal",
			callback: () => this.activateView(),
		});

		this.addCommand({
			id: "send-current-note",
			name: "Send current note path to Claude Code",
			callback: () => this.sendCurrentNote(),
		});
	}

	async activateView(): Promise<void> {
		const { workspace } = this.app;

		let leaf: WorkspaceLeaf | null = null;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE);

		if (leaves.length > 0) {
			leaf = leaves[0];
		} else {
			leaf = workspace.getRightLeaf(false);
			if (leaf) {
				await leaf.setViewState({ type: VIEW_TYPE, active: true });
			}
		}

		if (leaf) {
			workspace.revealLeaf(leaf);
		}
	}

	private sendCurrentNote(): void {
		const file = this.app.workspace.getActiveFile();
		if (!file) return;

		const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE);
		if (leaves.length === 0) return;

		const view = leaves[0].view as ClaudeCodeView;
		view.sendToTerminal(file.path);
	}

	onunload(): void {
		this.app.workspace.detachLeavesOfType(VIEW_TYPE);
	}
}
