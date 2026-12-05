/* Fortschritt am Beamer – Namen und Stand, ohne wrangler (Durable Object nachgebildet).
 * Start (im Ordner tests/): node --import ./cf-registrieren.mjs namen.test.mjs */
const { Raum } = await import('../worker/src/index.js');
let ok = 0, nok = 0;
const pruefe = (b, t) => { if (b) ok++; else { nok++; console.log('  ✗ ' + t); } };
const m = new Map();
const storage = {
  get: async (k) => structuredClone(m.get(k)), put: async (k, v) => { m.set(k, structuredClone(v)); },
  delete: async (k) => m.delete(k), deleteAll: async () => m.clear(), setAlarm: async () => {},
  list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)]))
};
const r = new Raum({ storage }, {});
await r.anlegen('S'.repeat(24), 3600000);
const mel = (o) => r.melden(Object.assign({ raum: '1234', geraeteId: 'geraet111', name: 'Lena', seite: 'ueb1', geloest: 6, gesamt: 6, status: 'fertig' }, o));
pruefe((await mel({})).ok, 'Lena meldet „fertig“');
pruefe((await mel({ geloest: 0, status: 'arbeitet' })).ok && (await storage.get('g:geraet111')).seiten.ueb1.geloest === 6, 'Übung neu geöffnet (0 von 6) → bleibt fertig');
let e = await mel({ geraeteId: 'geraet222', name: 'lena', geloest: 1, status: 'arbeitet' });
pruefe(!e.ok && e.grund === 'name' && e.vorhanden === 'Lena', 'zweites Handy „lena“ → Rückfrage');
e = await mel({ geraeteId: 'geraet222', name: 'lena', seite: 'ueb2', geloest: 2, gesamt: 5, status: 'arbeitet', bestaetigt: true });
const st = await r.stand('S'.repeat(24));
pruefe(e.ok && st.geraete.length === 1 && st.geraete[0].name === 'Lena' && st.geraete[0].seiten.ueb2.geloest === 2, '„Das bin ich“ → derselbe Eintrag (Name bleibt „Lena“)');
e = await mel({ geraeteId: 'geraet222', name: 'lena', seite: 'ueb2', geloest: 3, gesamt: 5, status: 'arbeitet' });
pruefe(e.ok && (await r.stand('S'.repeat(24))).geraete[0].seiten.ueb2.geloest === 3, 'zweites Handy meldet weiter in denselben Eintrag');
e = await mel({ geraeteId: 'geraet333', name: 'Lena K', geloest: 1, status: 'arbeitet' });
pruefe(e.ok && (await r.stand('S'.repeat(24))).geraete.length === 2, 'andere Lena mit Buchstaben → eigener Eintrag');
await r.entfernen('S'.repeat(24), 'geraet111');
e = await mel({ geraeteId: 'geraet222', name: 'lena', seite: 'ueb2', geloest: 4, gesamt: 5, status: 'arbeitet' });
pruefe(!e.ok && e.grund === 'entfernt', 'entfernt: auch das zweite Handy meldet nicht mehr');
console.log(`${ok} Prüfungen bestanden, ${nok} fehlgeschlagen`);
process.exit(nok ? 1 : 0);
