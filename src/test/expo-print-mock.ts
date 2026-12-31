export type PrintToFileResult = {
  uri: string;
  numberOfPages: number;
};

export async function printToFileAsync(): Promise<PrintToFileResult> {
  return { uri: 'file:///tmp/print.pdf', numberOfPages: 1 };
}
