import { Easing } from 'react-native-reanimated';

import { motion } from './tokens';

const [sheetX1, sheetY1, sheetX2, sheetY2] = motion.easeSheet;
const [outX1, outY1, outX2, outY2] = motion.easeOut;

export const easeSheet = Easing.bezier(sheetX1, sheetY1, sheetX2, sheetY2);
export const easeOut = Easing.bezier(outX1, outY1, outX2, outY2);
