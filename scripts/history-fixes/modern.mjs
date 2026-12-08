// Corrections to the OpenHistoricalMap data (2000–2024), applied by scripts/build-ohm.mjs. Same
// format as the other files here (see scripts/history-fixes.mjs). Each month shows the map at the
// end of that month; outlines are approximate (front lines to within a few km) and are kept inside
// the country they are taken from.
//
// De facto control is shown, as for Crimea (Russian from 2014 in OHM): breakaway states that held
// their land for the whole period, and the parts of Ukraine Russia occupied.

import { SOMALILAND, ABKHAZIA, KARABAKH } from './outlines.mjs'

const UA = ['Ukraine', 2013]

// Front lines in Ukraine, north to south, as they stood at the end of each year. East of the line
// (up to the Russian border, drawn generously: the outline is kept inside Ukraine) is occupied.
const FAR_EAST = [[40.8, 46.6], [40.8, 50.6]]
const SOUTH_COAST = [[31.4, 46.45], [31.4, 46.25], [33.3, 46.25], [33.9, 46.22], [34.9, 46.1], [36.5, 46.45], [38.4, 46.9]]
const DNIPRO = [ // from Vasylivka down the Kakhovka reservoir and the Dnipro to the Kinburn spit
  [35.35, 47.47], [35.15, 47.62], [34.6, 47.53], [34.2, 47.3], [33.9, 47.1], [33.45, 46.8], [33.0, 46.66],
  [32.6, 46.62], [32.3, 46.52], [31.6, 46.55],
]
const FRONT_2022 = [ // after the Kharkiv and Kherson counter-offensives (Sept–Nov 2022)
  [38.6, 50.6], [38.05, 49.95], [38.0, 49.6], [38.05, 49.35], [38.12, 49.05], [38.17, 48.85], [38.08, 48.6],
  [37.95, 48.35], [37.8, 48.16], [37.68, 48.04], [37.55, 47.95], [37.4, 47.75], [36.9, 47.62], [36.4, 47.5],
  [35.9, 47.42],
]
const FRONT_2023 = [ // Bakhmut taken in May 2023, Marinka in December
  [38.6, 50.6], [38.05, 49.95], [38.0, 49.6], [38.05, 49.35], [38.12, 49.05], [38.12, 48.85], [37.93, 48.6],
  [37.9, 48.35], [37.8, 48.16], [37.62, 48.04], [37.45, 47.95], [37.4, 47.75], [36.9, 47.62], [36.4, 47.5],
  [35.9, 47.42],
]
const FRONT_2024 = [ // Avdiivka (Feb), Vuhledar (Oct), Selydove (Oct) taken; Kurakhove and Pokrovsk's approaches
  [38.6, 50.6], [37.95, 49.95], [37.75, 49.7], [37.9, 49.4], [38.05, 49.1], [38.05, 48.85], [37.88, 48.6],
  [37.78, 48.42], [37.4, 48.3], [37.25, 48.15], [37.2, 47.95], [37.12, 47.78], [36.85, 47.75], [36.4, 47.5],
  [35.9, 47.42],
]

