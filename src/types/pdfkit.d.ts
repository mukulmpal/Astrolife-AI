// Ambient types for "pdfkit" package.
declare namespace PDFKit {
  interface PDFDocumentOptions {
    size?: string | [number, number];
    margins?: {
      top?: number;
      bottom?: number;
      left?: number;
      right?: number;
    };
    bufferPages?: boolean;
    info?: Record<string, unknown>;
    [key: string]: unknown;
  }

  interface TextOptions {
    align?: "left" | "center" | "right" | "justify";
    width?: number;
    height?: number;
    ellipsis?: boolean | string;
    underline?: boolean;
    lineBreak?: boolean;
    continued?: boolean;
    [key: string]: unknown;
  }

  interface PDFOutline {
    addItem(title: string): PDFOutline;
  }

  interface PDFPage {
    margins: { top: number; bottom: number; left: number; right: number };
  }

  interface PDFDocument {
    y: number;
    x: number;
    pipe<T extends NodeJS.WritableStream>(destination: T, options?: { end?: boolean }): T;
    on(event: "data", listener: (chunk: Buffer) => void): this;
    on(event: "end" | "finish", listener: () => void): this;
    on(event: "error", listener: (error: Error) => void): this;
    readonly outline: PDFOutline;
    readonly page: PDFPage;
    font(src: string, family?: string, size?: number): this;
    registerFont(name: string, src: string, family?: string): this;
    fontSize(size: number): this;
    fillColor(color: string, opacity?: number): this;
    fill(color?: string): this;
    opacity(value: number): this;
    strokeColor(color: string, opacity?: number): this;
    lineWidth(width: number): this;
    rect(x: number, y: number, w: number, h: number): this;
    fillAndStroke(fillColor?: string, strokeColor?: string): this;
    moveTo(x: number, y: number): this;
    lineTo(x: number, y: number): this;
    closePath(): this;
    stroke(): this;
    text(text: string, options?: TextOptions): this;
    text(text: string, x?: number, y?: number, options?: TextOptions): this;
    moveDown(lines?: number): this;
    moveUp(lines?: number): this;
    addPage(options?: PDFDocumentOptions): this;
    save(): this;
    restore(): this;
    rotate(angle: number, options?: { origin?: [number, number] }): this;
    bufferedPageRange(): { start: number; count: number };
    switchToPage(pageIndex: number): this;
    end(): void;
  }
}

declare module "pdfkit" {
  const PDFDocument: {
    new (options?: PDFKit.PDFDocumentOptions): PDFKit.PDFDocument;
  };
  export default PDFDocument;
}

