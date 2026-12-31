import type { ReactNode } from 'react';
import { View } from 'react-native';

type MockProps = {
  children?: ReactNode;
  id?: string;
  [key: string]: unknown;
};

export const mockMapLibreCalls: { type: string; props: MockProps }[] = [];

export function resetMockMapLibreCalls() {
  mockMapLibreCalls.length = 0;
}

function createMock(name: string) {
  return function MockMapLibreComponent({ children, id, ...props }: MockProps) {
    mockMapLibreCalls.push({ type: name, props: { id, ...props } });
    const testID = typeof id === 'string' ? `maplibre-${name}-${id}` : `maplibre-${name}`;
    return <View testID={testID}>{children}</View>;
  };
}

export const Map = createMock('map');
export const Camera = createMock('camera');
export const Images = createMock('images');
export const GeoJSONSource = createMock('source');
export const Layer = createMock('layer');
export const ViewAnnotation = createMock('view-annotation');

export const StaticMapImageManager = {
  createImage: async () => 'data:image/png;base64,AAAA',
};
