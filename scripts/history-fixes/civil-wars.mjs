// Civil wars and break-ups, in scripts/history-fixes.mjs format: [name, from, to, action].
//
// Unlike the other fix files these run AFTER the border changes are dated to the month
// (scripts/month-dates.mjs), so the rows they see already carry their final months and nothing
// moves them afterwards: every date here is exact. The source draws a civil war as one side's
// state with the other side missing (Soviet Russia is a blank hole in 1918–19) or swallowed by a
// neighbour (Serb-held Bosnia and Croatia inside Serbia's shape in 1992–95). Here each side that
// held land for months gets its own territory; front lines are one fixed shape per phase, not
// redrawn month by month.

import { SOMALILAND, ABKHAZIA, KARABAKH } from './outlines.mjs'

// ── Outlines ([lon, lat] corners) ──
// European Russia, the Baltic to the Urals: the land the Reds held (cut down by `within`/`under`).
const RED_HEARTLAND = [[22, 42.5], [57.5, 42.5], [57.5, 68], [22, 68]]
// Crimea, to the Perekop isthmus and the Kerch Strait.
const CRIMEA = [[32.3, 45.2], [32.3, 46.1], [33.55, 46.2], [34.0, 46.13], [34.9, 46.0], [35.3, 45.5], [36.65, 45.5], [36.65, 44.9], [34, 44.2], [33.2, 44.3]]
// A box around Crimea, sea included.
const CRIMEA_BOX = [[32.2, 44.2], [32.2, 46.05], [33.5, 46.25], [34.2, 46.2], [35.0, 46.1], [35.4, 45.6], [36.62, 45.55], [36.62, 44.8], [34, 44.1]]
// East of Lake Baikal to the Pacific: Transbaikal, the Amur and Primorye.
const FAR_EAST = [
  [103, 49.5], [103.6, 51.6], [106, 52.8], [109, 54.2], [110, 55.9], [114, 56.9], [120, 56.5], [126, 55.7], [131, 56], [135, 55.2],
  [138.5, 54.6], [142, 54], [142, 45], [134, 42], [130, 42], [128, 48], [120, 48], [115, 48.5], [108, 48.5],
]
// Western Herzegovina and the Livno–Tomislavgrad plateau, held by the Bosnian Croats.
const HERZEG_BOSNIA = [
  [16.4, 43.95], [16.6, 43.95], [17.05, 43.92], [17.35, 43.85], [17.6, 43.78], [17.7, 43.6], [17.85, 43.42], [17.95, 43.2], [18.05, 43.05],
  [17.95, 42.9], [17.75, 42.85], [17.5, 42.8], [16.9, 43.3], [16.5, 43.6],
]
// Baranja and the Danube bank from Dalj to Ilok: what the Krajina Serbs still held after August 1995.
const EAST_SLAVONIA = [
  [18.42, 45.74], [18.4, 46.0], [19.2, 46.0], [19.5, 45.3], [19.5, 45.0], [19.05, 45.0], [18.95, 45.15], [18.9, 45.28], [18.85, 45.45],
  [18.78, 45.53], [18.6, 45.6],
]

