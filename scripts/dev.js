// Starts the backend (server/, port 5001) and the frontend (client/, port 3000) together.
// Ctrl+C stops both.
const { spawn } = require("child_process");
const path = require("path");

const root = path.join(__dirname, "..");
const npm = process.platform === "win32" ? "npm.cmd" : "npm";

const apps = [
  { name: "server", cwd: path.join(root, "server"), args: ["run", "dev"], env: {} },
  {
    name: "client",
    cwd: path.join(root, "client"),
    args: ["start"],
    // Point the local frontend at the local backend instead of the live one, and don't auto-open a tab.
    env: { REACT_APP_API_URL: process.env.REACT_APP_API_URL || "http://localhost:5001/api", BROWSER: "none" }
  }
];

const children = apps.map(({ name, cwd, args, env }) => {
  const child = spawn(npm, args, {
    cwd,
    env: { ...process.env, ...env },
    shell: process.platform === "win32"
  });
  const prefix = `[${name}] `;
  const pipe = (stream, out) =>
    stream.on("data", (data) =>
      data.toString().split(/\r?\n/).filter(Boolean).forEach((line) => out.write(prefix + line + "\n"))
    );
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on("exit", (code) => {
    console.log(`${prefix}exited with code ${code}`);
    shutdown();
  });
  return child;
});

let stopping = false;
function shutdown() {
  if (stopping) return;
  stopping = true;
  children.forEach((child) => {
    if (child.exitCode !== null) return;
    if (process.platform === "win32") spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"]);
    else child.kill("SIGINT");
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

console.log("Starting backend on http://localhost:5001 and frontend on http://localhost:3000 ...");
