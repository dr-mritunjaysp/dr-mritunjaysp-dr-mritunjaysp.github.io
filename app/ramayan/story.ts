/** Where each part of the Ramcharitmanas begins and ends, by kand and doha number, and the picture that goes with it. */

export type SceneName =
  | "tulsi" | "kailash" | "birth" | "forest" | "bow" | "wedding" | "exile" | "boat" | "bharat" | "deer" | "jatayu"
  | "shabari" | "hanuman" | "leap" | "vatika" | "lanka" | "setu" | "war" | "pushpak" | "darbar" | "crow"
  | "ganga" | "ayodhya" | "ashram" | "lotus" | "book" | "ocean" | "garden" | "chitrakoot" | "sabha" | "sanjivani"
  | "monsoon" | "dasharath" | "sena";

export type Part = { kand: number; from: number; to: number; hi: string; en: string; scene: SceneName; more: SceneName[] };

export const kands = [
  { hi: "बाल काण्ड", en: "Bal Kand" },
  { hi: "अयोध्या काण्ड", en: "Ayodhya Kand" },
  { hi: "अरण्य काण्ड", en: "Aranya Kand" },
  { hi: "किष्किन्धा काण्ड", en: "Kishkindha Kand" },
  { hi: "सुन्दर काण्ड", en: "Sundar Kand" },
  { hi: "लंका काण्ड", en: "Lanka Kand" },
  { hi: "उत्तर काण्ड", en: "Uttar Kand" },
] as const;

const part = (kand: number, from: number, to: number, scene: SceneName, hi: string, en: string, more: string): Part => ({ kand, from, to, hi, en, scene, more: more.split(" ") as SceneName[] });

