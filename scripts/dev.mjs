import { spawn, spawnSync } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const backendDir = join(root, "backend");
const frontendDir = join(root, "frontend");
const isWindows = process.platform === "win32";
const npm = isWindows ? "npm.cmd" : "npm";

const backendPort = process.env.BACKEND_PORT || "8000";
const frontendPort = process.env.FRONTEND_PORT || "5174";

const children = [];
let shuttingDown = false;

function log(message) {
  console.log(`[autovia] ${message}`);
}

function fail(message) {
  console.error(`[autovia] ${message}`);
  process.exit(1);
}

function ensureEnv(dir) {
  const example = join(dir, ".env.example");
  const target = join(dir, ".env");
  if (!existsSync(target) && existsSync(example)) {
    copyFileSync(example, target);
    log(`created ${relative(root, target).split("\\").join("/")}`);
  }
}

function commandWorks(command, args) {
  return spawnSync(command, args, { stdio: "ignore", shell: isWindows }).status === 0;
}

function pickBasePython() {
  const candidates = isWindows
    ? [["python", []], ["py", ["-3"]]]
    : [["python3", []], ["python", []]];

  for (const [command, args] of candidates) {
    if (commandWorks(command, [...args, "--version"])) return { command, args };
  }
  fail("Python 3.11+ was not found. Install Python 3.11 or newer.");
}

function setupBackendPython() {
  const venvPython = join(backendDir, isWindows ? ".venv\\Scripts\\python.exe" : ".venv/bin/python");
  if (!existsSync(venvPython)) {
    const base = pickBasePython();
    log("creating backend/.venv …");
    const result = spawnSync(base.command, [...base.args, "-m", "venv", ".venv"], {
      cwd: backendDir,
      stdio: "inherit",
    });
    if (result.status !== 0) fail("Could not create backend/.venv.");
  }
  return { command: venvPython, args: [] };
}

function ensureBackendDependencies(python) {
  const check = spawnSync(
    python.command,
    [
      ...python.args,
      "-c",
      "import fastapi, uvicorn, sqlalchemy, pydantic, pydantic_settings, " +
        "email_validator, jwt, bcrypt, multipart, dotenv, httpx, alembic",
    ],
    { cwd: backendDir, stdio: "ignore" },
  );
  if (check.status === 0) return;

  log("installing backend dependencies (pip install -r requirements.txt) …");
  const result = spawnSync(
    python.command,
    [...python.args, "-m", "pip", "install", "-r", "requirements.txt"],
    { cwd: backendDir, stdio: "inherit" },
  );
  if (result.status !== 0) fail("pip install -r requirements.txt failed.");
}

function ensureFrontendDependencies() {
  const viteBin = join(frontendDir, "node_modules", ".bin", isWindows ? "vite.cmd" : "vite");
  if (existsSync(viteBin)) return;

  log("installing frontend dependencies (npm ci) …");
  const result = spawnSync(npm, ["ci"], {
    cwd: frontendDir,
    stdio: "inherit",
    shell: isWindows,
  });
  if (result.status !== 0) fail("npm ci failed.");
}

function ensureDatabase(python) {
  if (existsSync(join(backendDir, "autovia.db"))) return;

  log("creating the demo database (seed.py) …");
  const result = spawnSync(python.command, [...python.args, "seed.py"], {
    cwd: backendDir,
    stdio: "inherit",
  });
  if (result.status !== 0) fail("seed.py failed.");
}

function pipe(prefix, stream, target) {
  let buffer = "";
  stream.on("data", (chunk) => {
    buffer += chunk.toString();
    const lines = buffer.split(/\r?\n/);
    buffer = lines.pop() ?? "";
    for (const line of lines) target.write(`[${prefix}] ${line}\n`);
  });
  stream.on("end", () => {
    if (buffer) target.write(`[${prefix}] ${buffer}\n`);
  });
}

function start(label, command, args, cwd, env = {}) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: ["inherit", "pipe", "pipe"],
    shell: isWindows && command === npm,
  });

  children.push(child);
  pipe(label, child.stdout, process.stdout);
  pipe(label, child.stderr, process.stderr);

  child.on("exit", (code, signal) => {
    if (shuttingDown) return;
    console.error(`[autovia] ${label} stopped (${signal ?? code}). Shutting down.`);
    shutdown(code ?? 1);
  });
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.pid) continue;
    if (isWindows) {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGTERM");
    }
  }

  setTimeout(() => process.exit(code), 250);
}

process.on("SIGINT", () => shutdown(0));
process.on("SIGTERM", () => shutdown(0));

ensureEnv(backendDir);
ensureEnv(frontendDir);

const python = setupBackendPython();
ensureBackendDependencies(python);
ensureFrontendDependencies();
ensureDatabase(python);

const corsOrigins = process.env.CORS_ORIGINS ?? [
  `http://localhost:${frontendPort}`,
  `http://127.0.0.1:${frontendPort}`,
  "http://localhost:4173",
  "http://127.0.0.1:4173",
].join(",");

log(`starting backend on http://127.0.0.1:${backendPort}`);
start(
  "backend",
  python.command,
  [
    ...python.args,
    "-m",
    "uvicorn",
    "app.main:app",
    "--host",
    "127.0.0.1",
    "--port",
    backendPort,
    "--reload",
  ],
  backendDir,
  { CORS_ORIGINS: corsOrigins },
);

log(`starting frontend on http://localhost:${frontendPort}`);
start("frontend", npm, ["run", "dev", "--", "--host", "127.0.0.1", "--port", frontendPort], frontendDir);

log("both services are starting – press Ctrl+C to stop them");
