// server.js
import express from "express";
import cors from "cors";
import multer from "multer";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { PDFDocument } from "pdf-lib";
import { exec } from "child_process";
import Tesseract from "tesseract.js";
import ffmpeg from "fluent-ffmpeg";
import sharp from "sharp";
import dotenv from "dotenv";
import fetch from "node-fetch"; // Remove if Node 20+
import FormData from "form-data";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// --------------------
// FOLDERS
// --------------------
const FRONTEND_DIR = path.join(__dirname, "Frontend");
const UPLOADS_DIR = path.join(__dirname, "uploads");
const COMPRESSED_DIR = path.join(__dirname, "compressed");
const OUTPUTS_DIR = path.join(__dirname, "outputs");

[UPLOADS_DIR, COMPRESSED_DIR, OUTPUTS_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir);
});

// --------------------
// Multer setup
// --------------------
const storageDisk = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const uploadDisk = multer({ storage: storageDisk });
const uploadMemory = multer({ storage: multer.memoryStorage() });

// --------------------
// Middleware
// --------------------
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(FRONTEND_DIR));
app.use("/compressed", express.static(COMPRESSED_DIR));
app.use("/outputs", express.static(OUTPUTS_DIR));

/* =================================================
   IMAGE ROUTES
================================================= */
app.post("/compress", uploadDisk.single("image"), async (req, res) => {
  try {
    const quality = parseInt(req.body.quality) || 80;
    const inputPath = req.file.path;
    const ext = path.extname(req.file.originalname).toLowerCase();
    const outputFileName = `${Date.now()}-${req.file.originalname}`;
    const outputPath = path.join(COMPRESSED_DIR, outputFileName);

    let transformer = sharp(inputPath);
    transformer = ext === ".png"
      ? transformer.png({ quality, compressionLevel: 9 })
      : transformer.jpeg({ quality, mozjpeg: true });

    const metadata = await transformer.toFile(outputPath);
    const originalSize = fs.statSync(inputPath).size;
    const compressedSize = fs.statSync(outputPath).size;
    fs.unlinkSync(inputPath);

    res.json({ success: true, originalSize, compressedSize, width: metadata.width, height: metadata.height, format: ext === ".png" ? "png" : "jpeg", downloadUrl: `/compressed/${outputFileName}` });
  } catch (err) {
    console.error("Compression error:", err);
    res.status(500).json({ success: false, message: "Compression failed" });
  }
});

app.post("/convert", uploadDisk.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No image uploaded" });
    const targetFormat = (req.body.format || "png").toLowerCase();
    const quality = parseInt(req.body.quality) || 90;
    const inputPath = req.file.path;
    const outputFileName = `${Date.now()}.${targetFormat}`;
    const outputPath = path.join(COMPRESSED_DIR, outputFileName);

    let transformer = sharp(inputPath);
    switch (targetFormat) {
      case "jpeg":
      case "jpg": transformer = transformer.jpeg({ quality, mozjpeg: true }); break;
      case "png": transformer = transformer.png({ compressionLevel: 9 }); break;
      case "webp": transformer = transformer.webp({ quality }); break;
      case "gif": transformer = transformer.gif(); break;
      default: return res.status(400).json({ success: false, message: "Unsupported format" });
    }

    await transformer.toFile(outputPath);
    const originalSize = fs.statSync(inputPath).size;
    const convertedSize = fs.statSync(outputPath).size;
    fs.unlinkSync(inputPath);

    res.json({ success: true, originalSize, convertedSize, format: targetFormat, downloadUrl: `/compressed/${outputFileName}` });
  } catch (err) {
    console.error("Image conversion error:", err);
    res.status(500).json({ success: false, message: "Image conversion failed" });
  }
});

