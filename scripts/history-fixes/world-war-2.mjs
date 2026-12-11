// World War II in Europe and North Africa, in scripts/history-fixes.mjs format: [name, from, to, action].
//
// Applied after the border changes are dated to the month, like civil-wars.mjs, so every date here
// is exact. The source has one shape per state per year, drawn as the year ended: its 1940 Germany
// already reaches from Norway to the Pyrenees, and it has no shapes at all for some of the war's
// phases (Vichy France after 1942, the two Italies of 1943–45). scripts/history-fixes/months.mjs
// starts the 1940 rows with the fall of France and the 1941 rows with the Balkan campaign; this
// file draws what lies between, one fixed shape per phase.

// Metropolitan France without Corsica, and Corsica.
const FRANCE = [[-5.5, 41.3], [8.3, 41.3], [8.3, 51.5], [-5.5, 51.5]]
const CORSICA = [[8.45, 41.3], [9.7, 41.3], [9.7, 43.1], [8.45, 43.1]]
const FRANCE_AND_CORSICA = [[-5.5, 41.3], [9.7, 41.3], [9.7, 51.5], [-5.5, 51.5]]
// Libya (Tripolitania, Cyrenaica and the Fezzan).
const LIBYA = [[9.3, 33.3], [25, 33.3], [25, 19.5], [9.3, 19.5]]
// Western New Guinea (Dutch New Guinea), to the border with Papua at 141°E.
const WEST_NEW_GUINEA = [[130.5, 0], [141.02, 0], [141.02, -9.2], [130.5, -9.2]]

export default [
  // ── Poland, September 1939 – May 1940 ──
  // Invaded by Germany on 1 September and the Soviet Union on 17 September; Warsaw fell on 28 September.
  ['Nazi Germany', '1939-09', '1940-05', { restore: 1940, within: ['Second Polish Republic', 1939] }],
  ['Union of Soviet Socialist Republics', '1939-09', '1940-05', { restore: 1940, within: ['Second Polish Republic', 1939] }],
  ['Second Polish Republic', '1939-09', '1940-05', { drop: true }],

  // ── The Winter War: Finland cedes Karelia, 12 March 1940 ──
  ['Republic of Finland', '1940-01', '1940-02', { restore: 1939 }],
  ['Union of Soviet Socialist Republics', '1940-03', '1940-05', { restore: 1940, within: ['Republic of Finland', 1939] }],

  // ── France ──
  // After Germany occupied the southern zone (November 1942) Vichy still governed it, until the
  // Liberation (Paris, 25 August 1944). Its shape stays the 1942 one; the source gives all of France
  // to Germany from 1943.
  ['Vichy France', '1943-01', '1944-08', { draw: FRANCE, within: ['Vichy France', 1942] }],
  // Corsica: Italian-occupied from November 1942, freed by the Free French in October 1943.
  ['Free French', '1943-10', '1944-08', { draw: CORSICA }],
  // The Provisional Government in liberated France (the source starts the Fourth Republic in 1945, and
  // until May 1945 draws only scraps of it, leaving Paris German).
  ['French Fourth Republic', '1944-09', '1945-04', { draw: FRANCE_AND_CORSICA, within: ['French Fourth Republic', 1945] }],

  // ── Italy, September 1943 – April 1945 ──
  // After the armistice (8 September 1943) the north was Mussolini's Italian Social Republic under
  // German occupation, the south the Kingdom of Italy with the Allies. The source draws the north as
  // Germany and leaves the south blank.
  ['Kingdom of Italy', '1943-10', '1945-04', { restore: 1945, within: ['Nazi Germany', 1944], as: 'Italian Social Republic', member: '', wikidata: null }],
  ['Kingdom of Italy', '1943-10', '1945-04', { restore: 1945, under: true }],

  // ── Libya ──
  // An Italian colony until the Allies took Tripoli (January 1943); then under British military
  // administration until independence (December 1951). The source leaves Cyrenaica blank from 1941.
  ['Italian Africa', '1941-01', '1942-12', { draw: LIBYA, under: true }],
  ['British Africa', '1943-01', '1951-11', { draw: LIBYA, under: true, member: '(British Empire)' }],

  // ── Dutch New Guinea, 1943–45 ──
  // Partly occupied by Japan; the source leaves the rest blank. The Dutch held the south (Merauke) throughout.
  ['Dutch East Indies', '1943-01', '1945-12', { draw: WEST_NEW_GUINEA, under: true, member: '(Netherlands)' }],
]
