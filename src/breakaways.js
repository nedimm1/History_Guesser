// Breakaway regions: places that ran themselves (or were occupied) while their statehood was
// disputed or unrecognised. They are drawn as part of the country they broke from, in its colour a
// shade darker, with a dotted outline, an italic name and no flag, so the map doesn't present them
// as sovereign states.
//
// [breakaway's name, the country it is shown inside]: both are patterns matched against territory
// names, since those change over the years ('Republic of Moldova' → 'Moldova'). A breakaway whose
// country isn't on the map that month is drawn like any other territory. Rival governments
// fighting over one whole country (Reds and Whites, Republicans and Nationalists) are not listed:
// neither side is a region of the other, and they need their own colours to be told apart.
const BREAKAWAYS = [
  // Kosovo while the UN ran it (1999–2008); independent Kosovo is drawn as a country.
  [/^Kosovo \(UN administration\)$/, /^Serbia$|^Serbia and Montenegro$|^Federal Republic of Yugoslavia$/],
  [/^Somaliland$/, /^Somalia$/],
  // Russian-occupied Ukraine (from 2022) is not listed: it's drawn in Russia's colour, as Russia holds it.
  [/^(Donetsk|Luhansk) People's Republic$/, /^Ukraine$/],
  [/^Transnistria$|^Gagauzia$/, /Moldova$/],
  [/^Abkhazia$|^South Ossetia$/, /^Georgia$/],
  [/^Republic of Artsakh$/, /Azerbaijan$/],
  [/Northern Cyprus$|^Turkish Federated State of Cyprus$/, /Cyprus$/],
  [/^Chechen Republic/, /^Russia(n Federation)?$/],
  [/^Republic of Serbian Krajina$|^Eastern Slavonia/, /Croatia$/],
  [/^Republika Srpska$|^Herzeg-Bosnia$/, /^Bosnia and Herzegovina$/],
  [/^Biafra$/, /Nigeria$/],
  [/^State of Katanga$|^South Kasai$/, /^Republic of the Congo \(Léopoldville\)$|^Democratic Republic of the Congo$/],
  [/^Tamil Eelam$/, /^Sri Lanka$/],
  [/^Forces Nouvelles$/, /^Ivory Coast$/],
  [/^Azawad$/, /^Mali$/],
  [/^Houthi-held Yemen$/, /^Yemen$/],
  [/Tobruk government/, /^Libya$/],
  [/^Syrian opposition$|^North and East Syria$/, /^Syria/],
  // The Islamic State is not listed: it ruled its land as a state, and is drawn as one.
  [/^Iraqi Kurdistan$/, /^Iraq$/],
  [/^Azerbaijan People's Government$|^Republic of Mahabad$/, /^Pahlavi Dynasty$/], // Soviet-backed, 1945–46
  [/^Islamic Courts Union$|^Al-Shabaab$/, /^Somalia$/],
]

// For each name in the list: the index of the country it is shown inside, or -1.
// neighbours[i] lists the territories bordering territory i: where several countries match (the
// Islamic State's two halves), each part goes to the one it borders.
export function parentsOf(names, neighbours) {
  return names.map((name, i) => {
    const rule = BREAKAWAYS.find(([re]) => re.test(name))
    if (!rule) return -1
    const matches = names.map((n, j) => j).filter((j) => j !== i && rule[1].test(names[j]) && !BREAKAWAYS.some(([re]) => re.test(names[j])))
    return matches.find((j) => (neighbours[i] || []).includes(j)) ?? matches[0] ?? -1
  })
}

// A colour a shade darker.
export const shade = (hex, by = 0.9) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * by).toString(16).padStart(2, '0')).join('')