app.post("/crop-resize", uploadDisk.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, message: "No image uploaded" });
    const { x = 0, y = 0, width, height, resizeWidth, resizeHeight } = req.body;
    if (!width || !height) return res.status(400).json({ success: false, message: "Invalid crop dimensions" });

    const inputPath = req.file.path;
    const outputFileName = `edited-${Date.now()}.jpg`;
    const outputPath = path.join(COMPRESSED_DIR, outputFileName);

    let transformer = sharp(inputPath).extract({ left: parseInt(x), top: parseInt(y), width: parseInt(width), height: parseInt(height) });
    if (resizeWidth && resizeHeight) transformer = transformer.resize(parseInt(resizeWidth), parseInt(resizeHeight), { fit: "inside" });

    await transformer.toFile(outputPath);
    const originalSize = fs.statSync(inputPath).size;
    const editedSize = fs.statSync(outputPath).size;
    fs.unlinkSync(inputPath);

    res.json({ success: true, originalSize, editedSize, crop: { x, y, width, height }, resize: resizeWidth && resizeHeight ? { width: resizeWidth, height: resizeHeight } : null, format: "jpeg", downloadUrl: `/compressed/${outputFileName}` });
  } catch (err) {
    console.error("Crop/Resize error:", err);
    res.status(500).json({ success: false, message: "Crop/Resize failed" });
  }
});

app.post("/remove-bg", uploadMemory.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send("No file uploaded");
    const form = new FormData();
    form.append("image_file", req.file.buffer, { filename: req.file.originalname, contentType: req.file.mimetype });

    const resp = await fetch("https://api.remove.bg/v1.0/removebg", { method: "POST", headers: { "X-Api-Key": process.env.REMOVEBG_API_KEY }, body: form });
    if (!resp.ok) return res.status(resp.status).send(await resp.text());

    const resultData = await resp.arrayBuffer();
    res.setHeader("Content-Type", "image/png");
    res.send(Buffer.from(resultData));
  } catch (error) {
    console.error("Remove BG Error:", error);
    res.status(500).send("Server error");
  }
});

function mapPositionXY(position, width, height, padding = 50) {
  const positions = {
    topleft: [padding, padding],
    topcenter: [width / 2, padding],
    topright: [width - padding, padding],
    middleleft: [padding, height / 2],
    middlecenter: [width / 2, height / 2],
    middleright: [width - padding, height / 2],
    bottomleft: [padding, height - padding],
    bottomcenter: [width / 2, height - padding],
    bottomright: [width - padding, height - padding]
  };
  const [x, y] = positions[position] || [width / 2, height / 2];
  return { x, y };
}

app.post("/watermark", uploadMemory.single("image"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send("No image uploaded");
    let { text = "Watermark", fontSize = 24, opacity = 1, rotation = 0, position = "middlecenter", color = "#ffffff" } = req.body;
    fontSize = parseInt(fontSize); opacity = parseFloat(opacity); rotation = parseFloat(rotation);

    const input = sharp(req.file.buffer).ensureAlpha();
    const metadata = await input.metadata();
    const { x, y } = mapPositionXY(position, metadata.width, metadata.height);
    const extraPadding = fontSize * 2;

    const svg = `<svg width="${metadata.width + extraPadding}" height="${metadata.height + extraPadding}"><rect width="100%" height="100%" fill="transparent"/><text x="${x + extraPadding / 2}" y="${y + extraPadding / 2}" font-size="${fontSize}" fill="${color}" fill-opacity="${opacity}" dominant-baseline="middle" text-anchor="middle" transform="rotate(${rotation}, ${x + extraPadding / 2}, ${y + extraPadding / 2})">${text}</text></svg>`;

    const outputBuffer = await input.extend({ top: extraPadding / 2, bottom: extraPadding / 2, left: extraPadding / 2, right: extraPadding / 2, background: { r: 0, g: 0, b: 0, alpha: 0 } }).composite([{ input: Buffer.from(svg) }]).toBuffer();
    res.setHeader("Content-Type", req.file.mimetype);
    res.send(outputBuffer);
  } catch (err) {
    console.error(err);
    res.status(500).send("Watermark failed");
  }
});

/* =================================================
   VIDEO ROUTES
================================================= */
app.post("/convert-video", uploadDisk.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });
  const inputPath = req.file.path;
  const format = req.body.format || "mp4";
  const outputFilename = `converted-${Date.now()}.${format}`;
  const outputPath = path.join(OUTPUTS_DIR, outputFilename);

  ffmpeg(inputPath).toFormat(format)
    .on("end", () => { fs.unlinkSync(inputPath); res.json({ success: true, downloadUrl: `/outputs/${outputFilename}` }); })
    .on("error", (err) => { console.error("Conversion error:", err); res.status(500).json({ error: "Video conversion failed" }); })
    .save(outputPath);
});

