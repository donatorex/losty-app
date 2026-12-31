export async function captureRef(): Promise<string> {
  return 'file:///tmp/losty-poster.jpg';
}

export function releaseCapture(): void {}

export default { captureRef, releaseCapture };
