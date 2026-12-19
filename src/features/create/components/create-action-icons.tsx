import Svg, { Circle, Path } from 'react-native-svg';

import { palette } from '@/theme/tokens';

type CreateActionIconProps = {
  size?: number;
};

export function LostPetIcon({ size = 18 }: CreateActionIconProps) {
  const color = palette.brand['600'];

  return (
    <Svg accessible={false} height={size} viewBox="0 0 24 24" width={size}>
      <Circle cx={10.4} cy={10.4} fill="none" r={5.6} stroke={color} strokeWidth={2.3} />
      <Path
        d="M14.6 14.6L20.4 20.4"
        fill="none"
        stroke={color}
        strokeLinecap="round"
        strokeWidth={2.7}
      />
    </Svg>
  );
}

export function FoundPetIcon({ size = 18 }: CreateActionIconProps) {
  const color = palette.status.found;

  return (
    <Svg accessible={false} height={size} viewBox="0 0 24 24" width={size}>
      <Path d="M12 4.8v9" fill="none" stroke={color} strokeLinecap="round" strokeWidth={3} />
      <Circle cx={12} cy={18.7} fill={color} r={1.8} />
    </Svg>
  );
}
