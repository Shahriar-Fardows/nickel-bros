#!/usr/bin/env node
/**
 * The whole site, from one command.
 *
 * Nickel Bros is two programs: the Next app in nickel_bros/ and the
 * Express API in server/. Running it used to mean two terminals, two
 * `cd`s and remembering which port was which. This starts both and
 * puts their output in one place, each line told apart by its tag.
 *
 *   npm run dev          both
 *   npm run dev api      only the API
 *   npm run dev site     only the site
 *
 * Two things it deliberately will not do.
 *
 * It never kills what is already on a port. If something is answering
 * on 3000 or 5000 it leaves it alone, says so, and starts only the
 * other one — a dev server you have had running all afternoon is not
 * this script's to end.
 *
 * It never writes a .env. It checks for one and tells you what is
 * missing, because the API will not start without a database URL and
 * a silent failure three seconds in is a worse way to learn that.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SERVICES = [
  {
    key: "api",
    label: "api ",
    dir: "server",
    port: 5000,
    colour: "\u001b[38;5;214m", // amber, as on the site
    shows: 2,
    addresses: [{ label: "api", url: "http://localhost:5000/api/v1" }],
    needsEnv: ".env",
  },
  {
    key: "site",
    label: "site",
    dir: "nickel_bros",
    port: 3000,
    colour: "\u001b[38;5;39m",
    shows: 1,
    addresses: [
      { label: "Site", url: "http://localhost:3000" },
      { label: "admin panel", url: "http://admin.localhost:3000" },
    ],
    needsEnv: ".env.local",
  },
];

const DIM = "\u001b[2m";
const BOLD = "\u001b[1m";
const RED = "\u001b[31m";
const OFF = "\u001b[0m";

const say = (text) => process.stdout.write(`${text}\n`);

/**
 * The addresses, labelled and lined up.
 *
 * Written by whichever path reaches the end — the one that started
 * the servers and the one that found them already up — so the
 * command finishes the same way either way, and what you came for
 * is the last thing on the screen rather than the first thing to
 * scroll off it.
 */
function addresses(services) {
  const rows = [...services]
    .sort((a, b) => a.shows - b.shows)
    .flatMap((service) => service.addresses.map((a) => ({ ...a, service })));
  const width = Math.max(...rows.map((r) => r.label.length));
  say("");
  for (const row of rows) {
    say(
      `  ${row.label.padEnd(width)} ${DIM}:${OFF}  ${row.service.colour}${BOLD}${row.url}${OFF}`,
    );
  }
}

/** Is something already answering on this port? */
function inUse(port) {
  return new Promise((resolve) => {
    const socket = net
      .connect({ port, host: "127.0.0.1" })
      .on("connect", () => {
        socket.end();
        resolve(true);
      })
      .on("error", () => resolve(false));
    socket.setTimeout(700, () => {
      socket.destroy();
      resolve(false);
    });
  });
}

/** npm, spelt the way this platform spells it. */
function npm(args, cwd) {
  return spawn(process.platform === "win32" ? "npm.cmd" : "npm", args, {
    cwd,
    shell: process.platform === "win32",
    stdio: ["ignore", "pipe", "pipe"],
    env: { ...process.env, FORCE_COLOR: "1" },
  });
}

function install(service) {
  return new Promise((resolve, reject) => {
    say(`${DIM}installing ${service.dir}/node_modules — first run only${OFF}`);
    const child = npm(["install"], path.join(root, service.dir));
    child.stdout.on("data", (d) => process.stdout.write(d));
    child.stderr.on("data", (d) => process.stderr.write(d));
    child.on("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error(`npm install failed in ${service.dir}`)),
    );
  });
}

/* Each line gets its service's tag, so two streams in one terminal
   stay readable. Partial lines are held until their newline arrives,
   or a tag lands in the middle of a word. */
function tagged(service, stream, to) {
  let rest = "";
  stream.on("data", (chunk) => {
    const lines = (rest + chunk.toString()).split("\n");
    rest = lines.pop() ?? "";
    for (const line of lines) {
      to.write(`${service.colour}${service.label}${OFF} ${DIM}│${OFF} ${line}\n`);
    }
  });
  stream.on("end", () => {
    if (rest) to.write(`${service.colour}${service.label}${OFF} ${DIM}│${OFF} ${rest}\n`);
  });
}

async function main() {
  const asked = process.argv.slice(2).filter((a) => !a.startsWith("-"));
  const wanted = asked.length
    ? SERVICES.filter((s) => asked.includes(s.key))
    : SERVICES;

  if (!wanted.length) {
    say(`${RED}Unknown service.${OFF} Try: npm run dev, or npm run dev api, or npm run dev site`);
    process.exit(1);
  }

  /* Dependencies, then settings, then ports — in that order, because
     each one makes the next check worth running. */
  for (const service of wanted) {
    if (!existsSync(path.join(root, service.dir, "node_modules"))) {
      await install(service);
    }
  }

  const unset = wanted.filter(
    (s) => s.needsEnv && !existsSync(path.join(root, s.dir, s.needsEnv)),
  );
  if (unset.length) {
    say("");
    for (const s of unset) {
      say(`${RED}${s.dir}/${s.needsEnv} is missing.${OFF} Copy ${s.dir}/.env.example to it and fill it in.`);
    }
    say("");
    process.exit(1);
  }

  const running = [];
  const starting = [];
  for (const service of wanted) {
    (await inUse(service.port)) ? running.push(service) : starting.push(service);
  }

  for (const service of running) {
    say(`${service.colour}${service.label}${OFF} ${DIM}│${OFF} already up on ${service.port} — left alone`);
  }

  if (!starting.length) {
    say("");
    say(`${BOLD}Everything asked for is already running.${OFF}`);
    addresses(wanted);
    say("");
    return;
  }

  const children = [];
  let stopping = false;
  function stop(code) {
    if (stopping) return;
    stopping = true;
    for (const { child } of children) child.kill();
    setTimeout(() => process.exit(code), 150);
  }

  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));

  for (const service of starting) {
    const child = npm(["run", "dev"], path.join(root, service.dir));
    tagged(service, child.stdout, process.stdout);
    tagged(service, child.stderr, process.stderr);
    child.on("exit", (code) => {
      say(`${service.colour}${service.label}${OFF} ${DIM}│${OFF} stopped (${code})`);
      /* One of a pair falling over leaves the other half-useful, so
         the whole thing comes down together rather than pretending. */
      if (!stopping) stop(code ?? 1);
    });
    children.push({ service, child });
  }

  addresses(wanted);
  say("");
  say(`  ${DIM}ctrl-c stops the ones this command started${OFF}`);
  say("");

}

main().catch((error) => {
  say(`${RED}${error.message}${OFF}`);
  process.exit(1);
});
