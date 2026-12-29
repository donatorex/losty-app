import { jest } from '@jest/globals';
import type {
  CameraRef,
  MapRef,
  PressEvent,
  ViewState,
  ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { useEffect } from 'react';
import type { ReactNode, RefObject } from 'react';
import type { NativeSyntheticEvent } from 'react-native';
import { View } from 'react-native';

export type MapCanvasMockProps = {
  children?: ReactNode;
  cameraRef?: RefObject<CameraRef | null>;
  mapRef?: RefObject<MapRef | null>;
  initialCenter?: [number, number];
  initialZoom?: number;
  initialBearing?: number;
  onReady?: () => void;
  onError?: () => void;
  onViewStateChange?: (state: ViewState) => void;
  onViewStateChanging?: (state: ViewStateChangeEvent) => void;
  onUserInteractionStart?: () => void;
  onInteractionChange?: (active: boolean) => void;
  onLongPress?: (event: NativeSyntheticEvent<PressEvent>) => void;
  onPress?: () => void;
};

export const mockMapCanvasPropsRef: {
  current: Omit<MapCanvasMockProps, 'cameraRef'> | null;
} = {
  current: null,
};

export function setMockMapCanvasProps(props: Omit<MapCanvasMockProps, 'cameraRef'>) {
  mockMapCanvasPropsRef.current = props;
}

let mockMapCamera: CameraRef | null = null;

export function getMockMapCamera(): CameraRef | null {
  return mockMapCamera;
}

function createMockCamera(): CameraRef {
  return {
    jumpTo: jest.fn(),
    easeTo: jest.fn(),
    flyTo: jest.fn(),
    fitBounds: jest.fn(),
    zoomTo: jest.fn(),
    setStop: jest.fn(async () => undefined),
  };
}

export function MapCanvas({ children, cameraRef, ...props }: MapCanvasMockProps) {
  setMockMapCanvasProps({ ...props, children });

  useEffect(() => {
    if (!cameraRef) return;
    if (cameraRef.current === null) {
      cameraRef.current = createMockCamera();
    }
    mockMapCamera = cameraRef.current;
  }, [cameraRef]);

  return <View testID="mock-map-canvas">{children}</View>;
}
