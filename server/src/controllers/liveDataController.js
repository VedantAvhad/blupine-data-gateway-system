import * as service from "../services/liveDataService.js";

export const ingestLiveData = async (req, res) => {
  try {
    // const { deviceId, data } = req.body;
    const { device, data } = req.body;

    if (!deviceId || !data) {
      return res.status(400).json({ message: "Invalid payload" });
    }

    const io = req.app.get("io");

    // await service.ingestLiveData(deviceId, data, io);
    await service.ingestLiveData(device, data, io);

    res.json({ message: "Data stored" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: err.message });
  }
};