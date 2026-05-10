import esbuild from "esbuild";
import process from "process";
import fs from "fs";
import path from "path";

const prod = process.argv[2] === "production";

const copyXtermCss = {
	name: "copy-xterm-css",
	setup(build) {
		build.onEnd(() => {
			const src = path.resolve("node_modules/@xterm/xterm/css/xterm.css");
			const dest = path.resolve("styles.css");
			if (fs.existsSync(src)) {
				fs.copyFileSync(src, dest);
			}
		});
	},
};

const context = await esbuild.context({
	entryPoints: ["src/main.ts"],
	bundle: true,
	external: ["obsidian", "electron", "node-pty", "path", "fs", "os", "child_process", "process", "util", "events", "stream", "net"],
	format: "cjs",
	target: "es2018",
	logLevel: "info",
	sourcemap: prod ? false : "inline",
	treeShaking: true,
	outfile: "main.js",
	plugins: [copyXtermCss],
	define: {
		"process.env.NODE_ENV": JSON.stringify(prod ? "production" : "development"),
	},
});

if (prod) {
	await context.rebuild();
	process.exit(0);
} else {
	await context.watch();
}
