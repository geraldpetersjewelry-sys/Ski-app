import { useRef, useState } from "react";
import { FileText, FileDown, Upload, Trash2, Type, Download } from "lucide-react";
import { jsPDF } from "jspdf";
import mammoth from "mammoth/mammoth.browser";
import * as XLSX from "xlsx";
import { Card, SkiButton, inputClass, inputStyle, Field } from "./ui";

type Mode = "images" | "text" | null;

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function DocumentConverter() {
  const [images, setImages] = useState<Array<{ file: File; dataUrl: string }>>([]);
  const [pdfBlob, setPdfBlob] = useState<Blob | null>(null);
  const [text, setText] = useState("");
  const [title, setTitle] = useState("ski-document");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [docxText, setDocxText] = useState<string | null>(null);
  const [docxName, setDocxName] = useState("");
  const [sheetData, setSheetData] = useState<{ name: string; csv: string } | null>(null);
  const [sheetName, setSheetName] = useState("");
  const [mode, setMode] = useState<Mode>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const docxInputRef = useRef<HTMLInputElement>(null);
  const sheetInputRef = useRef<HTMLInputElement>(null);

  function addImages(files: FileList | null) {
    if (!files) return;
    Array.from(files).forEach((file) => {
      if (!file.type.startsWith("image/")) return;
      const reader = new FileReader();
      reader.onload = () => {
        setImages((prev) => [...prev, { file, dataUrl: reader.result as string }]);
      };
      reader.readAsDataURL(file);
    });
  }

  function reset() {
    setImages([]);
    setPdfBlob(null);
    setText("");
    setDocxText(null);
    setSheetData(null);
    setStatus("");
    setMode(null);
  }

  async function imagesToPdf() {
    if (images.length === 0) return;
    setBusy(true);
    try {
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const pageW = pdf.internal.pageSize.getWidth();
      const pageH = pdf.internal.pageSize.getHeight();
      const imagePromises = images.map(
        (img) =>
          new Promise<{ dataUrl: string; ratio: number }>((resolve) => {
            const image = new Image();
            image.onload = () => resolve({ dataUrl: img.dataUrl, ratio: image.height / image.width });
            image.onerror = () => resolve({ dataUrl: img.dataUrl, ratio: 1.414 });
            image.src = img.dataUrl;
          })
      );
      const loaded = await Promise.all(imagePromises);
      loaded.forEach((img, i) => {
        if (i > 0) pdf.addPage();
        const w = pageW - 40;
        const h = Math.min(pageH - 40, w * img.ratio);
        pdf.addImage(img.dataUrl, "JPEG", 20, 20, w, h);
      });
      const blob = pdf.output("blob");
      setPdfBlob(blob);
      download(blob, `${title || "ski-document"}.pdf`);
      setStatus(`PDF created - ${images.length} page${images.length > 1 ? "s" : ""}. Tap Save to download it again.`);
    } catch {
      setStatus("Could not create the PDF. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function textToPdf() {
    if (!text.trim()) return;
    setBusy(true);
    try {
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const lines = pdf.splitTextToSize(text, 500) as string[];
      let y = 40;
      lines.forEach((line) => {
        if (y > 780) {
          pdf.addPage();
          y = 40;
        }
        pdf.text(line, 40, y);
        y += 16;
      });
      pdf.save(`${title || "ski-document"}.pdf`);
      setStatus("Saved text as PDF.");
    } catch {
      setStatus("Could not create the PDF.");
    } finally {
      setBusy(false);
    }
  }

  function textDownload(ext: "txt" | "md") {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    download(blob, `${title || "ski-document"}.${ext}`);
    setStatus(`Saved as .${ext}`);
  }

  async function handleDocx(file: File) {
    setBusy(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      setDocxText(result.value);
      setDocxName(file.name.replace(/\.docx$/i, ""));
      setStatus("Document loaded. Choose an output format below.");
    } catch {
      setStatus("Could not read that .docx file.");
    } finally {
      setBusy(false);
    }
  }

  async function handleSheet(file: File) {
    setBusy(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const workbook = XLSX.read(arrayBuffer);
      const first = workbook.SheetNames[0];
      const csv = XLSX.utils.sheet_to_csv(workbook.Sheets[first]);
      setSheetData({ name: first, csv });
      setSheetName(file.name.replace(/\.(csv|xlsx)$/i, ""));
      setStatus(`Loaded sheet "${first}". Choose an output format below.`);
    } catch {
      setStatus("Could not read that spreadsheet.");
    } finally {
      setBusy(false);
    }
  }

  function sourceToPdf(source: string) {
    setBusy(true);
    try {
      const pdf = new jsPDF({ unit: "pt", format: "a4" });
      const lines = pdf.splitTextToSize(source, 500) as string[];
      let y = 40;
      lines.forEach((line) => {
        if (y > 780) {
          pdf.addPage();
          y = 40;
        }
        pdf.text(line, 40, y);
        y += 16;
      });
      pdf.save(`${(docxName || sheetName || "ski-document")}.pdf`);
      setStatus("Saved as PDF.");
    } catch {
      setStatus("Could not create the PDF.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="mb-3 text-sm font-bold" style={{ color: "var(--ski-text)" }}>What do you want to convert?</h3>
        <div className="grid grid-cols-2 gap-2">
          <SkiButton variant={mode === "images" ? "primary" : "ghost"} onClick={() => setMode("images")}>
            <Upload size={15} /> Images to PDF
          </SkiButton>
          <SkiButton variant={mode === "text" ? "primary" : "ghost"} onClick={() => setMode("text")}>
            <Type size={15} /> Text to file
          </SkiButton>
        </div>
      </Card>

      {mode === "images" && (
        <Card>
          <button
            onClick={() => imageInputRef.current?.click()}
            className="w-full rounded-xl border-2 border-dashed py-8 text-sm font-semibold transition-colors"
            style={{ borderColor: "var(--ski-border)", color: "var(--ski-accent)" }}
          >
            <Upload size={20} className="mx-auto mb-1" />
            Tap to add JPG / PNG / WEBP images
          </button>
          <input
            ref={imageInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(e) => addImages(e.target.files)}
          />
          {images.length > 0 && (
            <>
              <div className="mt-3 grid grid-cols-4 gap-2">
                {images.map((img, i) => (
                  <div key={i} className="relative">
                    <img src={img.dataUrl} alt={`Page ${i + 1}`} className="h-20 w-full rounded-lg object-cover" />
                    <button
                      onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -right-1 -top-1 rounded-full p-1"
                      style={{ backgroundColor: "#C0392B", color: "#fff" }}
                      aria-label="Remove image"
                    >
                      <Trash2 size={11} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-3">
                <Field label="File name (without extension)">
                  <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} style={inputStyle()} />
                </Field>
              </div>
              <SkiButton onClick={imagesToPdf} disabled={busy} className="mt-3 w-full">
                <FileText size={16} /> {busy ? "Creating PDF..." : `Convert ${images.length} page${images.length > 1 ? "s" : ""} to PDF`}
              </SkiButton>
              {pdfBlob && (
                <SkiButton
                  variant="ghost"
                  onClick={() => download(pdfBlob, `${title || "ski-document"}.pdf`)}
                  className="mt-2 w-full"
                >
                  <Download size={16} /> Save PDF
                </SkiButton>
              )}
            </>
          )}
        </Card>
      )}

      {mode === "text" && (
        <Card>
          <div className="space-y-3">
            <Field label="File name (without extension)">
              <input value={title} onChange={(e) => setTitle(e.target.value)} className={inputClass} style={inputStyle()} />
            </Field>
            <Field label="Your text / notes">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={6}
                placeholder="Type or paste your notes..."
                className={inputClass}
                style={{ ...inputStyle(), resize: "vertical" }}
              />
            </Field>
            <div className="grid grid-cols-3 gap-2">
              <SkiButton onClick={textToPdf} disabled={busy || !text.trim()}>
                <FileText size={15} /> PDF
              </SkiButton>
              <SkiButton variant="ghost" onClick={() => textDownload("txt")} disabled={!text.trim()}>
                <FileDown size={15} /> TXT
              </SkiButton>
              <SkiButton variant="ghost" onClick={() => textDownload("md")} disabled={!text.trim()}>
                <FileDown size={15} /> MD
              </SkiButton>
            </div>
          </div>
        </Card>
      )}

      <Card>
        <h3 className="mb-3 text-sm font-bold" style={{ color: "var(--ski-text)" }}>Document & spreadsheet converter</h3>
        <div className="grid grid-cols-2 gap-2">
          <SkiButton variant="ghost" onClick={() => docxInputRef.current?.click()} disabled={busy}>
            <Upload size={15} /> .docx
          </SkiButton>
          <SkiButton variant="ghost" onClick={() => sheetInputRef.current?.click()} disabled={busy}>
            <Upload size={15} /> .csv / .xlsx
          </SkiButton>
        </div>
        <input
          ref={docxInputRef}
          type="file"
          accept=".docx"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleDocx(f);
            e.target.value = "";
          }}
        />
        <input
          ref={sheetInputRef}
          type="file"
          accept=".csv,.xlsx"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleSheet(f);
            e.target.value = "";
          }}
        />

        {docxText !== null && (
          <div className="mt-3 rounded-xl p-3" style={{ backgroundColor: "var(--ski-bg)" }}>
            <p className="mb-2 text-xs font-bold" style={{ color: "var(--ski-text)" }}>{docxName}.docx loaded</p>
            <div className="grid grid-cols-2 gap-2">
              <SkiButton onClick={() => sourceToPdf(docxText)}>
                <FileText size={14} /> To PDF
              </SkiButton>
              <SkiButton
                variant="ghost"
                onClick={() => {
                  download(new Blob([docxText], { type: "text/plain;charset=utf-8" }), `${docxName}.txt`);
                  setStatus("Saved as .txt");
                }}
              >
                <FileDown size={14} /> To TXT
              </SkiButton>
            </div>
          </div>
        )}

        {sheetData && (
          <div className="mt-3 rounded-xl p-3" style={{ backgroundColor: "var(--ski-bg)" }}>
            <p className="mb-2 text-xs font-bold" style={{ color: "var(--ski-text)" }}>Sheet "{sheetData.name}" loaded</p>
            <div className="grid grid-cols-2 gap-2">
              <SkiButton
                onClick={() => {
                  download(new Blob([sheetData.csv], { type: "text/csv;charset=utf-8" }), `${sheetName}.csv`);
                  setStatus("Saved as .csv");
                }}
              >
                <FileDown size={14} /> To CSV
              </SkiButton>
              <SkiButton onClick={() => sourceToPdf(sheetData.csv)}>
                <FileText size={14} /> To PDF
              </SkiButton>
            </div>
          </div>
        )}
      </Card>

      {(status || images.length > 0 || text || docxText !== null || sheetData) && (
        <div className="flex items-center justify-between">
          {status && (
            <p className="text-xs font-semibold" style={{ color: "#1E7D46" }}>{status}</p>
          )}
          <SkiButton variant="ghost" onClick={reset}>
            Start over
          </SkiButton>
        </div>
      )}
    </div>
  );
}