export const parts: Part[] = [
  part(1, 1, 47, "tulsi", "मंगलाचरण और राम नाम की महिमा", "Opening prayers and the glory of Ram's name", "book ganga lotus ashram ayodhya"),
  part(1, 48, 103, "kailash", "सती की कथा और शिव-पार्वती विवाह", "Sati, and the wedding of Shiva and Parvati", "ashram lotus wedding monsoon"),
  part(1, 104, 187, "kailash", "शिव-पार्वती संवाद और अवतार के कारण", "Shiva tells Parvati why Ram was born", "ashram lotus sabha book"),
  part(1, 188, 205, "birth", "श्रीराम का जन्म और बाल लीला", "Ram's birth and childhood", "ayodhya darbar ganga wedding"),
  part(1, 206, 211, "forest", "विश्वामित्र की यज्ञ रक्षा और अहल्या उद्धार", "With Vishwamitra, and Ahalya set free", "ashram ganga lotus"),
  part(1, 212, 239, "forest", "जनकपुर दर्शन और पुष्प वाटिका", "Janakpur and the flower garden", "garden lotus bow ayodhya"),
  part(1, 240, 267, "bow", "सीता स्वयंवर और धनुष भंग", "Sita's swayamvar and the breaking of the bow", "wedding garden forest ashram"),
  part(1, 268, 285, "bow", "परशुराम संवाद", "The meeting with Parashuram", "ashram wedding garden"),
  part(1, 286, 361, "wedding", "श्रीराम और सीता का विवाह", "The wedding of Ram and Sita", "garden bow ayodhya lotus"),
  part(2, 1, 11, "wedding", "राज्याभिषेक की तैयारी", "Ayodhya prepares to crown Ram", "ayodhya darbar dasharath garden"),
  part(2, 12, 99, "exile", "कैकेयी के वरदान और वन गमन", "Kaikeyi's boons and the exile", "dasharath ayodhya boat ganga"),
  part(2, 100, 113, "boat", "केवट प्रसंग और गंगा पार", "Kevat takes them across the Ganga", "ganga chitrakoot exile lotus"),
  part(2, 114, 141, "boat", "वन मार्ग और चित्रकूट निवास", "The forest road to Chitrakoot", "chitrakoot forest ashram ganga"),
  part(2, 142, 156, "exile", "सुमंत्र की वापसी और दशरथ का देह त्याग", "Sumantra returns, and Dasharatha dies", "dasharath ayodhya boat"),
  part(2, 157, 237, "exile", "भरत का आगमन और चित्रकूट की यात्रा", "Bharat returns and sets out for Chitrakoot", "bharat ayodhya boat ganga"),
  part(2, 238, 326, "bharat", "भरत मिलाप और चरण पादुका", "Bharat meets Ram and takes his sandals", "chitrakoot ayodhya ashram lotus"),
  part(3, 1, 16, "deer", "ऋषियों से भेंट और पंचवटी निवास", "The sages, and life at Panchavati", "ashram chitrakoot forest lotus"),
  part(3, 17, 22, "deer", "शूर्पणखा और खर-दूषण", "Shurpanakha, Khar and Dushan", "chitrakoot sabha monsoon"),
  part(3, 23, 27, "deer", "मारीच और सोने का मृग", "Marich and the golden deer", "sabha chitrakoot forest"),
  part(3, 28, 33, "jatayu", "सीता हरण और जटायु", "Sita is taken, and Jatayu fights", "deer monsoon sabha chitrakoot"),
  part(3, 34, 46, "shabari", "शबरी की भक्ति और पंपा सरोवर", "Shabari's devotion and Pampa lake", "lotus ashram forest chitrakoot"),
  part(4, 1, 11, "hanuman", "हनुमान मिलन, सुग्रीव से मित्रता और बालि", "Hanuman, Sugriva and Bali", "monsoon forest sena lotus"),
  part(4, 12, 17, "hanuman", "वर्षा और शरद ऋतु का वर्णन", "The rains and the autumn", "lotus forest chitrakoot ocean"),
  part(4, 18, 30, "hanuman", "सीता की खोज", "The search for Sita", "sena ocean monsoon leap"),
  part(5, 1, 5, "leap", "हनुमान का समुद्र लाँघना और लंका प्रवेश", "Hanuman crosses the ocean to Lanka", "ocean lanka hanuman sena"),
  part(5, 6, 17, "vatika", "विभीषण से भेंट और अशोक वाटिका", "Vibhishan, and Sita in the Ashok garden", "sabha lotus leap lanka"),
  part(5, 18, 26, "lanka", "रावण की सभा और लंका दहन", "Ravana's court and the burning of Lanka", "sabha vatika leap"),
  part(5, 27, 35, "hanuman", "सीता का संदेश लेकर वापसी", "Hanuman returns with Sita's message", "sena vatika ocean monsoon"),
  part(5, 36, 60, "setu", "विभीषण की शरणागति और समुद्र से विनय", "Vibhishan finds refuge, and Ram at the sea", "ocean sena sabha hanuman"),
  part(6, 1, 16, "setu", "सेतु निर्माण और लंका में प्रवेश", "The bridge to Lanka", "ocean sena sabha lanka"),
  part(6, 17, 38, "war", "अंगद-रावण संवाद", "Angad in Ravana's court", "sabha lanka sena setu"),
  part(6, 39, 61, "war", "युद्ध का आरंभ, लक्ष्मण मूर्छा और संजीवनी", "War begins; Lakshman falls and is healed", "sanjivani sabha sena lanka"),
  part(6, 62, 78, "war", "कुंभकर्ण और मेघनाद का वध", "The fall of Kumbhakarna and Meghnad", "sabha sena sanjivani lanka"),
  part(6, 79, 105, "war", "राम-रावण युद्ध", "The battle of Ram and Ravana", "sabha lanka sena ocean"),
  part(6, 106, 121, "pushpak", "सीता मिलन और पुष्पक विमान से वापसी", "Sita returns, and the flight home", "vatika ayodhya darbar ocean"),
  part(7, 1, 10, "pushpak", "भरत से मिलन और अयोध्या में स्वागत", "Ayodhya welcomes Ram home", "ayodhya darbar bharat ganga"),
  part(7, 11, 52, "darbar", "राज्याभिषेक और राम राज्य", "The coronation and Ram Rajya", "ayodhya pushpak ashram lotus"),
  part(7, 53, 96, "crow", "गरुड़ और काकभुशुण्डि संवाद", "Garuda and Kakabhushundi", "kailash lotus ashram book"),
  part(7, 97, 130, "crow", "कलियुग वर्णन, ज्ञान और भक्ति", "Kaliyug, knowledge and devotion", "kailash ashram book ganga lotus"),
];

export function partAt(kand: number, doha: number): Part | undefined {
  return parts.find((item) => item.kand === kand && doha >= item.from && doha <= item.to);
}

