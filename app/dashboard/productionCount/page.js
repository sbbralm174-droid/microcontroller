"use client";

import { useEffect, useState } from "react";

export default function MachinesPage() {

  // =========================================
  // STATES
  // =========================================

  const [machines, setMachines] = useState([]);
  const [isEditing, setIsEditing] =
  useState(false);
  const [editingMachineId, setEditingMachineId] =
  useState(null);

  const [machineName, setMachineName] =
    useState("");

  const [machineId, setMachineId] =
    useState("");

  // =========================================
  // LOAD MACHINES
  // =========================================

  const loadMachines = async () => {

  try {

    const res = await fetch(
      "/api/productionCount/all"
    );

    const data = await res.json();

    const incomingMachines =
      data.machines || [];

    setMachines((prevMachines) => {

      return incomingMachines.map(
        (newMachine) => {

          // =================================
          // CURRENT EDIT MACHINE SKIP
          // =================================

          if (
            editingMachineId ===
            newMachine._id
          ) {

            const oldMachine =
              prevMachines.find(
                (m) =>
                  m._id === newMachine._id
              );

            return oldMachine || newMachine;
          }

          return newMachine;
        }
      );
    });

  }
  catch (error) {

    console.log(error);
  }
};

  // =========================================
  // AUTO REFRESH
  // =========================================

  useEffect(() => {

  loadMachines();

  const interval = setInterval(() => {

    if (!isEditing) {

      loadMachines();
    }

  }, 3000);

  return () => clearInterval(interval);

}, [isEditing]);

  // =========================================
  // UPDATE INPUT
  // =========================================

  const handleInputChange = (
    id,
    field,
    value
  ) => {

    const updated = machines.map((m) => {

      if (m._id === id) {

        return {
          ...m,
          [field]: Number(value),
        };
      }

      return m;
    });

    setMachines(updated);
  };

  // =========================================
  // SAVE DEBOUNCE
  // =========================================

  const saveDebounce = async (machine) => {

    try {

      await fetch(
        "/api/productionCount/update-config",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({

            machineId:
              machine.machineId,

            irDebounce:
              machine.irDebounce,

            currentDebounce:
              machine.currentDebounce,
          }),
        }
      );

      alert("Updated Successfully");

    }
    catch (error) {

      console.log(error);
    }
  };

  // =========================================
  // CREATE MACHINE
  // =========================================

  const createMachine = async () => {

    if (!machineName || !machineId) {

      return alert("Fill all fields");
    }

    try {

      await fetch(
        "/api/productionCount/create",
        {
          method: "POST",

          headers: {
            "Content-Type":
              "application/json",
          },

          body: JSON.stringify({

            machineName,

            machineId,

            irDebounce: 3000,

            currentDebounce: 3000,
          }),
        }
      );

      setMachineName("");
      setMachineId("");

      loadMachines();

      alert("Machine Created");

    }
    catch (error) {

      console.log(error);
    }
  };

  // =========================================

  return (

    <div
      style={{
        padding: 20,
        background: "#111",
        minHeight: "100vh",
        color: "white",
      }}
    >

      {/* ================================= */}
      {/* CREATE MACHINE */}
      {/* ================================= */}

      <div
        style={{
          border: "1px solid #444",
          padding: 20,
          marginBottom: 30,
        }}
      >

        <h2>Add New Machine</h2>

        <input
          placeholder="Machine Name"
          value={machineName}
          onChange={(e) =>
            setMachineName(e.target.value)
          }
          style={inputStyle}
        />

        <input
          placeholder="Machine ID"
          value={machineId}
          onChange={(e) =>
            setMachineId(e.target.value)
          }
          style={inputStyle}
        />

        <button
          onClick={createMachine}
          style={buttonStyle}
        >
          Create Machine
        </button>

      </div>

      {/* ================================= */}
      {/* MACHINE LIST */}
      {/* ================================= */}

      <h1>Machine Dashboard</h1>

      {
        machines.map((machine) => (

          <div
            key={machine._id}
            style={{
              border: "1px solid #444",
              padding: 20,
              marginBottom: 20,
              borderRadius: 10,
            }}
          >

            <h2>
              {machine.machineName}
            </h2>

            <p>
              Machine ID:
              {" "}
              {machine.machineId}
            </p>

            <p>
              Object Count:
              {" "}
              {machine.objectCount}
            </p>

            <p>
              Current Count:
              {" "}
              {machine.currentDetectCount}
            </p>

            <p>
              Last Online:
              {" "}
              {
                new Date(
                  machine.lastOnline
                ).toLocaleString()
              }
            </p>

            {/* ====================== */}
            {/* IR DEBOUNCE */}
            {/* ====================== */}

            <div
              style={{
                marginTop: 15,
              }}
            >

              <label>
                IR Debounce (ms)
              </label>

              <br />

              <input
                type="number"
                value={machine.irDebounce}
                onFocus={() =>
                setEditingMachineId(machine._id)
                }
                onBlur={() =>
                setEditingMachineId(null)
                }
                onChange={(e) =>
                  handleInputChange(
                    machine._id,
                    "irDebounce",
                    e.target.value
                  )
                }
                style={inputStyle}
              />

            </div>

            {/* ====================== */}
            {/* CURRENT DEBOUNCE */}
            {/* ====================== */}

            <div
              style={{
                marginTop: 15,
              }}
            >

              <label>
                Current Debounce (ms)
              </label>

              <br />

              <input
                type="number"
                value={
                  machine.currentDebounce
                }
                onFocus={() =>
                setEditingMachineId(machine._id)
                }
                onBlur={() =>
                setEditingMachineId(null)
                }
                onChange={(e) =>
                  handleInputChange(
                    machine._id,
                    "currentDebounce",
                    e.target.value
                  )
                }
                style={inputStyle}
              />

            </div>

            {/* ====================== */}
            {/* SAVE BUTTON */}
            {/* ====================== */}

            <button
              onClick={() =>
                saveDebounce(machine)
              }
              style={{
                ...buttonStyle,
                marginTop: 20,
              }}
            >
              Save Debounce
            </button>

          </div>
        ))
      }

    </div>
  );
}

// =========================================
// STYLES
// =========================================

const inputStyle = {

  padding: 10,

  marginTop: 10,

  marginRight: 10,

  width: 250,

  background: "#222",

  border: "1px solid #555",

  color: "white",
};

const buttonStyle = {

  padding: "10px 20px",

  background: "green",

  color: "white",

  border: "none",

  cursor: "pointer",

  marginTop: 10,
};