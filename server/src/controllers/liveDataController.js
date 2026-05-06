import * as service from "../services/liveDataService.js";

export const ingestLiveData = async (req, res) => {
  try {
    // const { deviceId, data } = req.body;
    const { deviceName, data, timestamp } = req.body;

    if (!deviceName || !data) {
      return res.status(400).json({ message: "Invalid payload" });
    }

    const io = req.app.get("io");

    // await service.ingestLiveData(deviceId, data, io);
    await service.ingestLiveData(deviceName, data, io, timestamp);

    res.json({ message: "Data stored" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};
export const ingestBatchLiveData = async (req, res) => {
  try {
    const { payloads } = req.body;

    if (!Array.isArray(payloads)) {
      return res.status(400).json({
        message: "Invalid payloads"
      });
    }

    const io = req.app.get("io");

    for (const item of payloads) {
      await service.ingestLiveData(
        item.deviceName,
        item.data,
        io,
        item.timestamp
      );
    }

    res.json({
      success: true
    });

  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: err.message
    });
  }
};