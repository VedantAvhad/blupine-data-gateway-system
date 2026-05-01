import React, { useEffect, useState } from "react";

const API = import.meta.env.VITE_API_URL;

const ConfigDetails = ({ selected, onSuccess, onSelect }) => {
  const token = localStorage.getItem("token");

  const [form, setForm] = useState({});
  const [loading, setLoading] = useState(false);
  const [deviceTypes, setDeviceTypes] = useState([]);

  const isEdit = selected?.type?.startsWith("edit_");
  const baseType = isEdit
    ? selected.type.replace("edit_", "")
    : selected.type;

  // ================= PREFILL =================
  useEffect(() => {
    if (!selected) return;

    if (isEdit) {
      const d = selected.data;

      setForm({
        displayName: d.display_name || "",
        address: d.address || "",
        functionCode: d.function_code || "",
        type: d.type || "",
        multiplier: d.multiplier || "",
        unit: d.unit || "",
        category: d.category || "",
        description: d.description || "",
      });
    } else {
      setForm({});
    }

    // 👉 FETCH DEVICE TYPES FOR ASSIGN
    if (selected.type === "assign_deviceType") {
      fetch(`${API}/api/config/device-types`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((res) => res.json())
        .then((data) => {
          // handle both formats
          setDeviceTypes(data.data || data);
        })
        .catch((err) => {
          console.error(err);
          alert("Failed to load device types");
        });
    }
  }, [selected]);

  if (!selected) {
    return (
      <div className="config-placeholder">
        <h5>Select something from the left</h5>
        <p>Choose or create configuration</p>
      </div>
    );
  }

  // ================= SUBMIT =================
  const handleSubmit = async () => {
    let url = "";
    let body = {};
    let method = isEdit ? "PUT" : "POST";

    // ---------- ASSIGN DEVICE TYPE (TOP PRIORITY) ----------
    if (selected.type === "assign_deviceType") {
      if (!form.deviceTypeId) {
        return alert("Please select device type");
      }

      url = "/config/assign-device-type";
      method = "POST";

      body = {
        plantId: selected.plantId,
        deviceTypeId: Number(form.deviceTypeId),
      };
    }

    // ---------- PLANT ----------
    else if (baseType === "plant") {
      if (!form.name?.trim()) return alert("Name is required");

      url = isEdit
        ? `/plants/${selected.data.id}`
        : `/plants`;

      body = {
        name: form.name,
        location: form.location || null,
      };
    }

    // ---------- DEVICE TYPE ----------
    else if (baseType === "deviceType") {
      if (!form.name?.trim()) return alert("Name is required");

      url = isEdit
        ? `/config/device-types/${selected.data.id}`
        : `/config/device-types`;

      body = { name: form.name };
    }

    // ---------- MAKE ----------
    else if (baseType === "make") {
      if (!form.name?.trim()) return alert("Name is required");

      url = isEdit
        ? `/config/makes/${selected.data.id}`
        : `/config/makes`;

      body = {
        name: form.name,
        deviceTypeId:
          selected.parentId || selected.data.device_type_id,
      };
    }

    // ---------- MODEL ----------
    else if (baseType === "model") {
      if (!form.name?.trim()) return alert("Name is required");

      url = isEdit
        ? `/models/${selected.data.id}`
        : `/models`;

      body = {
        name: form.name,
        makeId: selected.parentId || selected.data.make_id,
      };
    }

    // ---------- DEVICE ----------
    else if (baseType === "device") {
      if (!form.name?.trim()) return alert("Name is required");

      url = isEdit
        ? `/devices/${selected.data.id}`
        : `/devices`;

      body = {
        name: form.name,
        modelId: selected.parentId || selected.data.model_id,
        plantId: selected.plantId || selected.data.plant_id,
        ip: form.ip,
        port: form.port || 502,
        slaveId: Number(form.slaveId),
      };
    }

    // ---------- REGISTER ----------
    else if (baseType === "register") {
      url = isEdit
        ? `/config/registers/${selected.data.id}`
        : `/config/registers`;

      body = {
        modelId: selected.parentId || selected.data.model_id,
        address: Number(form.address),
        functionCode: Number(form.functionCode),
        type: form.type,
        multiplier: Number(form.multiplier) || 1,
        unit: form.unit || null,
        displayName: form.displayName || null,
        category: form.category || null,
        description: form.description || null,
      };
    }

    try {
      setLoading(true);

      const res = await fetch(`${API}/api${url}`, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.error || data.message || "Error");
        return;
      }

      alert("Success");

      if (typeof onSuccess === "function") {
        // 👉 send payload ONLY for assign case
        if (selected.type === "assign_deviceType") {
          const selectedDT = deviceTypes.find(
            (dt) => dt.id === Number(form.deviceTypeId)
          );

          onSuccess({
            type: "assign_deviceType",
            plantId: selected.plantId,
            deviceTypeId: Number(form.deviceTypeId),
            deviceTypeName: selectedDT?.name || "New Type",
          });
        } else {
          // normal flow
          onSuccess();
        }
      }

    } catch (err) {
      alert("Error: " + err.message);
    } finally {
      setLoading(false);
    }
  };

  // ================= UI =================

  return (
    <div>
      <h5 className="mb-3">
        {selected.type.includes("view")
          ? "Details"
          : isEdit
          ? `Edit ${baseType}`
          : `Create ${baseType}`}
      </h5>

      {/* ================= ASSIGN DEVICE TYPE ================= */}
      {selected.type === "assign_deviceType" && (
        <>
          <label className="form-label">Select Device Type</label>

          <select
            className="form-control mb-3"
            value={form.deviceTypeId || ""}
            onChange={(e) =>
              setForm({ ...form, deviceTypeId: e.target.value })
            }
          >
            <option value="">-- Select --</option>
            {deviceTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name}
              </option>
            ))}
          </select>

          <div className="d-flex gap-2">
            <button
              className="btn btn-success"
              onClick={handleSubmit}
              disabled={loading}
            >
              Assign
            </button>

            <button
              className="btn btn-outline-primary"
              onClick={() =>
                onSelect({ type: "deviceType" })
              }
            >
              + New Device Type
            </button>
          </div>
        </>
      )}

      {/* ================= BULK REGISTER UPLOAD ================= */}
      {selected.type === "bulk_register" && (
        <>
          <h6 className="mb-3">Bulk Upload Registers</h6>

          <div className="mb-3">
            <input
              type="file"
              className="form-control"
              accept=".xlsx,.xls"
              onChange={(e) =>
                setForm({ ...form, file: e.target.files[0] })
              }
            />
          </div>

          <small className="text-muted d-block mb-3">
            Columns required: Item/Display Name, Register Address, Function Code, Data Type, Multiplier/Factor, Unit, Note
          </small>

          <button
            className="btn btn-success"
            disabled={!form.file || loading}
            onClick={async () => {
              try {
                setLoading(true);

                const formData = new FormData();
                formData.append("file", form.file);
                formData.append("modelId", selected.modelId);

                const res = await fetch(`${API}/api/upload/registers`, {
                  method: "POST",
                  headers: {
                    Authorization: `Bearer ${token}`,
                  },
                  body: formData,
                });

                const data = await res.json();

                if (!res.ok) {
                  alert(data.message || "Upload failed");
                  return;
                }

                alert("Registers uploaded successfully");

                if (typeof onSuccess === "function") {
                  onSuccess();
                }

              } catch (err) {
                alert("Error: " + err.message);
              } finally {
                setLoading(false);
              }
            }}
          >
            Upload
          </button>
        </>
      )}

      {/* ================= EXISTING UI (UNCHANGED BELOW) ================= */}

      {/* PLANT */}
      {baseType === "plant" && (
        <>
          <input
            className="form-control mb-2"
            value={form.name || ""}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
          />
          <input
            className="form-control mb-3"
            value={form.location || ""}
            onChange={(e) =>
              setForm({ ...form, location: e.target.value })
            }
          />
          <button className="btn btn-success" onClick={handleSubmit}>
            Save
          </button>
        </>
      )}
      {selected.type === "plant_view" && (
        <div className="card p-3">
          <h6>Plant Details</h6>
          <p><strong>Name:</strong> {selected.data.name}</p>
          <p><strong>Location:</strong> {selected.data.location || "-"}</p>
        </div>
      )}

      {/* DEVICE TYPE */}
      {baseType === "deviceType" && (
        <>
          <input
            className="form-control mb-3"
            value={form.name || ""}
            onChange={(e) =>
              setForm({ ...form, name: e.target.value })
            }
          />
          <button className="btn btn-success" onClick={handleSubmit}>
            Save
          </button>
        </>
      )}
      {selected.type === "deviceType_view" && (
        <div className="card p-3">
          <h6>Device Type</h6>
          <p><strong>Name:</strong> {selected.data.name}</p>
        </div>
      )}

      {/* MAKE */}
      {baseType === "make" && !selected.type.includes("view") && (
        <>
          <div className="mb-3">
            <label className="form-label">Make Name</label>
            <input
              className="form-control"
              value={form.name || ""}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          </div>

          <button className="btn btn-success" onClick={handleSubmit}>
            {isEdit ? "Update" : "Save"}
          </button>
        </>
      )}
      {selected.type === "make_view" && (
        <div className="card p-3">
          <h6>Make</h6>
          <p><strong>Name:</strong> {selected.data.name}</p>
        </div>
      )}
      {/* MODEL */}
      {baseType === "model" && !selected.type.includes("view") && (
        <>
          <div className="mb-3">
            <label className="form-label">Model Name</label>
            <input
              className="form-control"
              value={form.name || ""}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          </div>

          <button className="btn btn-success" onClick={handleSubmit}>
            {isEdit ? "Update" : "Save"}
          </button>
        </>
      )}
      {selected.type === "model_view" && (
        <div className="card p-3">
          <h6>Model</h6>
          <p><strong>Name:</strong> {selected.data.name}</p>
        </div>
      )}
      {/* DEVICE */}
      {baseType === "device" && !selected.type.includes("view") && (
        <>
          <div className="mb-2">
            <label className="form-label">Device Name</label>
            <input
              className="form-control"
              value={form.name || ""}
              onChange={(e) =>
                setForm({ ...form, name: e.target.value })
              }
            />
          </div>

          <div className="mb-2">
            <label className="form-label">IP Address</label>
            <input
              className="form-control"
              value={form.ip || ""}
              onChange={(e) =>
                setForm({ ...form, ip: e.target.value })
              }
            />
          </div>

          <div className="mb-2">
            <label className="form-label">Port</label>
            <input
              className="form-control"
              value={form.port || ""}
              onChange={(e) =>
                setForm({ ...form, port: e.target.value })
              }
            />
          </div>

          <div className="mb-3">
            <label className="form-label">Slave ID</label>
            <input
              className="form-control"
              value={form.slaveId || ""}
              onChange={(e) =>
                setForm({ ...form, slaveId: e.target.value })
              }
            />
          </div>

          <button className="btn btn-success" onClick={handleSubmit}>
            {isEdit ? "Update" : "Save"}
          </button>
        </>
      )}
      {selected.type === "device_view" && (
        <div className="card p-3">
          <h6>Device Details</h6>

          <p><strong>Name:</strong> {selected.data.name}</p>
          <p><strong>IP:</strong> {selected.data.ip}</p>
          <p><strong>Port:</strong> {selected.data.port}</p>
          <p><strong>Slave ID:</strong> {selected.data.slave_id}</p>

          <hr />

          <h6>Registers</h6>

          {selected.data.registers?.length === 0 ? (
            <p className="text-muted">No registers available</p>
          ) : (
            <table className="table table-bordered table-sm">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Name</th>
                  <th>Address</th>
                  <th>Function Code</th>
                  <th>Type</th>
                  <th>Factor</th>
                  <th>Unit</th>
                </tr>
              </thead>
              <tbody>
                {selected.data.registers.map((r, i) => (
                  <tr key={r.id}>
                    <td>{i + 1}</td>
                    <td>{r.display_name || "-"}</td>
                    <td>{r.address}</td>
                    <td>{r.function_code}</td>
                    <td>{r.type}</td>
                    <td>{r.multiplier}</td>
                    <td>{r.unit || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
      {/* REGISTER */}
      {baseType === "register" && !selected.type.includes("view") && (
        <>
          {/* DISPLAY NAME */}
          <div className="mb-2">
            <label className="form-label">Display Name</label>
            <input
              className="form-control"
              value={form.displayName || ""}
              onChange={(e) =>
                setForm({ ...form, displayName: e.target.value })
              }
            />
          </div>

          {/* ADDRESS */}
          <div className="mb-2">
            <label className="form-label">Address</label>
            <input
              type="number"
              className="form-control"
              value={form.address || ""}
              onChange={(e) =>
                setForm({ ...form, address: e.target.value })
              }
            />
          </div>

          {/* FUNCTION CODE */}
          <div className="mb-2">
            <label className="form-label">Function Code</label>
            <input
              type="number"
              className="form-control"
              value={form.functionCode || ""}
              onChange={(e) =>
                setForm({ ...form, functionCode: e.target.value })
              }
            />
          </div>

          {/* TYPE */}
          <div className="mb-2">
            <label className="form-label">Type</label>
            <select
              className="form-control"
              value={form.type || ""}
              onChange={(e) =>
                setForm({ ...form, type: e.target.value })
              }
            >
              <option value="">Select Type</option>
              <option>U16</option>
              <option>S16</option>
              <option>U32</option>
              <option>S32</option>
            </select>
          </div>

          {/* MULTIPLIER */}
          <div className="mb-2">
            <label className="form-label">Multiplier</label>
            <input
              type="number"
              step="0.01"
              className="form-control"
              value={form.multiplier || ""}
              onChange={(e) =>
                setForm({ ...form, multiplier: e.target.value })
              }
            />
          </div>

          {/* UNIT */}
          <div className="mb-2">
            <label className="form-label">Unit</label>
            <input
              className="form-control"
              value={form.unit || ""}
              onChange={(e) =>
                setForm({ ...form, unit: e.target.value })
              }
            />
          </div>

          {/* CATEGORY */}
          <div className="mb-2">
            <label className="form-label">Category</label>
            <input
              className="form-control"
              placeholder="Voltage / Current / Status"
              value={form.category || ""}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value })
              }
            />
          </div>

          {/* DESCRIPTION */}
          <div className="mb-3">
            <label className="form-label">Description</label>
            <textarea
              className="form-control"
              value={form.description || ""}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <button className="btn btn-success" onClick={handleSubmit}>
            {isEdit ? "Update" : "Save"}
          </button>
        </>
      )}
      {selected.type === "register_view" && (
        <div className="card p-3">
          <h6>Register Details</h6>

          <p><strong>Name:</strong> {selected.data.display_name}</p>
          <p><strong>Address:</strong> {selected.data.address}</p>
          <p><strong>Function Code:</strong> {selected.data.function_code}</p>
          <p><strong>Type:</strong> {selected.data.type}</p>
          <p><strong>Multiplier:</strong> {selected.data.multiplier}</p>
          <p><strong>Unit:</strong> {selected.data.unit}</p>
          <p><strong>Category:</strong> {selected.data.category || "-"}</p>
          <p><strong>Description:</strong> {selected.data.description || "-"}</p>

          <hr />

          <div className="d-flex gap-2">
            <button
              className="btn btn-warning"
              onClick={() =>
                onSelect({
                  type: "edit_register",
                  data: selected.data,
                })
              }
            >
              ✏️ Edit
            </button>

            <button
              className="btn btn-danger"
              onClick={() =>
                alert("Delete from tree (already implemented)")
              }
            >
              🗑 Delete
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default ConfigDetails;