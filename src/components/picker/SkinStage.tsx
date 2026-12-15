import type { PickerSkinId } from '../../model/types'
import { ClawMachineSkin } from './ClawMachineSkin'
import { GachaCapsuleSkin } from './GachaCapsuleSkin'
import { HorseRaceSkin } from './HorseRaceSkin'
import { MysteryCardSkin } from './MysteryCardSkin'
import { SlotMachineSkin } from './SlotMachineSkin'
import { SpinWheelSkin } from './SpinWheelSkin'
import type { PickerSkinStageProps } from './types'

export function SkinStage({
  skin,
  ...props
}: PickerSkinStageProps & { skin: PickerSkinId }) {
  switch (skin) {
    case 'slot':
      return <SlotMachineSkin {...props} />
    case 'wheel':
      return <SpinWheelSkin {...props} />
    case 'cards':
      return <MysteryCardSkin {...props} />
    case 'gacha':
      return <GachaCapsuleSkin {...props} />
    case 'race':
      return <HorseRaceSkin {...props} />
    case 'claw':
      return <ClawMachineSkin {...props} />
  }
}
