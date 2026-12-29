const {execFileSync}=require('node:child_process');
const path=require('node:path');
const dir=path.resolve(__dirname,'..');
const test=(name,...args)=>execFileSync(process.execPath,['scripts/'+name,...args],{cwd:dir,stdio:'inherit'});
for(const g of ['astral','prism','convergence','lamplighters']) test('check-'+g+'.cjs');
for(const check of ['scores','rooms']) test('check-'+check+'.mjs');
for(const g of ['verify-world','verify-annex','verify-menu','check-bosses']) test('vesperfall/'+g+'.cjs','dist/client/vesperfall');
test('vesperfall/verify-levels.cjs','dist/client/vesperfall/realm/levels.js');

test('check-hyperway.cjs');
test('check-hyperway-menu.cjs');
test('check-ghosts.mjs');

test('check-riftburn.cjs');
test('balance-rift.cjs','dist/client/riftburn','1','patterns');
test('balance-rift.cjs','dist/client/riftburn','2','tour');

test('check-planet.mjs');
