import * as service from "../services/analyticsService.js";

export const getAvgPerMinute = async (req, res) => {
  try {
    const { deviceId, tag, from, to } = req.query;

    if (!deviceId || !tag) {
      return res.status(400).json({
        success: false,
        message: "deviceId and tag required"
      });
    }

    const toTime = to ? new Date(to) : new Date();
    const fromTime = from
      ? new Date(from)
      : new Date(toTime.getTime() - 60 * 60 * 1000); // default 1 hour

    if (isNaN(Number(deviceId))) {
      return res.status(400).json({
        success: false,
        message: "Invalid deviceId"
      });
    }
    if (
      isNaN(fromTime.getTime()) ||
      isNaN(toTime.getTime())
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid date format"
      });
    }

    const data = await service.getAvgPerMinute(
      deviceId,
      tag,
      fromTime,
      toTime
    );

    res.json({
      success: true,
      data
    });

  } catch (err) {
    console.error("Analytics Error:", err.message);
    res.status(500).json({
      success: false,
      message: err.message
    });
  }
};