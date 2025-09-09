// routes/audio.js
const express = require("express");
const multer = require("multer");
const ffmpeg = require("fluent-ffmpeg");
const path = require("path");
const fs = require("fs");

const router = express.Router();

// File upload setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/"),
  filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

// Extract audio (always MP3)
router.post("/", upload.single("video"), (req, res) => {
  if (!req.file) return res.status(400).send("No video uploaded");

  const inputPath = req.file.path;
  const outputPath = path.join("outputs", `${Date.now()}.mp3`);

  ffmpeg(inputPath)
    .noVideo()
    .audioCodec("libmp3lame")
    .save(outputPath)
    .on("end", () => {
      res.download(outputPath, "extracted-audio.mp3", () => {
        fs.unlinkSync(inputPath);
        fs.unlinkSync(outputPath);
      });
    })
    .on("error", (err) => {
      console.error(err);
      res.status(500).send("Audio extraction failed");
    });
});

module.exports = router;