import { DialogButton, Field, Focusable, ModalRoot, PanelSection, PanelSectionRow, showModal } from "@decky/ui";
import { go, KOFI } from "./steam/actions";

/** The QR code for KOFI, drawn ahead of time so no QR library ships. Make a new one if the address changes. */
const QR = "M4 4h7v1h-7zM13 4h5v1h-5zM20 4h4v1h-4zM26 4h7v1h-7zM4 5h1v1h-1zM10 5h1v1h-1zM12 5h1v1h-1zM18 5h3v1h-3zM23 5h2v1h-2zM26 5h1v1h-1zM32 5h1v1h-1zM4 6h1v1h-1zM6 6h3v1h-3zM10 6h1v1h-1zM13 6h1v1h-1zM17 6h2v1h-2zM20 6h1v1h-1zM23 6h2v1h-2zM26 6h1v1h-1zM28 6h3v1h-3zM32 6h1v1h-1zM4 7h1v1h-1zM6 7h3v1h-3zM10 7h1v1h-1zM14 7h6v1h-6zM22 7h2v1h-2zM26 7h1v1h-1zM28 7h3v1h-3zM32 7h1v1h-1zM4 8h1v1h-1zM6 8h3v1h-3zM10 8h1v1h-1zM12 8h2v1h-2zM16 8h1v1h-1zM18 8h1v1h-1zM23 8h1v1h-1zM26 8h1v1h-1zM28 8h3v1h-3zM32 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM13 9h1v1h-1zM15 9h3v1h-3zM21 9h1v1h-1zM23 9h2v1h-2zM26 9h1v1h-1zM32 9h1v1h-1zM4 10h7v1h-7zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h1v1h-1zM24 10h1v1h-1zM26 10h7v1h-7zM13 11h1v1h-1zM17 11h2v1h-2zM20 11h2v1h-2zM23 11h2v1h-2zM4 12h1v1h-1zM6 12h1v1h-1zM8 12h1v1h-1zM10 12h1v1h-1zM13 12h1v1h-1zM15 12h2v1h-2zM18 12h2v1h-2zM21 12h1v1h-1zM24 12h1v1h-1zM28 12h1v1h-1zM31 12h1v1h-1zM7 13h1v1h-1zM14 13h1v1h-1zM18 13h2v1h-2zM24 13h3v1h-3zM29 13h1v1h-1zM32 13h1v1h-1zM7 14h4v1h-4zM12 14h2v1h-2zM15 14h3v1h-3zM21 14h1v1h-1zM24 14h1v1h-1zM30 14h3v1h-3zM4 15h3v1h-3zM9 15h1v1h-1zM11 15h2v1h-2zM14 15h1v1h-1zM16 15h1v1h-1zM19 15h1v1h-1zM21 15h3v1h-3zM31 15h1v1h-1zM5 16h1v1h-1zM7 16h1v1h-1zM10 16h1v1h-1zM13 16h2v1h-2zM16 16h1v1h-1zM20 16h2v1h-2zM23 16h2v1h-2zM26 16h1v1h-1zM29 16h1v1h-1zM31 16h2v1h-2zM5 17h5v1h-5zM12 17h3v1h-3zM16 17h2v1h-2zM19 17h2v1h-2zM24 17h3v1h-3zM29 17h1v1h-1zM32 17h1v1h-1zM6 18h1v1h-1zM8 18h5v1h-5zM18 18h3v1h-3zM22 18h1v1h-1zM25 18h1v1h-1zM27 18h3v1h-3zM31 18h2v1h-2zM6 19h4v1h-4zM11 19h2v1h-2zM17 19h2v1h-2zM20 19h3v1h-3zM25 19h2v1h-2zM28 19h2v1h-2zM31 19h1v1h-1zM4 20h1v1h-1zM8 20h5v1h-5zM15 20h2v1h-2zM18 20h2v1h-2zM21 20h1v1h-1zM24 20h3v1h-3zM29 20h1v1h-1zM31 20h2v1h-2zM5 21h2v1h-2zM13 21h4v1h-4zM18 21h2v1h-2zM24 21h4v1h-4zM29 21h2v1h-2zM32 21h1v1h-1zM4 22h1v1h-1zM6 22h2v1h-2zM9 22h3v1h-3zM14 22h1v1h-1zM16 22h2v1h-2zM21 22h1v1h-1zM26 22h2v1h-2zM31 22h2v1h-2zM5 23h1v1h-1zM8 23h1v1h-1zM12 23h4v1h-4zM19 23h1v1h-1zM21 23h1v1h-1zM24 23h1v1h-1zM26 23h1v1h-1zM28 23h2v1h-2zM31 23h1v1h-1zM4 24h1v1h-1zM6 24h2v1h-2zM9 24h2v1h-2zM13 24h2v1h-2zM20 24h2v1h-2zM23 24h6v1h-6zM12 25h6v1h-6zM19 25h6v1h-6zM28 25h1v1h-1zM30 25h3v1h-3zM4 26h7v1h-7zM14 26h2v1h-2zM18 26h3v1h-3zM23 26h2v1h-2zM26 26h1v1h-1zM28 26h2v1h-2zM31 26h2v1h-2zM4 27h1v1h-1zM10 27h1v1h-1zM15 27h1v1h-1zM17 27h2v1h-2zM20 27h2v1h-2zM23 27h2v1h-2zM28 27h2v1h-2zM31 27h2v1h-2zM4 28h1v1h-1zM6 28h3v1h-3zM10 28h1v1h-1zM12 28h3v1h-3zM18 28h4v1h-4zM24 28h5v1h-5zM31 28h1v1h-1zM4 29h1v1h-1zM6 29h3v1h-3zM10 29h1v1h-1zM15 29h1v1h-1zM18 29h2v1h-2zM21 29h1v1h-1zM27 29h2v1h-2zM30 29h1v1h-1zM4 30h1v1h-1zM6 30h3v1h-3zM10 30h1v1h-1zM12 30h3v1h-3zM18 30h1v1h-1zM20 30h1v1h-1zM23 30h1v1h-1zM27 30h3v1h-3zM32 30h1v1h-1zM4 31h1v1h-1zM10 31h1v1h-1zM13 31h3v1h-3zM21 31h1v1h-1zM23 31h2v1h-2zM26 31h1v1h-1zM28 31h1v1h-1zM31 31h1v1h-1zM4 32h7v1h-7zM12 32h2v1h-2zM15 32h1v1h-1zM17 32h2v1h-2zM20 32h2v1h-2zM23 32h3v1h-3zM31 32h2v1h-2z";

