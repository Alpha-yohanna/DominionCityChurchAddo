import "server-only";
import QRCode from "qrcode";
import { appOrigin } from "@/lib/app-origin";
import { checkInPath, deriveQrToken } from "./token";

export async function getCheckInUrl(tokenId: string): Promise<string> {
  return `${await appOrigin()}${checkInPath(deriveQrToken(tokenId))}`;
}

/** SVG markup for a check-in QR (contains only the opaque check-in URL). */
export async function renderQrSvg(url: string): Promise<string> {
  return QRCode.toString(url, {
    type: "svg",
    errorCorrectionLevel: "M",
    margin: 4, // the quiet zone the QR standard asks for; some scanners fail without it
    color: { dark: "#06183d", light: "#ffffff" },
  });
}
