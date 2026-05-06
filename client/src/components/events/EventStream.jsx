import React from "react";

const EventStream = ({ events }) => {
  return (
    <div className="card p-2">
      <h6>Event Stream</h6>

      <div style={{
        maxHeight: "200px",
        overflowY: "auto",
        fontSize: "13px"
      }}>
        {events.map((e, i) => (
          <div key={i} style={{
            borderBottom: "1px solid #eee",
            padding: "4px 0"
          }}>
            ⚠️ {e.deviceName} → {e.tag} = {e.value} ({e.type})
          </div>
        ))}
      </div>
    </div>
  );
};

export default EventStream;