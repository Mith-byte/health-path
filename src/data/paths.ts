import type { DiseasePath, GatePair, PathCategory } from '../types/game'
import { infectionScenarios } from './infectionScenarios'
import { healthScenarios } from './healthScenarios'
import { aidScenarios } from './aidScenarios'
import type { Scenario } from './scenario'

const scenarios: Record<string, Scenario[]> = {
  ...infectionScenarios, ...healthScenarios, ...aidScenarios,
}

type PathDefinition = [
  id: string, title: string, subtitle: string, category: PathCategory,
  background: string, surface: string, accent: string, warning: string, threshold: number,
]

const definitions: PathDefinition[] = [
  ['mevsimsel-enfeksiyon', 'Mevsimsel Enfeksiyon', 'Solunum yolu enfeksiyonlarının yayılma riskini azaltan kararları keşfet.', 'enfeksiyon', '#173c3b', '#28625b', '#f2d28a', 'Şiddetli nefes darlığı veya göğüs ağrısında 112’yi arayın.', 65],
  ['antibiyotik-direnci', 'Antibiyotik Direnci', 'Antibiyotiklerin bilinçli kullanımını keşfet.', 'enfeksiyon', '#26344a', '#425775', '#f3bc83', 'Antibiyotiği yalnızca sağlık uzmanının önerdiği şekilde kullanın.', 65],
  ['hipertansiyon-kalp-yuku', 'Hipertansiyon ve Kalp Yükü', 'Kalp ve damar sağlığını destekleyen alışkanlıkları keşfet.', 'kardiyometabolik', '#412c39', '#674354', '#ffcc94', 'Ani göğüs ağrısı ve nefes darlığında 112’yi arayın.', 65],
  ['tip-2-diyabet-hipoglisemi', 'Tip 2 Diyabet ve Hipoglisemi', 'Kan şekeri takibi ve düşük şeker belirtilerini keşfet.', 'kardiyometabolik', '#342c49', '#554574', '#e8b9ec', 'Bilinç kaybında ağızdan yiyecek veya içecek vermeyin. 112’yi arayın.', 65],
  ['astim-akut-atak', 'Astım ve Akut Atak', 'Solunum belirtilerini ve yardım gereksinimini tanı.', 'solunum', '#183e50', '#296178', '#a8e0eb', 'Şiddetli nefes darlığında 112’yi arayın.', 65],
  ['gida-zehirlenmesi-dehidrasyon', 'Gıda Zehirlenmesi ve Dehidrasyon', 'Gıda güvenliği ve sıvı kaybı riskini keşfet.', 'kriz-ilk-yardim', '#3e3824', '#625738', '#f1d28b', 'Sıvı alamama veya ağırlaşan belirtilerde sağlık desteği alın.', 65],
  ['burkulma-kirik-yumusak-doku', 'Burkulma, Kırık ve Yumuşak Doku', 'Yaralanmalarda güvenli yaklaşımı keşfet.', 'fiziksel-sakatlik', '#293d43', '#405c64', '#b7d7cc', 'Ciddi kırık veya boyun yaralanması şüphesinde 112’yi arayın.', 65],
  ['yanik-haslanma', 'Yanık ve Haşlanma', 'Yanık risklerini ve ilk yardım farkındalığını keşfet.', 'fiziksel-sakatlik', '#482c26', '#72463a', '#ffc292', 'Geniş veya derin yanıklarda acil yardım isteyin. Buz veya yağ sürmeyin.', 65],
  ['kanama-kesik-mudahalesi', 'Kanama ve Kesik Müdahalesi', 'Kanama karşısında güvenli kararları keşfet.', 'kriz-ilk-yardim', '#482b36', '#703e50', '#ffb2a6', 'Şiddetli kanamada 112’yi arayın ve doğrudan basıyı sürdürün.', 65],
  ['bayilma-tikanma-112', 'Bayılma, Tıkanma ve 112 Akışı', 'Acil durumlarda yardım çağırma kararlarını keşfet.', 'kriz-ilk-yardim', '#28334a', '#435372', '#b8ceff', 'Kişi yanıtsızsa veya normal nefes almıyorsa 112’yi arayın ve yönlendirmeyi izleyin.', 65],
]

function makeGates(id: string, pathIndex: number): GatePair[] {
  const entries = scenarios[id]
  if (!entries || entries.length !== 10) throw new Error('Her patika için on senaryo gerekir.')
  const safeOnLeft = [true, false, false, true, false, true, true, false, true, false]
  const rewards = [12, 16, 14, 18, 12, 16, 14, 18, 12, 16]
  const penalties = [-14, -18, -16, -18, -14, -16, -18, -14, -16, -18]
  return entries.map((entry, index) => {
    const balanceIndex = (index + pathIndex) % rewards.length
    const safer = { label: entry.safer, resistanceChange: entry.reward === 14 ? rewards[balanceIndex] : entry.reward, feedback: entry.positiveNote }
    const riskier = { label: entry.riskier, resistanceChange: entry.penalty === -16 ? penalties[balanceIndex] : entry.penalty, feedback: entry.negativeNote }
    const leftIsSafer = safeOnLeft[(index + pathIndex) % safeOnLeft.length]
    return {
      id: `${id}-${index + 1}`, prompt: entry.prompt,
      left: leftIsSafer ? safer : riskier,
      right: leftIsSafer ? riskier : safer,
    }
  })
}

export const DISEASE_PATHS: DiseasePath[] = definitions.map(
  ([id, title, subtitle, category, background, surface, accent, earlyWarning, passThreshold], index) => ({
    id, title, subtitle, category, theme: { background, surface, accent },
    accentHex: accent, surfaceHex: surface, earlyWarning, passThreshold,
    gates: makeGates(id, index), status: 'hazir',
  }),
)
