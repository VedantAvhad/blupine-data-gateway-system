import React from "react";

const getColor = (type) => {
  switch (type) {
    case "HIGH":
      return "red";

    case "SPIKE":
      return "orange";

    case "LOW":
      return "blue";

    case "FAULT":
      return "purple";

    default:
      return "gray";
  }
};

const EventsTable = ({ events, selected }) => {
  const filtered = selected?.data?.name
    ? events.filter(e => e.deviceName === selected.data.name)
    : events;

  return (
    <div className="card p-2 mb-3">
      <h6>Active Alarms</h6>

      <table className="table table-sm table-bordered">
        <thead>
          <tr>
            <th>Time</th>
            <th>Device</th>
            <th>Tag</th>
            <th>Value</th>
            <th>Type</th>
          </tr>
        </thead>

        <tbody>
          {filtered.map((e, i) => (
            <tr key={i}>
              <td>{new Date(e.created_at).toLocaleTimeString()}</td>
              <td>{e.deviceName}</td>
              <td>{e.tag}</td>
              <td>{e.value}</td>
              <td style={{
                color: getColor(e.type),
                fontWeight: "bold"
              }}>
                {e.type}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {filtered.length === 0 && (
        <p className="text-muted">No events</p>
      )}
    </div>
  );
};

export default EventsTable;