
import express from "express";
import multer from "multer";
import ffmpeg from "fluent-ffmpeg";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";

const app = express();
const PORT = 3000;


const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const upload = multer({ dest: "uploads/" });


app.use(express.static(path.join(__dirname, "public")));


if (!fs.existsSync("outputs")) {
  fs.mkdirSync("outputs");
}

/* ---------------------------------------------------
   Convert Video → Another Format
--------------------------------------------------- */
app.post("/convert", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const inputPath = req.file.path;
  const format = req.body.format || "mp4";
  const outputFilename = `converted-${Date.now()}.${format}`;
  const outputPath = path.join("outputs", outputFilename);

  ffmpeg(inputPath)
    .toFormat(format)
    .on("end", () => {
      fs.unlinkSync(inputPath);
      res.json({ success: true, downloadUrl: `/outputs/${outputFilename}` });
    })
    .on("error", (err) => {
      console.error("Conversion error:", err);
      res.status(500).json({ error: "Video conversion failed" });
    })
    .save(outputPath);
});

/* ---------------------------------------------------
   Compress Video
--------------------------------------------------- */
app.post("/compress", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const inputPath = req.file.path;
  const outputFileName = `compressed-${Date.now()}.${req.body.format || "mp4"}`;
  const outputPath = path.join("outputs", outputFileName);

  let qualitySetting;
  switch (req.body.quality) {
    case "1":
      qualitySetting = "28"; 
      break;
    case "2":
      qualitySetting = "23"; 
      break;
    case "3":
      qualitySetting = "18"; 
      break;
    default:
      qualitySetting = "23";
  }

  ffmpeg(inputPath)
    .outputOptions(["-c:v libx264", `-crf ${qualitySetting}`, "-preset veryfast"])
    .output(outputPath)
    .on("end", () => {
      fs.unlinkSync(inputPath);
      res.json({ success: true, downloadUrl: `/outputs/${outputFileName}` });
    })
    .on("error", (err) => {
      console.error("Compression error:", err);
      res.status(500).json({ error: "Compression failed" });
    })
    .run();
});

/* ---------------------------------------------------
   Convert Video → GIF
--------------------------------------------------- */
app.post("/api/convert-to-gif", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const inputPath = req.file.path;
  const outputFilename = `${Date.now()}.gif`;
  const outputPath = path.join("outputs", outputFilename);

  ffmpeg(inputPath)
    .setStartTime("0")
    .duration(5) 
    .outputOptions(["-vf", "fps=10,scale=320:-1:flags=lanczos"])
    .save(outputPath)
    .on("end", () => {
      fs.unlinkSync(inputPath);
      res.json({ gifUrl: `/outputs/${outputFilename}` });
    })
    .on("error", (err) => {
      console.error("GIF Conversion error:", err);
      res.status(500).json({ error: "GIF conversion failed" });
    });
});

/* ---------------------------------------------------
   Trim Video
--------------------------------------------------- */
app.post("/trim-video", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const inputPath = req.file.path;
  const { startTime, endTime } = req.body;

  if (!startTime || !endTime) {
    return res.status(400).json({ error: "Start and end time required" });
  }

  const outputFileName = `trimmed-${Date.now()}.mp4`;
  const outputPath = path.join("outputs", outputFileName);

  ffmpeg(inputPath)
    .setStartTime(startTime)
    .setDuration(endTime - startTime)
    .output(outputPath)
    .on("end", () => {
      fs.unlinkSync(inputPath);
      res.json({ success: true, downloadUrl: `/outputs/${outputFileName}` });
    })
    .on("error", (err) => {
      console.error("Trim error:", err);
      res.status(500).json({ error: "Trimming failed" });
    })
    .run();
});

/* ---------------------------------------------------
   Extract Audio
--------------------------------------------------- */
app.post("/extract-audio", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).json({ error: "No video uploaded" });

  const inputPath = req.file.path;
  const format = req.body.format || "mp3";
  const outputFileName = `audio-${Date.now()}.${format}`;
  const outputPath = path.join("outputs", outputFileName);

  ffmpeg(inputPath)
    .noVideo()
    .toFormat(format)
    .on("end", () => {
      fs.unlinkSync(inputPath);
      res.json({ success: true, downloadUrl: `/outputs/${outputFileName}` });
    })
    .on("error", (err) => {
      console.error("Audio extraction error:", err);
      res.status(500).json({ error: "Audio extraction failed" });
    })
    .save(outputPath);
});

/* ---------------------------------------------------
   Serve output files
--------------------------------------------------- */
app.use("/outputs", express.static(path.join(__dirname, "outputs")));

/* ---------------------------------------------------
   Default route
--------------------------------------------------- */
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

/* ---------------------------------------------------
   Start server
--------------------------------------------------- */
app.listen(PORT, () => {
  console.log(`✅ Server running at http://localhost:${PORT}`);
});
