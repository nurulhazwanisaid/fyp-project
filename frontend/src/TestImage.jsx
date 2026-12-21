import React from "react";
import wifiImg from "./assets/wifi.png";

export default function TestImage() {
  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h2>Image Test</h2>
      <img src={wifiImg} alt="wifi" width="120" height="120" />
    </div>
  );
}