// Spain. South-western Andalusia and Extremadura, Nationalist from the first weeks (Seville, Cádiz, Córdoba, Granada, Badajoz, Toledo).
const SPAIN_SW = [
  [-7.6, 35.9], [-7.6, 39.6], [-5.6, 39.6], [-4.9, 39.95], [-4.0, 39.95], [-4.0, 39.75], [-5.0, 39.45], [-5.4, 38.95], [-5.9, 38.9], [-5.9, 38.4],
  [-5.3, 38.1], [-4.75, 37.95], [-4.4, 37.75], [-4.3, 37.45], [-3.9, 37.35], [-3.45, 37.3], [-3.45, 35.9],
]
// The Republic's northern strip (Asturias, Santander, Biscay), lost by October 1937.
const SPAIN_NORTH = [[-9.5, 42.6], [-1.5, 42.6], [-1.5, 44.3], [-9.5, 44.3]]
// What the Republic held after the Nationalists reached the sea in April 1938: Madrid to Valencia and Almería…
const SPAIN_CENTRE = [
  [-3.78, 40.5], [-3.3, 41.0], [-2.5, 40.95], [-1.9, 40.6], [-1.3, 40.25], [-0.9, 40.0], [-0.4, 39.95], [0.3, 39.9], [0.5, 39.0], [0.0, 37.5],
  [-2.0, 36.3], [-3.4, 36.5], [-3.4, 36.7], [-3.3, 37.3], [-3.9, 37.7], [-4.6, 38.0], [-5.0, 38.6], [-5.0, 39.3], [-4.3, 39.6], [-3.95, 39.85], [-3.8, 40.1],
]
// …and Catalonia behind the Ebro and the Segre, until January–February 1939.
const CATALONIA = [[0.3, 40.55], [0.35, 41.0], [0.5, 41.4], [0.85, 41.6], [0.95, 42.2], [0.75, 42.75], [3.5, 42.9], [3.5, 40.5]]
const IBERIA = [-10, 35.9, 3.4, 44] // the mainland (not the Balearics, Canaries or Morocco)
const SPAIN = ['Francoist Spain', 1940]
// Katanga province, and the former Eastern Region of Nigeria with the Igbo heartland Biafra was reduced to.
const KATANGA = [[21.75, -13.7], [21.75, -10.3], [22.4, -9.6], [23.6, -8.5], [24.3, -7.3], [25.0, -6.3], [26.0, -5.4], [27.6, -4.9], [29.6, -4.7], [30.9, -5.0], [31.0, -8.6], [30.0, -13.7]]
const BIAFRA = [[6.72, 6.7], [6.6, 5.3], [6.4, 4.6], [6.0, 4.2], [7.0, 4.0], [8.6, 4.3], [9.6, 5.5], [9.6, 6.9], [8.9, 7.0], [7.6, 7.05], [6.9, 6.95]]
const BIAFRA_CORE = [[6.8, 6.2], [7.9, 6.1], [8.0, 5.3], [7.5, 4.95], [6.9, 5.1], [6.75, 5.6]]