const KofiIcon = () => (
  <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
    <path d="M11.351 2.715c-2.7 0-4.986.025-6.83.26C2.078 3.285 0 5.154 0 8.61c0 3.506.182 6.13 1.585 8.493 1.584 2.701 4.233 4.182 7.662 4.182h.83c4.209 0 6.494-2.234 7.637-4a9.5 9.5 0 0 0 1.091-2.338C21.792 14.688 24 12.22 24 9.208v-.415c0-3.247-2.13-5.507-5.792-5.87-1.558-.156-2.65-.208-6.857-.208m0 1.947c4.208 0 5.09.052 6.571.182 2.624.311 4.13 1.584 4.13 4v.39c0 2.156-1.792 3.844-3.87 3.844h-.935l-.156.649c-.208 1.013-.597 1.818-1.039 2.546-.909 1.428-2.545 3.064-5.922 3.064h-.805c-2.571 0-4.831-.883-6.078-3.195-1.09-2-1.298-4.155-1.298-7.506 0-2.181.857-3.402 3.012-3.714 1.533-.233 3.559-.26 6.39-.26m6.547 2.287c-.416 0-.65.234-.65.546v2.935c0 .311.234.545.65.545 1.324 0 2.051-.754 2.051-2s-.727-2.026-2.052-2.026m-10.39.182c-1.818 0-3.013 1.48-3.013 3.142 0 1.533.858 2.857 1.949 3.897.727.701 1.87 1.429 2.649 1.896a1.47 1.47 0 0 0 1.507 0c.78-.467 1.922-1.195 2.623-1.896 1.117-1.039 1.974-2.364 1.974-3.897 0-1.662-1.247-3.142-3.039-3.142-1.065 0-1.792.545-2.338 1.298-.493-.753-1.246-1.298-2.312-1.298" />
  </svg>
);

const QrIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 13v4M18 13v3h3M14 20.5h3M20 19v2" />
  </svg>
);

const showQr = () => void showModal(
  <ModalRoot>
    <div style={{ textAlign: "center" }}>
      <svg viewBox="0 0 37 37" width="240" height="240" shapeRendering="crispEdges" role="img" aria-label="QR code for Ko-fi" style={{ background: "#fff", borderRadius: 8 }}>
        <path fill="#000" d={QR} />
      </svg>
      <div style={{ marginTop: 12 }}>Scan to tip on your phone</div>
      <div style={{ opacity: 0.7 }}>{KOFI.replace("https://", "")}</div>
    </div>
  </ModalRoot>,
  window,
);

export const Support = () => (
  <PanelSection title="Support">
    <PanelSectionRow>
      <Field padding="none" childrenContainerWidth="max" inlineWrap="keep-inline" bottomSeparator="none">
        <Focusable flow-children="row" style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <KofiIcon />
          <DialogButton onClick={go.support} style={{ flex: 1, minWidth: 0, padding: 10, fontSize: 14 }}>Tip on Ko-fi</DialogButton>
          <DialogButton onClick={showQr} aria-label="Show QR code" onOKActionDescription="Show QR code" style={{ display: "flex", flex: "none", justifyContent: "center", alignItems: "center", width: 40, minWidth: 0, padding: 10 }}><QrIcon /></DialogButton>
        </Focusable>
      </Field>
    </PanelSectionRow>
  </PanelSection>
);