app.post("/compress-video", uploadDisk.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const inputPath = req.file.path;
  const format = req.body.format || "mp4";
  const outputFileName = `compressed-${Date.now()}.${format}`;
  const outputPath = path.join(OUTPUTS_DIR, outputFileName);

  const qualitySetting = req.body.quality === "1" ? "28" : req.body.quality === "3" ? "18" : "23";

  ffmpeg(inputPath)
    .outputOptions(["-c:v libx264", `-crf ${qualitySetting}`, "-preset veryfast"])
    .output(outputPath)
    .on("end", () => { fs.unlinkSync(inputPath); res.json({ success: true, downloadUrl: `/outputs/${outputFileName}` }); })
    .on("error", (err) => { console.error("Compression error:", err); res.status(500).json({ error: "Compression failed" }); })
    .run();
});

app.post("/trim-video", uploadDisk.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });
  const inputPath = req.file.path;
  const { startTime, endTime } = req.body;
  if (!startTime || !endTime) return res.status(400).json({ error: "Start and end time required" });

  const outputFileName = `trimmed-${Date.now()}.mp4`;
  const outputPath = path.join(OUTPUTS_DIR, outputFileName);

  ffmpeg(inputPath)
    .setStartTime(startTime)
    .setDuration(endTime - startTime)
    .output(outputPath)
    .on("end", () => { fs.unlinkSync(inputPath); res.json({ success: true, downloadUrl: `/outputs/${outputFileName}` }); })
    .on("error", (err) => { console.error("Trim error:", err); res.status(500).json({ error: "Trimming failed" }); })
    .run();
});

app.post("/extract-audio", uploadDisk.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });
  const inputPath = req.file.path;
  const format = req.body.format || "mp3";
  const outputFileName = `audio-${Date.now()}.${format}`;
  const outputPath = path.join(OUTPUTS_DIR, outputFileName);

  ffmpeg(inputPath)
    .noVideo()
    .toFormat(format)
    .on("end", () => { fs.unlinkSync(inputPath); res.json({ success: true, downloadUrl: `/outputs/${outputFileName}` }); })
    .on("error", (err) => { console.error("Audio extraction error:", err); res.status(500).json({ error: "Audio extraction failed" }); })
    .save(outputPath);
});

/* =================================================
   PDF ROUTES
================================================= */
app.post("/merge-pdf", uploadDisk.array("files"), async (req, res) => {
  try {
    if (!req.files || req.files.length < 2) return res.status(400).send("Upload at least 2 PDFs");

    const mergedPdf = await PDFDocument.create();
    for (let file of req.files) {
      const pdfBytes = fs.readFileSync(file.path);
      const pdf = await PDFDocument.load(pdfBytes);
      const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
      copiedPages.forEach(page => mergedPdf.addPage(page));
      fs.unlinkSync(file.path);
    }

    const outputPath = path.join(OUTPUTS_DIR, `merged_${Date.now()}.pdf`);
    fs.writeFileSync(outputPath, await mergedPdf.save());
    res.download(outputPath, "merged.pdf", () => fs.unlinkSync(outputPath));
  } catch (err) {
    console.error("Merge error:", err);
    res.status(500).send("Error merging PDFs");
  }
});

app.post("/split-pdf", uploadDisk.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).send("No file uploaded");

    const { startPage, endPage } = req.body;
    const pdfBytes = fs.readFileSync(req.file.path);
    const pdf = await PDFDocument.load(pdfBytes);

    const start = parseInt(startPage) - 1;
    const end = parseInt(endPage);

    if (start < 0 || end > pdf.getPageCount() || start >= end) return res.status(400).send("Invalid page range");

    const newPdf = await PDFDocument.create();
    const copiedPages = await newPdf.copyPages(pdf, [...Array(end - start).keys()].map(i => i + start));
    copiedPages.forEach(page => newPdf.addPage(page));

    const outputPath = path.join(OUTPUTS_DIR, `split_${Date.now()}.pdf`);
    fs.writeFileSync(outputPath, await newPdf.save());

    fs.unlinkSync(req.file.path);
    res.download(outputPath, "split.pdf", () => fs.unlinkSync(outputPath));
  } catch (err) {
    console.error("Split error:", err);
    res.status(500).send("Error splitting PDF");
  }
});