export default [
  // ── Russian Civil War, 1917–1922 ──
  // The source has one 'Russian Republic' until 1919 with the Bolshevik heartland left blank, then
  // a single Soviet state from 1920: no Whites, no Far Eastern Republic, and a 'USSR' from 1921.
  ['Russian Republic', '1917-11', '1918-02', { rename: 'Soviet Russia' }], // October Revolution, 7 November 1917
  // Until the Czechoslovak Legion's revolt (May–June 1918) the Soviets held nearly all of Russia.
  ['Russian Republic', '1918-03', '1918-05', { drop: true }],
  ['Russian Republic', '1918-03', '1918-05', { restore: 1917, as: 'Soviet Russia', under: true }],
  // From then on the source's shape is the anti-Bolshevik side: Siberia, the Urals, the Don and Kuban, the North.
  ['Russian Republic', '1918-06', '1918-10', { rename: 'White movement' }], // Komuch, the Siberian governments, the Volunteer Army
  ['Russian Republic', '1918-11', '1919-12', { rename: 'Russian State' }], // Kolchak, Supreme Ruler from 18 November 1918; Denikin recognised him
  // …and the hole in it is Soviet Russia, which also took over the land Germany left in November 1918.
  ['Russian Republic', '1918-06', '1919-12', { draw: RED_HEARTLAND, within: ['Russian Empire', 1913], under: true, as: 'Soviet Russia' }],
  // German-held Crimea is traced a little differently from Russia's coast: without this the two
  // leave a ring of Soviet slivers around it, which the map then fills in.
  ['Soviet Russia', '1918-03', '1918-10', { draw: CRIMEA_BOX, sea: true, eraseFrom: ['Soviet Russia'] }],
  // German-occupied Ukraine was a state of its own (Brest-Litovsk, February 1918), not Germany.
  ["Ukrainian People's Republic", '1918-03', '1918-04', { restore: 1919, within: ['German Empire', 1918] }],
  ["Ukrainian People's Republic", '1918-05', '1918-10', { restore: 1919, within: ['German Empire', 1918], as: 'Ukrainian State' }], // Skoropadsky's Hetmanate, 29 April – December 1918
  ['German Empire', '1918-11', '1919-12', { parts: [20.5, 55.6, 28.5, 58.2], rename: 'Republic of Latvia', member: '' }], // Latvia declared independence 18 November 1918
  // 1920: the Whites are beaten everywhere but Crimea (Wrangel, until mid-November 1920).
  ['Republics of the Soviet Union', '1920-01', '1920-10', { draw: CRIMEA, within: ['Russian Empire', 1913], as: 'South Russia', wikidata: null, member: '' }],
  // The Far Eastern Republic: a buffer state between Soviet Russia and Japan, 6 April 1920 – 15 November 1922.
  ['Republics of the Soviet Union', '1920-04', '1922-10', { draw: FAR_EAST, within: ['Union of Soviet Socialist Republics', 1924], as: 'Far Eastern Republic', wikidata: null, member: '' }],
  // The last White government, at Vladivostok: 26 May 1921 – 25 October 1922 (the source keeps it until 1923).
  ['Provisional Priamurye Government', '1921-05', '1922-10', { restore: 1923 }],
  ['Provisional Priamurye Government', '1922-11', '1923-12', { drop: true }],
  ['Union of Soviet Socialist Republics', '1922-11', '1923-12', { restore: 1924 }], // …and its land is Soviet afterwards
  // The Soviet Union was only founded on 30 December 1922.
  ['Republics of the Soviet Union', 1920, 1922, { rename: 'Soviet Russia' }],
  ['Union of Soviet Socialist Republics', 1920, '1922-11', { rename: 'Soviet Russia' }],

  // ── Break-up of Yugoslavia, 1991–1998 ──
  // The source keeps Yugoslavia whole until 1992 and then draws Serb-held Croatia and Bosnia as
  // part of Serbia and Montenegro.
  ['Republic of Slovenia', '1991-06', '1992-02', { restore: 1993 }], // independence declared 25 June 1991
  ['Republic of Croatia', '1991-06', '1991-11', { restore: 1996 }], // independence declared 25 June 1991
  ['Republic of Croatia', '1991-12', '1992-02', { restore: 1993 }], // …a quarter of it Serb-held by the end of 1991
  ['Former Yugoslav Republic of Macedonia', '1991-09', '1992-02', { restore: 1993 }], // independence referendum 8 September 1991
  ['Federal Republic of Yugoslavia', '1991-12', '1995-07', { restore: 1993, within: ['Republic of Croatia', 1996], as: 'Republic of Serbian Krajina', wikidata: null, member: '' }], // proclaimed 19 December 1991; overrun in Operation Storm, August 1995
  ['Bosnia and Herzegovina', '1992-03', '1992-03', { restore: 1996 }], // independent 3 March 1992, whole until the war began in April
  ['Federal Republic of Yugoslavia', '1992-03', '1992-03', { rename: 'Socialist Federal Republic of Yugoslavia' }], // the Federal Republic was proclaimed 27 April 1992
  ['Federal Republic of Yugoslavia', '1992-04', '1995-11', { restore: 1993, within: ['Bosnia and Herzegovina', 1996], as: 'Republika Srpska', wikidata: null, member: '' }], // the Bosnian Serb republic, at war April 1992 – Dayton
  ['Republika Srpska', '1992-04', '1995-11', { draw: HERZEG_BOSNIA, within: ['Bosnia and Herzegovina', 1996], as: 'Herzeg-Bosnia', wikidata: null, member: '' }], // the Bosnian Croat republic (the source gives its land to the Serbs)
  ['Bosnia and Herzegovina', '1995-12', '1995-12', { restore: 1996 }], // Dayton Agreement signed 14 December 1995: one state again
  ['Republic of Croatia', '1995-08', '1995-12', { restore: 1996 }], // Operation Storm, 4–7 August 1995
  ['Republic of Croatia', '1995-08', '1998-01', { draw: EAST_SLAVONIA, within: ['Republic of Croatia', 1996], as: 'Eastern Slavonia, Baranja and Western Syrmia', wikidata: null, member: '' }], // Serb-held, under the UN from 1996; handed back to Croatia 15 January 1998

  // ── Spanish Civil War, July 1936 – March 1939 ──
  // The source has both sides from January 1936 with one front for the whole war (the Republic
  // holding Seville and the north to the end), then all of Spain Francoist from January 1939.
  ['Spanish Nationalists', '1936-01', '1936-06', { drop: true }], // the rising began 17 July 1936
  ['Second Spanish Republic', '1936-01', '1936-06', { restore: 1935 }],
  ['Second Spanish Republic', '1936-07', '1938-12', { draw: SPAIN_SW, sea: true, eraseFrom: ['Second Spanish Republic'] }],
  // Spanish Morocco, the Canaries and the colonies were Nationalist from the start.
  ...[[-19, 27, -13, 30], [-18, 20, -1, 35.89], [5, -2, 12, 4]].map((box) => ['Second Spanish Republic', '1936-07', '1938-12', { parts: box, drop: true }]),
  ['Second Spanish Republic', '1937-11', '1938-12', { draw: SPAIN_NORTH, sea: true, eraseFrom: ['Second Spanish Republic'] }], // Gijón fell 21 October 1937
  ['Second Spanish Republic', '1938-04', '1938-12', { parts: IBERIA, drop: true }], // the Nationalists reached the sea at Vinaròs, 15 April 1938
  ['Second Spanish Republic', '1938-04', '1939-03', { draw: SPAIN_CENTRE, within: SPAIN, wikidata: null, member: '' }], // Madrid fell 28 March 1939
  ['Second Spanish Republic', '1938-04', '1939-01', { draw: CATALONIA, within: SPAIN, wikidata: null, member: '' }], // Barcelona fell 26 January 1939
  // The Nationalists hold the rest: one territory, whatever the Republic has left.
  ['Spanish Nationalists', '1936-07', '1938-12', { parts: IBERIA, drop: true }],
  ['Francoist Spain', '1936-07', '1938-12', { restore: 1940, under: true, as: 'Spanish Nationalists' }],

  // ── Indochina, 1953–1955 ──
  // The source keeps French Indochina whole until 1956.
  ['Kingdom of Laos', '1953-11', '1955-12', { restore: 1956 }], // independent 22 October 1953
  ['Kingdom of Cambodia', '1953-11', '1955-12', { restore: 1956 }], // independent 9 November 1953
  ['Democratic Republic of Vietnam', '1954-08', '1955-12', { restore: 1956 }], // Geneva Accords, 21 July 1954: Vietnam divided at the 17th parallel
  ['Republic of Vietnam', '1954-08', '1955-09', { restore: 1956, as: 'State of Vietnam', wikidata: null }],
  ['Republic of Vietnam', '1955-10', '1955-12', { restore: 1956 }], // republic proclaimed 26 October 1955
  ['French Indochina', '1954-08', '1955-12', { parts: [100, 8, 110, 24], drop: true }],

  // ── Breakaway regions the source lacks (drawn inside their country: src/breakaways.js) ──
  ['State of Katanga', '1960-07', '1962-12', { draw: KATANGA, within: ['Democratic Republic of the Congo', 1961], wikidata: null, member: '' }], // seceded 11 July 1960, ended 15 January 1963
  ['Biafra', '1967-05', '1968-05', { draw: BIAFRA, within: ['Federal Republic of Nigeria', 1968], wikidata: null, member: '' }], // declared 30 May 1967
  ['Biafra', '1968-06', '1969-12', { draw: BIAFRA_CORE, within: ['Federal Republic of Nigeria', 1968], wikidata: null, member: '' }], // surrendered 15 January 1970
  ['Turkish Federated State of Cyprus', '1974-08', '1975-12', { restore: 1977 }], // Turkey's invasion, July–August 1974 (the source starts it in 1976)
  ['Somaliland', '1991-05', 1999, { draw: SOMALILAND, within: ['Somalia', 1995], wikidata: null, member: '' }], // declared independence 18 May 1991
  ['Abkhazia', '1993-10', 1999, { draw: ABKHAZIA, within: ['Georgia', 1995], wikidata: null, member: '' }], // Sukhumi fell 27 September 1993
  ['Republic of Artsakh', '1994-05', 1999, { draw: KARABAKH, within: ['Republic of Azerbaijan', 1995], wikidata: null, member: '' }], // ceasefire 12 May 1994
  // Kosovo under the UN (UNMIK) after the Kosovo War (Yugoslav forces withdrew in June 1999); continued
  // to 2008 in scripts/history-fixes/modern.mjs. The edges with Albania and Macedonia overshoot, and are
  // kept to Yugoslavia's.
  ['Kosovo (UN administration)', '1999-06', 1999, { within: ['Federal Republic of Yugoslavia', 1999], wikidata: null, member: '', draw: [
    [19.95, 42.5], [20.03, 42.62], [20.1, 42.7], [20.2, 42.77], [20.35, 42.83], [20.45, 42.9], [20.55, 43.0], [20.65, 43.12],
    [20.8, 43.27], [20.95, 43.17], [21.1, 43.1], [21.25, 43.05], [21.45, 42.93], [21.6, 42.8], [21.78, 42.69], [21.72, 42.55],
    [21.6, 42.4], [21.65, 42.1], [21.0, 42.0], [20.55, 41.75], [20.4, 42.05], [20.2, 42.3],
  ] }],
]
