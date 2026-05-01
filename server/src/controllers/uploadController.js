import * as service from "../services/uploadService.js";

export const uploadRegisters = async (req, res) => {
  try {
    const { modelId } = req.body;

    if (!req.file) {
      return res.status(400).json({ message: "File required" });
    }

    if (!modelId) {
      return res.status(400).json({ message: "modelId required" });
    }

    const result = await service.processExcel(
      req.file.buffer,
      modelId
    );

    res.json(result);

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};