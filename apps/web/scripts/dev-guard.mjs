#!/usr/bin/env node
// Two `next dev` in one checkout share .next and delete each other's pages
// mid-compile (ENOENT on .next/server/app/.../page.js). If the port already
// answers, reuse that server instead of letting Next hop to the next port.

import { connect } from "node:net";

const port = Number(process.env.PORT ?? 3000);
const socket = connect(port, "localhost");
socket.on("connect", () => {
  console.error(`dev server already up on :${port}; reuse it. A separate worktree can set PORT.`);
  process.exit(1);
});
socket.on("error", () => process.exit(0));
