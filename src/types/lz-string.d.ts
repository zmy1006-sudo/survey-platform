declare module 'lz-string' {
  export function compress(input: string): string;
  export function decompress(input: string): string | null;
  export function compressToBase64(input: string): string;
  export function decompressFromBase64(input: string): string | null;
  export function compressToEncodedURIComponent(input: string): string;
  export function decompressFromEncodedURIComponent(input: string): string | null;
  export function compressToUTF16(input: string): string;
  export function decompressFromUTF16(input: string): string | null;
  export function compressToUint8Array(input: string): Uint8Array;
  export function decompressFromUint8Array(input: Uint8Array): string | null;
  const LZString: {
    compress: typeof import('lz-string')['compress'];
    decompress: typeof import('lz-string')['decompress'];
    compressToBase64: typeof import('lz-string')['compressToBase64'];
    decompressFromBase64: typeof import('lz-string')['decompressFromBase64'];
    compressToEncodedURIComponent: typeof import('lz-string')['compressToEncodedURIComponent'];
    decompressFromEncodedURIComponent: typeof import('lz-string')['decompressFromEncodedURIComponent'];
    compressToUTF16: typeof import('lz-string')['compressToUTF16'];
    decompressFromUTF16: typeof import('lz-string')['decompressFromUTF16'];
    compressToUint8Array: typeof import('lz-string')['compressToUint8Array'];
    decompressFromUint8Array: typeof import('lz-string')['decompressFromUint8Array'];
  };
  export default LZString;
}
