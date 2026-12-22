// A named group of checks with its own saved log.
import fs from 'node:fs';
import path from 'node:path';

export function createSuite(name, logDir) {
  const lines = [], checks = [];
  const started = Date.now();
  const suite = {
    name,
    data: {},
    log(message) {
      lines.push(message);
      console.log(`[${name}] ${message}`);
    },
    check(label, ok, detail = '') {
      checks.push({ label, ok: !!ok, detail });
      suite.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
      return !!ok;
    },
    /** Run `body`; a thrown error is one more failed check, not a lost run. */
    async run(body) {
      try {
        await body(suite);
      } catch (error) {
        suite.check('ran to completion', false, error.stack || error.message);
      }
      const ok = checks.every((c) => c.ok);
      suite.log(`${ok ? 'OK' : 'FAILED'} in ${((Date.now() - started) / 1000).toFixed(1)} s`);
      fs.mkdirSync(logDir, { recursive: true });
      fs.writeFileSync(path.join(logDir, `${name}.log`), `${lines.join('\n')}\n`);
      return { name, ok, checks, data: suite.data };
    }
  };
  return suite;
}
