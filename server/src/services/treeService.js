import pool from "../config/db.js";

export const getFullTree = async () => {
  // 1. Fetch all data (flat)
  const [plantsRes, deviceTypesRes, makesRes, modelsRes, devicesRes, registersRes, pdtRes] =
    await Promise.all([
      pool.query("SELECT * FROM plants"),
      pool.query("SELECT * FROM device_types"),
      pool.query("SELECT * FROM makes"),
      pool.query("SELECT * FROM models"),
      pool.query("SELECT * FROM devices"),
      pool.query("SELECT * FROM registers"),
      pool.query("SELECT * FROM plant_device_types"),
    ]);

  const plants = plantsRes.rows;
  const deviceTypes = deviceTypesRes.rows;
  const makes = makesRes.rows;
  const models = modelsRes.rows;
  const devices = devicesRes.rows;
  const registers = registersRes.rows;
  const plantDeviceTypes = pdtRes.rows;

  // 2. Create maps
  const deviceTypeMap = {};
  const makeMap = {};
  const modelMap = {};
  const deviceMap = {};

  deviceTypes.forEach((dt) => {
    deviceTypeMap[dt.id] = { ...dt, makes: [] };
  });

  makes.forEach((m) => {
    makeMap[m.id] = { ...m, models: [] };
  });

  models.forEach((m) => {
    modelMap[m.id] = { ...m, devices: [] };
  });

  devices.forEach((d) => {
    deviceMap[d.id] = { ...d, registers: [] };
  });

  // 3. Attach devices → models (FIRST)
  devices.forEach((d) => {
    if (modelMap[d.model_id]) {
      modelMap[d.model_id].devices.push(deviceMap[d.id]);
    }
  });

  // 4. Attach registers → devices (via model)
  registers.forEach((r) => {
    const model = modelMap[r.model_id];
    if (!model) return;

    model.devices.forEach((d) => {
      deviceMap[d.id].registers.push(r);
    });
  });

  // 5. Attach models → makes
  models.forEach((m) => {
    if (makeMap[m.make_id]) {
      makeMap[m.make_id].models.push(modelMap[m.id]);
    }
  });

  // 6. Attach makes → device types
  makes.forEach((m) => {
    if (deviceTypeMap[m.device_type_id]) {
      deviceTypeMap[m.device_type_id].makes.push(makeMap[m.id]);
    }
  });

  // 7. Attach EVERYTHING under plants (based on plant_id in devices)
  const result = plants.map((plant) => {
    // 👉 get assigned device types
    const assignedDTIds = plantDeviceTypes
      .filter(p => p.plant_id === plant.id)
      .map(p => p.device_type_id);

    const plantDTs = assignedDTIds.map(dtId => {
      const dt = deviceTypeMap[dtId];

      return {
        ...dt,
        makes: dt.makes.map(m => ({
          ...m,
          models: m.models.map(mo => ({
            ...mo,
            devices: mo.devices.filter(d => d.plant_id === plant.id)
          }))
        }))
      };
    });

    // 🔥 flatten devices for live/events
    const flatDevices = [];

    plantDTs.forEach(dt => {
      dt.makes.forEach(m => {
        m.models.forEach(mo => {
          mo.devices.forEach(d => {
            flatDevices.push(d);
          });
        });
      });
    });

    return {
      ...plant,
      deviceTypes: plantDTs,
      devices: flatDevices   // ✅ ADD THIS
    };
  });

  return result;
};