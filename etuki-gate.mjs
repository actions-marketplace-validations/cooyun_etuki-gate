#!/usr/bin/env node
const args = process.argv.slice(2);
if (args.some(arg => ['--test', '--baseline', '--current', '--model', '--ci-gate'].includes(arg))) {
  await import('./policy-gate.mjs');
} else {
  await import('./index.mjs');
}
