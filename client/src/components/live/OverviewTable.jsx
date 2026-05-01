import React, { useState, useMemo, useEffect } from "react";
import "./OverviewTable.css";

// 🔥 Status color logic
const getStatusColor = (status) => {
  if (!status) return "gray";
  if (typeof status !== "string") return "black";

  if (status.toLowerCase().includes("fault")) return "red";
  if (status.toLowerCase().includes("warn")) return "orange";
  return "green";
};

// 🔥 Extract dynamic keys
const getAllKeys = (liveData) => {
  const keys = new Set();

  Object.values(liveData).forEach((deviceData) => {
    Object.keys(deviceData || {}).forEach((k) => {
      if (k !== "_lastUpdate") keys.add(k); // 🔥 IMPORTANT
    });
  });

  return Array.from(keys);
};

// 🔥 Grouping
const groupKeys = (keys) => {
  return {
    electrical: keys.filter((k) =>
      ["Voltage", "Current", "Power"].includes(k)
    ),
    others: keys.filter(
      (k) => !["Voltage", "Current", "Power"].includes(k)
    ),
  };
};

const OverviewTable = ({ liveData, onSelect, selected, getDeviceStatus }) => {
  // 🔥 all keys
  const allKeys = useMemo(() => getAllKeys(liveData), [liveData]);

  // 🔥 visible keys
  const [visibleKeys, setVisibleKeys] = useState(allKeys);

  // 🔥 dropdown toggle
  const [showFilter, setShowFilter] = useState(false);

  // 🔥 sync keys
  useEffect(() => {
    setVisibleKeys(allKeys);
  }, [allKeys]);

  // 🔥 grouping based on visible keys
  const grouped = groupKeys(visibleKeys);

  // 🔥 SCADA logic: filter data if device selected
  const filteredData = useMemo(() => {
    if (!selected) return liveData;

    if (selected.type === "device_live") {
      return {
        [selected.data.name]: liveData[selected.data.name],
      };
    }

    return liveData;
  }, [liveData, selected]);

  return (
    <div className="overview-container">
      <h5>Device Overview</h5>

      {/* ================= DROPDOWN FILTER ================= */}
      <div className="column-filter-dropdown">
        <button
          className="btn btn-sm btn-outline-primary"
          onClick={() => setShowFilter((prev) => !prev)}
        >
          Columns ⚙️
        </button>

        {showFilter && (
          <div className="dropdown-panel">

            <div className="filter-actions">
              <button onClick={() => setVisibleKeys(allKeys)}>
                Select All
              </button>

              <button onClick={() => setVisibleKeys([])}>
                Clear
              </button>
            </div>

            {allKeys.map((key) => (
              <label key={key}>
                <input
                  type="checkbox"
                  checked={visibleKeys.includes(key)}
                  onChange={() => {
                    setVisibleKeys((prev) =>
                      prev.includes(key)
                        ? prev.filter((k) => k !== key)
                        : [...prev, key]
                    );
                  }}
                />
                {key}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* ================= TABLE ================= */}
      <div className="table-wrapper">
        <table className="table table-bordered table-sm overview-table">

          {/* HEADER */}
          <thead>
            <tr>
              <th className="sticky-col" rowSpan={2}>
                Device
              </th>
              <th rowSpan={2}>Health</th>

              {grouped.electrical.length > 0 && (
                <th colSpan={grouped.electrical.length} className="group-header">
                  Electrical
                </th>
              )}

              {grouped.others.length > 0 && (
                <th colSpan={grouped.others.length} className="group-header">
                  Others
                </th>
              )}
            </tr>

            <tr>
              {grouped.electrical.map((k) => (
                <th key={k}>{k}</th>
              ))}

              {grouped.others.map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>

          {/* BODY */}
          <tbody>
            {Object.entries(filteredData).map(([device, values]) => (
              <tr
                key={device}
                onClick={() =>
                  onSelect({
                    type: "device_live",
                    data: { name: device },
                  })
                }
              >
                <td className="sticky-col">{device}</td>
                <td>
                  {(() => {
                    // const status = getDeviceStatus(device);
                    const status = values?.health || "OFFLINE";

                    const color =
                      status === "ONLINE"
                        ? "green"
                        : status === "STALE"
                        ? "orange"
                        : "red";

                    return (
                      <span style={{ color, fontWeight: "bold" }}>
                        {status}
                      </span>
                    );
                  })()}
                </td>

                {[...grouped.electrical, ...grouped.others].map((k) => (
                  <td key={k}>
                    {k === "Status" ? (
                      <span
                        style={{
                          color: getStatusColor(values?.[k]),
                          fontWeight: "bold",
                        }}
                      >
                        {values?.[k] ?? "OK"}
                      </span>
                    ) : (
                      values?.[k] ?? "-"
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>

        </table>
      </div>
    </div>
  );
};

export default OverviewTable;