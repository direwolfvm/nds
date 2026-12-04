import { loadContent } from "../src/lib/content";
import { validate } from "../src/lib/validate";

const c = loadContent(process.cwd(), true);
const errs = validate(c);
if (errs.length) { console.error(errs.map((e) => `  x ${e}`).join("\n")); console.error(`\n${errs.length} problem(s).`); process.exit(1); }
console.log(`Content OK: ${c.events.length} events, ${c.puzzles.length} puzzles, ${c.messages.length} messages, ${c.shipments.length} shipments, ${c.products.length} products, ${c.media.length} media.`);
