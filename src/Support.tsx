import { DialogButton, Field, Focusable, ModalRoot, PanelSection, PanelSectionRow, showModal } from "@decky/ui";
import { go, KOFI } from "./steam/actions";

/** The QR code for KOFI, drawn ahead of time so no QR library ships. Make a new one if the address changes. */
const QR = "M4 4h7v1h-7zM12 4h2v1h-2zM15 4h2v1h-2zM18 4h1v1h-1zM20 4h1v1h-1zM22 4h7v1h-7zM4 5h1v1h-1zM10 5h1v1h-1zM14 5h1v1h-1zM17 5h2v1h-2zM20 5h1v1h-1zM22 5h1v1h-1zM28 5h1v1h-1zM4 6h1v1h-1zM6 6h3v1h-3zM10 6h1v1h-1zM12 6h1v1h-1zM14 6h1v1h-1zM17 6h1v1h-1zM19 6h1v1h-1zM22 6h1v1h-1zM24 6h3v1h-3zM28 6h1v1h-1zM4 7h1v1h-1zM6 7h3v1h-3zM10 7h1v1h-1zM13 7h3v1h-3zM17 7h3v1h-3zM22 7h1v1h-1zM24 7h3v1h-3zM28 7h1v1h-1zM4 8h1v1h-1zM6 8h3v1h-3zM10 8h1v1h-1zM16 8h1v1h-1zM18 8h1v1h-1zM22 8h1v1h-1zM24 8h3v1h-3zM28 8h1v1h-1zM4 9h1v1h-1zM10 9h1v1h-1zM12 9h4v1h-4zM17 9h1v1h-1zM20 9h1v1h-1zM22 9h1v1h-1zM28 9h1v1h-1zM4 10h7v1h-7zM12 10h1v1h-1zM14 10h1v1h-1zM16 10h1v1h-1zM18 10h1v1h-1zM20 10h1v1h-1zM22 10h7v1h-7zM14 11h1v1h-1zM19 11h2v1h-2zM4 12h1v1h-1zM6 12h1v1h-1zM10 12h2v1h-2zM13 12h1v1h-1zM16 12h1v1h-1zM20 12h1v1h-1zM23 12h1v1h-1zM26 12h1v1h-1zM28 12h1v1h-1zM6 13h1v1h-1zM8 13h1v1h-1zM11 13h4v1h-4zM17 13h4v1h-4zM22 13h2v1h-2zM25 13h1v1h-1zM27 13h2v1h-2zM4 14h1v1h-1zM8 14h4v1h-4zM14 14h1v1h-1zM17 14h3v1h-3zM25 14h2v1h-2zM28 14h1v1h-1zM4 15h1v1h-1zM8 15h2v1h-2zM16 15h1v1h-1zM18 15h2v1h-2zM21 15h2v1h-2zM24 15h2v1h-2zM6 16h2v1h-2zM10 16h7v1h-7zM19 16h5v1h-5zM28 16h1v1h-1zM8 17h1v1h-1zM12 17h3v1h-3zM19 17h2v1h-2zM22 17h2v1h-2zM27 17h2v1h-2zM4 18h3v1h-3zM8 18h1v1h-1zM10 18h1v1h-1zM12 18h1v1h-1zM14 18h4v1h-4zM19 18h2v1h-2zM25 18h2v1h-2zM28 18h1v1h-1zM6 19h1v1h-1zM8 19h1v1h-1zM11 19h1v1h-1zM13 19h2v1h-2zM18 19h4v1h-4zM23 19h3v1h-3zM4 20h2v1h-2zM8 20h1v1h-1zM10 20h1v1h-1zM12 20h1v1h-1zM15 20h2v1h-2zM20 20h5v1h-5zM27 20h1v1h-1zM12 21h2v1h-2zM17 21h1v1h-1zM20 21h1v1h-1zM24 21h1v1h-1zM28 21h1v1h-1zM4 22h7v1h-7zM12 22h2v1h-2zM15 22h1v1h-1zM20 22h1v1h-1zM22 22h1v1h-1zM24 22h1v1h-1zM28 22h1v1h-1zM4 23h1v1h-1zM10 23h1v1h-1zM15 23h1v1h-1zM20 23h1v1h-1zM24 23h1v1h-1zM27 23h1v1h-1zM4 24h1v1h-1zM6 24h3v1h-3zM10 24h1v1h-1zM15 24h1v1h-1zM19 24h6v1h-6zM27 24h1v1h-1zM4 25h1v1h-1zM6 25h3v1h-3zM10 25h1v1h-1zM13 25h5v1h-5zM19 25h1v1h-1zM21 25h1v1h-1zM24 25h1v1h-1zM26 25h2v1h-2zM4 26h1v1h-1zM6 26h3v1h-3zM10 26h1v1h-1zM12 26h1v1h-1zM15 26h1v1h-1zM19 26h1v1h-1zM21 26h1v1h-1zM23 26h3v1h-3zM27 26h2v1h-2zM4 27h1v1h-1zM10 27h1v1h-1zM13 27h2v1h-2zM16 27h1v1h-1zM20 27h2v1h-2zM23 27h2v1h-2zM4 28h7v1h-7zM12 28h1v1h-1zM14 28h3v1h-3zM20 28h2v1h-2zM25 28h1v1h-1zM28 28h1v1h-1z";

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
      <svg viewBox="0 0 33 33" width="240" height="240" shapeRendering="crispEdges" role="img" aria-label="QR code for Ko-fi" style={{ background: "#fff", borderRadius: 8 }}>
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
          <DialogButton onClick={go.support} style={{ flex: 1, minWidth: 0, height: 40, padding: "0 10px" }}>Tip on Ko-fi</DialogButton>
          <DialogButton onClick={showQr} aria-label="Show QR code" onOKActionDescription="Show QR code" style={{ display: "flex", flex: "none", justifyContent: "center", alignItems: "center", width: 40, height: 40, minWidth: 0, padding: 0 }}><QrIcon /></DialogButton>
        </Focusable>
      </Field>
    </PanelSectionRow>
  </PanelSection>
);
