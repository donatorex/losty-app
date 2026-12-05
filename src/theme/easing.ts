import { Easing } from 'react-native-reanimated';

import { motion } from './tokens';

const [sheetX1, sheetY1, sheetX2, sheetY2] = motion.easeSheet;

export const easeSheet = Easing.bezier(sheetX1, sheetY1, sheetX2, sheetY2);
