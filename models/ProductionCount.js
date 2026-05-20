// models/ProductionCount

import mongoose, { Schema } from "mongoose";

const ProductionCountSchema = new Schema(
  {
    machineId: {
      type: String,
      required: true,
      unique: true,
    },

    machineName: {
      type: String,
      required: true,
    },

    irDebounce: {
      type: Number,
      default: 3000,
    },

    currentDebounce: {
      type: Number,
      default: 3000,
    },

    objectCount: {
      type: Number,
      default: 0,
    },

    currentDetectCount: {
      type: Number,
      default: 0,
    },

    lastOnline: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

export default mongoose.models.ProductionCount ||
  mongoose.model("ProductionCount", ProductionCountSchema);