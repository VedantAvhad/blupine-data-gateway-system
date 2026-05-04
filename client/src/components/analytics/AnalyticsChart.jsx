import React, { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ResponsiveContainer
} from "recharts";

const AnalyticsChart = ({ deviceId, tag }) => {
  const API = import.meta.env.VITE_API_URL;

  const [data, setData] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      if (!deviceId || !tag) return;

      try {
        const res = await fetch(
          `${API}/api/analytics/avg?deviceId=${deviceId}&tag=${tag}`
        );

        const json = await res.json();

        const formatted = json.data.map((d) => ({
          time: new Date(d.time).toLocaleTimeString(),
          value: {
            value: Number(d.avg_value),
            unit: d.unit || null
          }
        }));

        setData(formatted);

      } catch (err) {
        console.error("Chart error:", err);
      }
    };

    fetchData();
  }, [deviceId, tag]);

  useEffect(() => {
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [deviceId, tag]);

  if (!tag) return <p className="text-muted">Select a parameter to view chart</p>;

  return (
    <div style={{ width: "100%", height: 300 }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          <XAxis dataKey="time" />
          <YAxis />
          <Tooltip />
          <Line
            type="monotone"
            dataKey="value.value"
            stroke="#007bff"
            strokeWidth={2}
            dot={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default AnalyticsChart;