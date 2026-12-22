// Run before every release: stamps version.json so browsers fetch the new files.
import fs from 'fs'; import { createHash } from 'crypto'; process.chdir(new URL('..', import.meta.url).pathname);
const files = ['index.html', ...['js', 'img'].flatMap(d => fs.readdirSync(d).sort().map(f => d + '/' + f)), 'music/menu.mp3'], h = createHash('sha256'); for (const f of files) h.update(fs.readFileSync(f)); fs.writeFileSync('version.json', JSON.stringify({ v: h.digest('hex').slice(0, 12), files }) + '\n'); console.log(fs.readFileSync('version.json', 'utf8'));