export default [
  // --- Ukraine ---
  // OHM keeps Crimea in Ukraine's shape after Russia's 2014 annexation and relies on drawing order;
  // cut it out so Russia's Crimea is the only one, whatever order the shapes end up in.
  ['Crimea', '2014-03', 2024, { within: UA, eraseFrom: ['Ukraine'], draw: [[32.3, 46.05], [33.4, 46.2], [34.0, 46.22], [34.9, 46.1], [36.8, 45.6], [36.8, 44.2], [32.3, 44.2]] }],
  // April 2014 – February 2022: the Russian-backed "people's republics" (proclaimed April 2014),
  // drawn behind the 2015 Minsk II contact line throughout.
  ["Donetsk People's Republic", '2014-04', '2022-02', { within: UA, wikidata: 'Q16150196', draw: [
    [40.8, 48.75], [39.5, 48.62], [39.0, 48.55], [38.7, 48.58], [38.45, 48.52], [38.36, 48.36], [38.0, 48.36],
    [37.85, 48.18], [37.73, 48.06], [37.6, 47.97], [37.66, 47.75], [37.85, 47.45], [37.75, 47.07], [37.6, 46.6], [40.8, 46.6],
  ] }],
  ["Luhansk People's Republic", '2014-04', '2022-02', { within: UA, wikidata: 'Q16746854', draw: [
    [40.8, 48.75], [39.5, 48.62], [39.0, 48.55], [38.7, 48.58], [38.45, 48.52], [38.3, 48.45], [39.2, 48.05], [39.85, 47.85], [40.8, 47.85],
  ] }],
  // From the invasion (24 February 2022): Russia's occupation (annexation claimed September 2022),
  // drawn in Russia's colour. Each year's line is where the front stood at its end; March–November
  // 2022, when Russia also held the north, Kharkiv oblast and Kherson, get the end-of-2022 line too.
  ['Russian-occupied Ukraine', '2022-03', 2022, { within: UA, member: '(Russia)', wikidata: null, draw: [...FRONT_2022, ...DNIPRO, ...SOUTH_COAST, ...FAR_EAST] }],
  ['Russian-occupied Ukraine', 2023, 2023, { within: UA, member: '(Russia)', wikidata: null, draw: [...FRONT_2023, ...DNIPRO, ...SOUTH_COAST, ...FAR_EAST] }],
  ['Russian-occupied Ukraine', 2024, 2024, { within: UA, member: '(Russia)', wikidata: null, draw: [...FRONT_2024, ...DNIPRO, ...SOUTH_COAST, ...FAR_EAST] }],

  // --- Breakaway states holding their land throughout 2000–2024 ---
  ['Turkish Republic of Northern Cyprus', 2000, 2024, { within: ['Cyprus', 2000], wikidata: 'Q23681', draw: [ // north of the Green Line (1974)
    [32.5, 35.2], [32.75, 35.17], [33.0, 35.16], [33.2, 35.15], [33.36, 35.18], [33.45, 35.16], [33.7, 35.08],
    [33.95, 35.05], [34.3, 35.05], [34.8, 35.9], [32.5, 35.9],
  ] }],
  ['Somaliland', 2000, 2024, { within: ['Somalia', 2000], wikidata: 'Q34754', draw: SOMALILAND }], // independent de facto since 1991
  ['Transnistria', 2000, 2024, { within: ['Moldova', 2000], wikidata: 'Q907112', draw: [ // the Dniester's left bank and Bender, since 1992
    [28.4, 48.5], [28.45, 48.15], [28.75, 47.9], [28.95, 47.5], [29.12, 47.2], [29.38, 46.88], [29.55, 46.75],
    [29.88, 46.42], [31.0, 46.3], [31.0, 48.6],
  ] }],
  ['Abkhazia', 2000, 2024, { within: ['Georgia', 2000], wikidata: 'Q23334', draw: ABKHAZIA }], // since 1993
  ['South Ossetia', 2000, 2024, { within: ['Georgia', 2000], wikidata: 'Q23427', draw: [ // around Tskhinvali, since 1992
    [43.4, 42.15], [43.6, 42.0], [44.1, 42.05], [44.4, 42.2], [44.5, 42.5], [44.1, 42.65], [43.6, 42.6], [43.4, 42.45],
  ] }],
  // Nagorno-Karabakh: with the seven surrounding districts from the 1994 ceasefire until the 2020
  // war (ceasefire 10 November), then the rump around Stepanakert until the September 2023
  // offensive ended it.
  ['Republic of Artsakh', 2000, '2020-10', { within: ['Azerbaijan', 2010], wikidata: 'Q244165', draw: KARABAKH }],
  ['Republic of Artsakh', '2020-11', '2023-08', { within: ['Azerbaijan', 2020], wikidata: 'Q244165', draw: [
    [46.45, 40.25], [46.9, 40.15], [47.0, 39.95], [46.95, 39.7], [46.8, 39.66], [46.67, 39.79], [46.5, 39.9], [46.35, 40.1],
  ] }],
  // Western Sahara: shown apart from Morocco, as on most world maps (its status is unresolved).
  ['Western Sahara', 2000, 2024, { within: ['Morocco', 2000], wikidata: 'Q6250', draw: [
    [-17.5, 27.667], [-8.667, 27.667], [-8.667, 20.5], [-17.5, 20.5],
  ] }],

  // --- Civil wars, 2000–2024 ---
  // One fixed shape per phase, as for Ukraine: who held what for most of that phase, not the front
  // month by month. All are drawn inside their country (src/breakaways.js: dotted outline).
  // Afghanistan: OHM ends the Taliban's first emirate in 2000 and leaves 2001 blank until the
  // interim government (December 2001).
  ['Islamic Emirate of Afghanistan', 2000, 2000, { extend: '2001-11' }],
  ['Northern Alliance', 2000, '2001-11', { within: ['Islamic Emirate of Afghanistan', 2000], wikidata: null, draw: [ // Massoud's north-east: Badakhshan and the Panjshir
    [69.2, 35.15], [69.9, 35.25], [70.4, 35.7], [71.3, 35.9], [72, 36], [75.5, 37.2], [74, 38.6], [70, 38.6], [69.5, 37.6], [69.6, 36.9], [69.9, 36.3], [69.3, 35.6],
  ] }],
  // Sri Lanka: the Tamil Tigers' Vanni, from before 2000 until the army's 2008–09 offensive (Kilinochchi fell 2 January 2009).
  ['Tamil Eelam', 2000, 2008, { within: ['Sri Lanka', 2005], wikidata: null, draw: [
    [79.95, 9.0], [80.05, 9.45], [80.3, 9.62], [80.6, 9.5], [81.2, 9.3], [81.2, 8.7], [80.9, 8.85], [80.5, 8.85], [80.1, 8.8], [79.95, 8.85],
  ] }],
  // Ivory Coast: the rebel north, from the September 2002 mutiny to Gbagbo's fall in April 2011.
  ['Forces Nouvelles', '2002-09', '2011-03', { within: ['Ivory Coast', 2005], wikidata: null, draw: [
    [-8.8, 7.0], [-7.4, 7.0], [-6.6, 7.3], [-5.6, 7.35], [-4.5, 7.6], [-3.6, 7.95], [-3.1, 8.3], [-2.3, 8.5], [-2.3, 11], [-8.8, 11],
  ] }],
  // Mali: the north, taken by Tuareg and Islamist rebels in April 2012, retaken with France in January 2013.
  ['Azawad', '2012-04', '2012-12', { within: ['Mali', 2010], wikidata: null, draw: [
    [-6.0, 15.6], [-4.6, 15.4], [-3.6, 15.1], [-2.6, 14.8], [-1.0, 14.9], [0.5, 14.9], [4.5, 15], [4.5, 25.5], [-6.6, 25.5], [-5.6, 16.5],
  ] }],
  // Yemen: the Houthis took Sanaa in September 2014 and have held the north-western highlands and the Red Sea coast since.
  ['Houthi-held Yemen', '2014-09', 2024, { within: ['Yemen', 2010], wikidata: null, draw: [
    [42.4, 16.4], [42.8, 16.4], [43.3, 17.5], [44.6, 17.5], [45.4, 17.3], [45.2, 16.0], [45.0, 15.4], [45.4, 14.6], [45.5, 14.0], [45.2, 13.9],
    [44.6, 13.75], [44.2, 13.6], [43.6, 13.6], [43.3, 13.9], [43.25, 14.1], [42.5, 14.0],
  ] }],
  // Libya: two governments from August 2014 until the unity government of March 2021. Haftar's
  // side held the east, and from early 2019 the south and centre as well.
  ['Libya (Tobruk government)', '2014-08', '2019-01', { within: ['Libya', 2010], wikidata: null, draw: [
    [18.0, 32.2], [18.0, 27.0], [19.0, 22.5], [20.0, 21.0], [25.2, 19.0], [25.2, 32.2],
  ] }],
  ['Libya (Tobruk government)', '2019-02', '2021-02', { within: ['Libya', 2010], wikidata: null, draw: [
    [16.0, 32.2], [16.0, 31.3], [15.5, 30.5], [14.5, 29.8], [13.0, 30.5], [11.5, 30.6], [10.0, 30.3], [10.0, 29.5], [9.0, 29.0], [9.0, 24],
    [11.9, 23.0], [14.2, 22.0], [16, 22.8], [24.0, 19.0], [25.2, 19.0], [25.2, 32.2],
  ] }],
  // Syria: the opposition's north-west (Idlib, then the Turkish-backed north of Aleppo) from 2015
  // until it took Damascus in December 2024. (Its other pockets, lost by 2018, are not drawn.)
  ['Syrian opposition', '2015-04', '2024-11', { within: ['Syrian Arab Republic', 2010], wikidata: null, draw: [
    [36.15, 35.8], [36.6, 35.72], [36.9, 35.85], [36.85, 36.1], [36.9, 36.25], [37.0, 36.4], [37.35, 36.45], [37.55, 36.4], [37.8, 36.5],
    [38.0, 36.7], [38.0, 37.0], [36.0, 37.2], [36.0, 36.0],
  ] }],
  // The Islamic State, across Syria and Iraq: from the fall of Mosul (June 2014) to the loss of
  // Raqqa and Hawija (October 2017), shrinking year by year.
  ...[['Syrian Arab Republic', 2010], ['Iraq', 2010]].flatMap((country) => [
    ['Islamic State', '2014-06', 2015, { within: country, wikidata: null, draw: [
      [37.45, 36.65], [38.95, 36.7], [39.3, 36.55], [39.9, 36.3], [40.5, 36.25], [41.0, 36.35], [41.6, 36.55], [42.4, 36.75], [42.82, 36.63],
      [43.35, 36.55], [43.5, 36.0], [43.9, 35.6], [44.1, 35.2], [44.2, 34.7], [44.0, 34.3], [43.75, 34.35], [43.6, 34.15], [43.9, 33.75],
      [44.0, 33.4], [43.7, 33.15], [43.0, 33.1], [42.0, 32.9], [40.3, 32.8], [39.2, 33.2], [38.6, 33.9], [37.9, 34.3], [37.6, 34.9],
      [37.5, 35.5], [37.45, 35.95], [37.55, 36.2], [37.35, 36.45],
    ] }],
    ['Islamic State', 2016, 2016, { within: country, wikidata: null, draw: [
      [37.5, 36.35], [38.1, 36.3], [38.6, 36.2], [39.3, 36.3], [40.0, 36.0], [40.6, 35.8], [41.2, 36.0], [41.9, 36.1], [42.5, 36.5],
      [42.9, 36.6], [43.35, 36.5], [43.45, 36.0], [43.7, 35.7], [44.05, 35.3], [44.0, 35.0], [43.4, 34.9], [42.6, 35.0], [42.5, 34.3],
      [41.9, 34.2], [41.5, 33.9], [40.8, 33.7], [39.8, 34.0], [38.9, 34.3], [38.4, 35.0], [37.9, 35.5], [37.7, 36.0],
    ] }],
    ['Islamic State', 2017, '2017-10', { within: country, wikidata: null, draw: [
      [38.5, 36.05], [39.3, 36.15], [40.0, 35.9], [40.7, 35.6], [41.3, 35.9], [42.0, 36.2], [42.5, 36.5], [43.05, 36.45], [43.2, 36.0],
      [43.4, 35.6], [44.0, 35.35], [44.0, 35.05], [43.4, 35.0], [42.6, 34.9], [42.3, 34.4], [41.6, 34.1], [41.0, 33.9], [40.2, 34.1],
      [39.4, 34.5], [38.9, 35.1], [38.5, 35.6],
    ] }],
  ]),
  // The Kurdish-led north-east: the border strip from Kobani to the Tigris while the Islamic State
  // held the Euphrates, then everything north-east of the river.
  ['North and East Syria', 2016, '2017-10', { within: ['Syrian Arab Republic', 2010], wikidata: null, draw: [
    [38.0, 36.3], [38.6, 36.2], [39.3, 36.3], [40.0, 36.0], [40.6, 35.8], [41.2, 36.0], [41.9, 36.1], [42.5, 36.5], [42.5, 37.4], [38.0, 37.0],
  ] }],
  ['North and East Syria', '2017-11', 2024, { within: ['Syrian Arab Republic', 2010], wikidata: null, draw: [
    [38.0, 37.0], [38.0, 36.83], [37.75, 36.75], [37.8, 36.35], [38.2, 36.3], [38.5, 35.8], [39.0, 35.9], [39.8, 35.7], [40.15, 35.35],
    [40.45, 35.0], [40.92, 34.45], [41.3, 34.3], [41.5, 34.5], [42.6, 37.5], [38.0, 37.2],
  ] }],
]
