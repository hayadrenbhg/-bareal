import { memo } from 'react';
import Svg, { Path } from 'react-native-svg';

import { FRONT_PATH_MUSCLE, type MuscleKey } from '@/constants/bodyPartMapping';
import { BODY_MAP_FRONT_PATHS } from '@/constants/bodyMapPaths';
import { Brand } from '@/constants/Colors';
import { muscleFillColor } from '@/utils/body-map';

type Props = {
  muscleCounts: Partial<Record<MuscleKey, number>>;
  inactiveFill: string;
  baseFill: string;
  selected?: MuscleKey | null;
  onSelect?: (muscle: MuscleKey) => void;
  width?: number;
};

function BodyMapFrontComponent({
  muscleCounts,
  inactiveFill,
  baseFill,
  selected = null,
  onSelect,
  width = 145,
}: Props) {
  const height = width * (620 / 360);

  return (
    <Svg width={width} height={height} viewBox="0 0 360 620">
      {BODY_MAP_FRONT_PATHS.map((shape) => {
        const muscle = FRONT_PATH_MUSCLE[shape.id] ?? null;
        const active = !!muscle && selected === muscle;
        return (
          <Path
            key={shape.id}
            d={shape.d}
            fill={
              muscle
                ? muscleFillColor(muscleCounts[muscle] ?? 0, inactiveFill)
                : baseFill
            }
            stroke={active ? Brand.accent : 'transparent'}
            strokeWidth={active ? 2 : 0}
            onPress={
              muscle
                ? () => {
                    onSelect?.(muscle);
                  }
                : undefined
            }
          />
        );
      })}
    </Svg>
  );
}

export const BodyMapFront = memo(BodyMapFrontComponent);
