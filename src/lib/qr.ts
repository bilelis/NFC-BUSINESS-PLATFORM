import QRCode from "qrcode";

export interface QrGenerationOptions {
  width?: number;
  margin?: number;
  darkColor?: string;
  lightColor?: string;
  errorCorrectionLevel?: "L" | "M" | "Q" | "H";
}

const DEFAULT_QR_OPTIONS: Required<QrGenerationOptions> = {
  width: 512,
  margin: 2,
  darkColor: "#0A0A0B",
  lightColor: "#FFFFFF",
  errorCorrectionLevel: "M",
};

function resolveOptions(options?: QrGenerationOptions) {
  return {
    width: options?.width ?? DEFAULT_QR_OPTIONS.width,
    margin: options?.margin ?? DEFAULT_QR_OPTIONS.margin,
    errorCorrectionLevel:
      options?.errorCorrectionLevel ?? DEFAULT_QR_OPTIONS.errorCorrectionLevel,
    color: {
      dark: options?.darkColor ?? DEFAULT_QR_OPTIONS.darkColor,
      light: options?.lightColor ?? DEFAULT_QR_OPTIONS.lightColor,
    },
  };
}

export async function generateQrDataUrl(
  content: string,
  options?: QrGenerationOptions
): Promise<string> {
  if (!content.trim()) {
    throw new Error("QR content cannot be empty.");
  }
  return QRCode.toDataURL(content, {
    ...resolveOptions(options),
    type: "image/png",
  });
}

export async function generateQrPngBuffer(
  content: string,
  options?: QrGenerationOptions
): Promise<Buffer> {
  if (!content.trim()) {
    throw new Error("QR content cannot be empty.");
  }
  return QRCode.toBuffer(content, {
    ...resolveOptions(options),
    type: "png",
  });
}

export async function generateQrSvg(
  content: string,
  options?: QrGenerationOptions
): Promise<string> {
  if (!content.trim()) {
    throw new Error("QR content cannot be empty.");
  }
  return QRCode.toString(content, {
    ...resolveOptions(options),
    type: "svg",
  });
}
