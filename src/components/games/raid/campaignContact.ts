import { CAMPAIGN_BOSS_ART } from './bossCatalog'
import { SPECIAL_BOSS_ART } from './specialBossCatalog'

export function campaignContact(stage: number) {
  if (stage === 5) return { name: 'Abyss Squid', assetPath: SPECIAL_BOSS_ART.squid }
  if (stage === 10) return { name: 'Serpent Guardian', assetPath: SPECIAL_BOSS_ART.snake }
  if (stage === 15) return { name: 'Mirage Mothership', assetPath: SPECIAL_BOSS_ART.final }
  return CAMPAIGN_BOSS_ART.find((entry) => entry.stage === stage)
}