/** Words in the verses and the picture they call up; the numbers are the kands where that picture fits. */
const calls: [RegExp, SceneName, string][] = [
  [/सेतु/, "setu", "56"],
  [/संजीवन|सजीवन/, "sanjivani", "6"],
  [/गरुड़|खगेस|काग|भुसुंडि|भुशुण्डि/, "crow", "7"],
  [/जटायु|गीध/, "jatayu", "3"],
  [/सबरी|शबरी/, "shabari", "3"],
  [/कैकेयी|कैकेई|कैकई/, "dasharath", "2"],
  [/दसरथ|दशरथ/, "dasharath", "2"],
  [/दसरथ|दशरथ/, "birth", "1"],
  [/भरत/, "bharat", "2"],
  [/केवट|निषाद|गुह|नाव/, "boat", "2"],
  [/धनुष|धनुस|धनु|चाप/, "bow", "1"],
  [/ब्याह|बिबाह|विवाह|बरात|बारात/, "wedding", "1"],
  [/अशोक|असोक/, "vatika", "5"],
  [/सीता|सीतहि|जानकी|वैदेही|बैदेही/, "vatika", "5"],
  [/सीता|सिय|जानकी|वैदेही|बैदेही/, "garden", "1"],
  [/रावन|रावण|दसानन|दसकंध|दसकंठ|दसमुख|लंकेस/, "sabha", "13567"],
  [/लंका/, "lanka", "56"],
  [/सेना|कटक/, "sena", "456"],
  [/हनुमान|हनुमंत|पवनसुत|पवनतनय|पवनकुमार|मारुत/, "hanuman", "14567"],
  [/समुद्र|सागर|सिंधु|जलधि|पयोधि/, "ocean", "456"],
  [/बरषा|बर्षा|वर्षा|मेघ|घन |बादल|मोर /, "monsoon", "134"],
  [/चित्रकूट|मंदाकिनी|मन्दाकिनी/, "chitrakoot", "1234567"],
  [/गंगा|गंग |सुरसरि|देवसरि/, "ganga", "1234567"],
  [/अयोध्या|अवध|सरयू|सरजू/, "ayodhya", "1234567"],
  [/सिव|शिव|संभु|शंभु|संकर|शंकर|महेस|महादेव|उमा|भवानी|पार्वती|गिरिजा/, "kailash", "1567"],
  [/जग्य|यज्ञ|हवन|मुनि|रिषि|ऋषि|आश्रम/, "ashram", "1234567"],
  [/कमल|पंकज|सरोज|कंज|अरबिंद/, "lotus", "1234567"],
  [/तुलसीदास|तुलसी /, "tulsi", "1234567"],
  [/ग्रंथ|कथा|मानस|कबित|बेद|वेद|पुरान|पुराण/, "book", "1234567"],
];

/** Pictures that are still being painted. */
const unpainted = new Set<SceneName>(["ganga", "ayodhya", "ashram", "lotus", "book", "ocean", "garden", "chitrakoot", "sabha", "sanjivani", "monsoon", "dasharath", "sena"]);

export type Shot = { at: number; scene: SceneName };

/** The pictures of one song: what the verse speaks of when there is a picture for it, otherwise the next one that belongs to this part of the story. */
export function shotsFor(lines: [number, number, string, number, number?][], total: number, placeAt: (time: number) => Part | undefined): Shot[] {
  const first = placeAt(0)?.scene ?? "tulsi";
  const shots: Shot[] = [{ at: 0, scene: first }];
  const steps = [...lines.map((line) => ({ at: line[0], words: `${line[2]} ` })), ...Array.from({ length: Math.floor(total / 8) }, (_, i) => ({ at: i * 8, words: "" }))].sort((a, b) => a.at - b.at);
  const seen = new Map<SceneName, number>([[first, 0]]);
  steps.forEach(({ at, words }) => {
    const { at: since, scene: current } = shots[shots.length - 1];
    const held = at - since;
    if (held < 13) return;
    const part = placeAt(at);
    const kand = String(part?.kand ?? 1);
    // A picture comes back only after a while, so the song does not swing between two
    const fresh = (scene: SceneName) => !unpainted.has(scene) && scene !== current && at - (seen.get(scene) ?? -999) > 70;
    const called = words ? calls.find(([word, scene, where]) => where.includes(kand) && word.test(words) && fresh(scene))?.[1] : undefined;
    const own = part ? [part.scene, ...part.more] : (["tulsi", "book", "ganga", "lotus"] as SceneName[]);
    const next = called ?? (held > 20 ? own.filter((scene) => scene !== current && !unpainted.has(scene)).sort((a, b) => (seen.get(a) ?? -1) - (seen.get(b) ?? -1))[0] : undefined);
    if (!next) return;
    shots.push({ at, scene: next });
    seen.set(next, at);
  });
  return shots;
}

