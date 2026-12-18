import type { PickerModeId } from '../../model/types'
import { ClawMachineMode } from './ClawMachineMode'
import { GachaCapsuleMode } from './GachaCapsuleMode'
import { MysteryCardMode } from './MysteryCardMode'
import { SlotMachineMode } from './SlotMachineMode'
import { SpinWheelMode } from './SpinWheelMode'
import { StudentRaceMode } from './StudentRaceMode'
import type { PickerModeStageProps } from './types'

export function ModeStage({
  mode,
  ...props
}: PickerModeStageProps & { mode: PickerModeId }) {
  switch (mode) {
    case 'slot':
      return <SlotMachineMode {...props} />
    case 'wheel':
      return <SpinWheelMode {...props} />
    case 'cards':
      return <MysteryCardMode {...props} />
    case 'gacha':
      return <GachaCapsuleMode {...props} />
    case 'race':
      return <StudentRaceMode {...props} />
    case 'claw':
      return <ClawMachineMode {...props} />
  }
}
