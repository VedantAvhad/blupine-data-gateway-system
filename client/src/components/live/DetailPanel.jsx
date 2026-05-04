import React, { useState } from "react";
import AnalyticsChart from "../analytics/AnalyticsChart";

// 🔥 Status color logic
const getStatusColor = (status) => {
  if (!status) return "gray";
  if (typeof status !== "string") return "black";

  if (status.toLowerCase().includes("fault")) return "red";
  if (status.toLowerCase().includes("warn")) return "orange";
  return "green";
};

const DetailPanel = ({ selected, liveData }) => {
  // ================= EMPTY STATE =================
  if (!selected) {
    return (
      <div className="text-muted">
        <p>Select a device from tree or table</p>
      </div>
    );
  }

  const deviceName = selected?.data?.name;
  const deviceData = liveData[deviceName];
  const [selectedTag, setSelectedTag] = useState(null);

  // ================= NO DATA =================
  if (!deviceData) {
    return (
      <div className="text-muted">
        <p>No live data available for <b>{deviceName}</b></p>
      </div>
    );
  }

  return (
    <div>
      <h5>{deviceName} — Details</h5>

      {/* ================= TABLE ================= */}
      <table className="table table-bordered table-sm">
        <thead>
          <tr>
            <th style={{ width: "40%" }}>Parameter</th>
            <th style={{ width: "30%" }}>Value</th>
            <th style={{ width: "30%" }}>Status</th>
          </tr>
        </thead>

        <tbody>
          {Object.entries(deviceData).map(([key, value]) => {
            const isStatus = key.toLowerCase().includes("status");

            return (
              <tr
                key={key}
                style={{
                  cursor: "pointer",
                  background: selectedTag === key ? "#eef5ff" : "transparent"
                }}
                onClick={() => setSelectedTag(key)}
              >
                <td>{key}</td> 

                {/* VALUE */}
                <td>
                  {value ?? "-"}
                </td>

                {/* STATUS */}
                <td>
                  {isStatus ? (
                    <span
                      style={{
                        color: getStatusColor(value),
                        fontWeight: "bold",
                      }}
                    >
                      {value || "OK"}
                    </span>
                  ) : (
                    <span style={{ color: "green" }}>OK</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      {/* ================= FUTURE PLACEHOLDER ================= */}
      <div className="mt-4">
        <h6>Trend</h6>

        <AnalyticsChart
          deviceId={selected.data.id}   // ✅ correct from tree
          tag={selectedTag}            // ✅ dynamic
        />
      </div>
    </div>
  );
};

export default DetailPanel;