type Weather = "petals" | "embers" | "snow" | "rain" | "fireflies" | "lamps" | "motes";

/** How each picture moves. Water and sky come from the picture's own mask; focus is the part to keep in view on a phone. */
export const sceneMotion: Record<SceneName, { weather: Weather; fire?: number; storm?: boolean; focus?: number; alt: string }> = {
  tulsi: { weather: "lamps", focus: 0.3, alt: "Tulsidas writing beside the Ganga at dawn" },
  kailash: { weather: "snow", focus: 0.36, alt: "Shiva and Parvati on Mount Kailash" },
  birth: { weather: "petals", alt: "Dasharatha and Kausalya beside baby Ram's cradle" },
  forest: { weather: "motes", focus: 0.45, alt: "Ram and Lakshman walking with Vishwamitra through the forest" },
  bow: { weather: "motes", focus: 0.52, alt: "Ram drawing the bow of Shiva in Janaka's court" },
  wedding: { weather: "petals", focus: 0.5, alt: "The wedding of Ram and Sita" },
  exile: { weather: "motes", focus: 0.48, alt: "Ram, Sita and Lakshman leaving Ayodhya" },
  boat: { weather: "motes", focus: 0.6, alt: "Kevat rowing Ram, Sita, Lakshman and Guha across the Ganga" },
  bharat: { weather: "petals", focus: 0.51, alt: "Bharat receiving Ram's sandals at Chitrakoot" },
  deer: { weather: "fireflies", focus: 0.56, alt: "The golden deer at Panchavati" },
  jatayu: { weather: "rain", focus: 0.5, storm: true, alt: "Jatayu stopping Ravana's chariot" },
  shabari: { weather: "petals", focus: 0.6, alt: "Shabari offering berries to Ram" },
  hanuman: { weather: "rain", focus: 0.52, alt: "Hanuman kneeling before Ram on Rishyamuka" },
  leap: { weather: "motes", focus: 0.62, alt: "Hanuman leaping across the ocean to Lanka" },
  vatika: { weather: "fireflies", focus: 0.52, alt: "Hanuman giving Ram's ring to Sita in the Ashok garden" },
  lanka: { weather: "embers", focus: 0.62, fire: 1, alt: "Hanuman over burning Lanka" },
  setu: { weather: "motes", focus: 0.5, alt: "The vanaras building the bridge to Lanka" },
  war: { weather: "embers", focus: 0.3, storm: true, alt: "Ram and Ravana in battle" },
  pushpak: { weather: "lamps", focus: 0.62, alt: "The Pushpak Vimana arriving over Ayodhya" },
  darbar: { weather: "petals", focus: 0.51, alt: "Ram and Sita on the throne of Ayodhya" },
  crow: { weather: "motes", focus: 0.46, alt: "Kakabhushundi telling the story to Garuda" },
  ganga: { weather: "lamps", focus: 0.4, alt: "Evening lamps on the river Ganga" },
  ayodhya: { weather: "motes", focus: 0.5, alt: "Ayodhya beside the Saryu at sunrise" },
  ashram: { weather: "embers", focus: 0.5, alt: "Sages around the sacred fire in the forest" },
  lotus: { weather: "fireflies", focus: 0.5, alt: "Lotus lake and swans under the full moon" },
  book: { weather: "lamps", focus: 0.45, alt: "The manuscript of the Manas beside a lamp" },
  ocean: { weather: "motes", focus: 0.3, storm: true, alt: "Ram looking over the ocean" },
  garden: { weather: "petals", focus: 0.5, alt: "Ram and Sita see each other in the garden of Janakpur" },
  chitrakoot: { weather: "petals", focus: 0.5, alt: "Ram and Sita at their hut in Chitrakoot" },
  sabha: { weather: "embers", focus: 0.5, fire: 0.6, alt: "Ravana in his court" },
  sanjivani: { weather: "motes", focus: 0.5, alt: "Hanuman carrying the mountain of healing herbs" },
  monsoon: { weather: "rain", focus: 0.5, storm: true, alt: "The rains in the mountains" },
  dasharath: { weather: "lamps", focus: 0.5, alt: "Dasharatha and Kaikeyi in the palace at night" },
  sena: { weather: "motes", focus: 0.4, alt: "The army of the vanaras on the march" },
};
