"use client";

import React from "react";
import { SeaHeading } from "../Sea";
import { MSPLiveFrameCanvas } from "./MSPLiveFrameCanvas";

export function MSPLiveFrameApp() {
  return (
    <div>
      <SeaHeading eyebrow="Live video effects" title="MSP Live Frame">
        Frame a scene with your hands and see it change style in real time.
      </SeaHeading>
      <div className="msp-stage-page">
        <MSPLiveFrameCanvas />
      </div>
    </div>
  );
}