app.post("/compress-pdf", uploadDisk.single("pdf"), (req, res) => {
  if (!req.file) return res.status(400).send("No PDF uploaded");
  const inputPath = req.file.path;
  const outputPath = path.join(OUTPUTS_DIR, `compressed-${Date.now()}.pdf`);

  const gsCandidates = [
    "gswin64c",
    "C:\\Program Files\\gs\\gs10.06.0\\bin\\gswin64c.exe",
    "C:\\Program Files\\gs\\gs10.05.1\\bin\\gswin64c.exe",
  ];
  const gsPath = gsCandidates.find(p => p === "gswin64c" || fs.existsSync(p));
  if (!gsPath) return res.status(500).send("Ghostscript not found");

  const command = `"${gsPath}" -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=/ebook -dNOPAUSE -dQUIET -dBATCH -sOutputFile="${outputPath}" "${inputPath}"`;
  exec(command, (error, stdout, stderr) => {
    fs.unlinkSync(inputPath);
    if (error) return res.status(500).send("PDF compression failed");
    res.download(outputPath, "compressed.pdf", () => fs.unlinkSync(outputPath));
  });
});

/* =================================================
   OCR ROUTE
================================================= */
app.post("/ocr", uploadDisk.single("file"), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });

    const filePath = req.file.path;
    const ext = path.extname(filePath).toLowerCase();
    const { language } = req.body;
    let imagePath = filePath;

    if (ext === ".pdf") {
      const command = `soffice --headless --convert-to png --outdir "${UPLOADS_DIR}" "${filePath}"`;
      await new Promise((resolve, reject) => exec(command, (err) => err ? reject(err) : resolve()));
      const files = fs.readdirSync(UPLOADS_DIR).filter(f => f.endsWith(".png"));
      imagePath = path.join(UPLOADS_DIR, files.sort((a, b) => fs.statSync(path.join(UPLOADS_DIR, b)).mtime - fs.statSync(path.join(UPLOADS_DIR, a)).mtime)[0]);
    }

    const result = await Tesseract.recognize(imagePath, language || "eng", { logger: m => console.log(m) });

    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    if (fs.existsSync(imagePath) && imagePath !== filePath) fs.unlinkSync(imagePath);

    res.json({ text: result.data.text, confidence: result.data.confidence });
  } catch (err) {
    console.error("OCR error:", err);
    res.status(500).json({ error: "Failed to process OCR" });
  }
});

/* =================================================
   DOCUMENT CONVERSION ROUTE
================================================= */
const formatMap = { pdf: "pdf", docx: "docx", xlsx: "xlsx", pptx: "pptx", txt: "txt:Text", jpg: "jpg", png: "png" };
app.post("/convert-document", uploadDisk.single("file"), (req, res) => {
  if (!req.file) return res.status(400).send("No file uploaded");

  const targetFormat = req.body.format?.toLowerCase();
  if (!targetFormat || !formatMap[targetFormat]) return res.status(400).send("Unsupported target format");

  const inputPath = path.resolve(req.file.path);
  const command = `soffice --headless --convert-to "${formatMap[targetFormat]}" --outdir "${UPLOADS_DIR}" "${inputPath}"`;

  exec(command, (error) => {
    if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
    if (error) return res.status(500).send("Conversion failed");

    const files = fs.readdirSync(UPLOADS_DIR)
      .map(file => ({ name: file, time: fs.statSync(path.join(UPLOADS_DIR, file)).mtime.getTime() }))
      .sort((a, b) => b.time - a.time);

    if (!files.length) return res.status(500).send("Converted file not found");

    const latestFile = path.join(UPLOADS_DIR, files[0].name);
    res.download(latestFile, `converted.${targetFormat}`, () => fs.existsSync(latestFile) && fs.unlinkSync(latestFile));
  });
});

/* =================================================
   DEFAULT ROUTE
================================================= */
app.get("/", (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, "index.html"));
});

/* =================================================
   START SERVER
================================================= */
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
