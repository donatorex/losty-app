import type { ViewState } from '@maplibre/maplibre-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

export type MapCanvasMockProps = {
  children?: ReactNode;
  initialCenter?: [number, number];
  initialZoom?: number;
  onReady?: () => void;
  onError?: () => void;
  onViewStateChange?: (state: ViewState) => void;
};

export const mockMapCanvasPropsRef: { current: MapCanvasMockProps | null } = { current: null };

export function setMockMapCanvasProps(props: MapCanvasMockProps) {
  mockMapCanvasPropsRef.current = props;
}

export function MapCanvas(props: MapCanvasMockProps) {
  setMockMapCanvasProps(props);
  return <View testID="mock-map-canvas" />;
}
