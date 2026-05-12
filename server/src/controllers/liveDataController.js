import * as service from "../services/liveDataService.js";

// ================= SINGLE INGEST =================
export const ingestLiveData = async (req, res) => {
  try {

    const {
      deviceName,
      data,
      timestamp
    } = req.body;

    if (!deviceName || !data) {
      return res.status(400).json({
        success: false,
        message: "Invalid payload"
      });
    }

    const io = req.app.get("io");

    await service.ingestLiveData(
      null,
      deviceName,
      data,
      io,
      timestamp
    );

    res.json({
      success: true,
      message: "Data stored"
    });

  } catch (err) {

    console.error(
      "Single ingest error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// ================= BATCH INGEST =================
export const ingestBatchLiveData = async (req, res) => {
  try {

    const { payloads } = req.body;

    if (!Array.isArray(payloads)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payloads"
      });
    }

    if (payloads.length > 1000) {
      return res.status(400).json({
        success: false,
        message: "Batch too large"
      });
    }

    const io = req.app.get("io");

    const acked_event_ids = [];

    for (const item of payloads) {

      if (
        !item.deviceName ||
        !item.data ||
        !item.event_id
      ) {
        continue;
      }

      try {

        await service.ingestLiveData(
          item.event_id,
          item.deviceName,
          item.data,
          io,
          item.timestamp
        );

        acked_event_ids.push(
          item.event_id
        );

      } catch (err) {

        console.error(
          `Payload failed: ${item.event_id}`,
          err.message
        );
      }
    }

    return res.json({
      success: true,
      acked_event_ids
    });

  } catch (err) {

    console.error(
      "Batch ingest error:",
      err.message
    );

    return res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};