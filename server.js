import express from "express";
import multer from "multer";
import fetch from "node-fetch";
import FormData from "form-data";

const app = express();
const upload = multer();

app.post("/eps-upload", upload.fields([{ name: "xml" }, { name: "image" }]), async (req, res) => {
  try {
    const auth = req.headers.authorization || "";
    if (!auth.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Missing Bearer token" });
    }
    const token = auth.slice("Bearer ".length);

    const fd = new FormData();
    let xml = req.body?.xml;
    if (!xml && req.files?.xml?.[0]) xml = req.files.xml[0].buffer.toString("utf8");
    if (!xml)
      xml = `<?xml version="1.0" encoding="utf-8"?>
<UploadSiteHostedPicturesRequest xmlns="urn:ebay:apis:eBLBaseComponents"></UploadSiteHostedPicturesRequest>`;

    fd.append("xml", xml, { filename: "body.xml", contentType: "text/xml" });

    const img = req.files?.image?.[0];
    if (!img) return res.status(400).json({ error: "image file required" });
    fd.append("image", img.buffer, { filename: img.originalname || "photo.jpg", contentType: img.mimetype });

    const r = await fetch("https://api.sandbox.ebay.com/ws/api.dll", {
      method: "POST",
      headers: {
        "X-EBAY-API-IAF-TOKEN": token,
        "X-EBAY-API-CALL-NAME": "UploadSiteHostedPictures",
        "X-EBAY-API-SITEID": "0",
        "X-EBAY-API-COMPATIBILITY-LEVEL": "1227",
        "X-EBAY-API-RESPONSE-ENCODING": "XML",
        ...fd.getHeaders(),
      },
      body: fd,
    });

    const text = await r.text();
    res.status(r.ok ? 200 : r.status).send(text);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get("/health", (_, res) => res.send("ok"));
app.listen(3000, () => console.log("Running on port 3000"));
