declare module "epubjs" {
  type EpubLocation = { start?: { cfi?: string; percentage?: number; href?: string }; end?: { cfi?: string } };
  type Rendition = {
    display(target?: string): Promise<unknown>;
    next(): Promise<unknown>;
    prev(): Promise<unknown>;
    on(name: string, callback: (location: EpubLocation) => void): void;
    themes: { register(name: string, rules: Record<string, unknown>): void; select(name: string): void; fontSize(size: string): void };
    destroy(): void;
  };
  type Book = { renderTo(element: HTMLElement, options?: Record<string, unknown>): Rendition; ready: Promise<unknown>; locations: { generate(chars?: number): Promise<unknown>; percentageFromCfi(cfi: string): number }; destroy(): void };
  export default function ePub(url: string): Book;
}
