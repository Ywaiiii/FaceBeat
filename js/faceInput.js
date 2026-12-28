// Self-hosted MediaPipe Face Landmarker (VIDEO mode) + Schmitt-trigger facial action detector.
import { FilesetResolver, FaceLandmarker } from "../vendor/mediapipe/vision_bundle.mjs";

const WASM_PATH = "./vendor/mediapipe/wasm";
const MODEL_PATH = "./vendor/mediapipe/face_landmarker.task";

export const SENSITIVITY_PRESETS = {
  easy: {
    label: "宽松",
    trigger: [0.22, 0.30, 0.28, 0.22],
    release: [0.12, 0.16, 0.15, 0.12],
  },
  normal: {
    label: "标准",
    trigger: [0.30, 0.40, 0.36, 0.30],
    release: [0.16, 0.22, 0.20, 0.16],
  },
  hard: {
    label: "硬核",
    trigger: [0.40, 0.52, 0.46, 0.40],
    release: [0.22, 0.30, 0.26, 0.22],
  },
};

const MESH_CONTOURS = [
  [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10],
  [70, 63, 105, 66, 107],
  [336, 296, 334, 293, 300],
  [33, 160, 159, 158, 133, 153, 145, 144, 33],
  [362, 385, 386, 387, 263, 373, 374, 380, 362],
  [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185, 61],
];

function bsVal(map, name) {
  return map && typeof map[name] === "number" ? map[name] : 0;
}

export class FaceInput {
  constructor() {
    this.landmarker = null;
    this.sensitivity = "normal";
    this.baseline = [0, 0, 0, 0];
    this.calSamples = null;
    this.activeState = [false, false, false, false];
    this.lastTriggerMs = [0, 0, 0, 0];
    this.debounceMs = 140;
  }

  async init() {
    if (this.landmarker) return this.landmarker;
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);
    try {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: "GPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      });
    } catch (_gpuErr) {
      this.landmarker = await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: MODEL_PATH, delegate: "CPU" },
        runningMode: "VIDEO",
        numFaces: 1,
        outputFaceBlendshapes: true,
        outputFacialTransformationMatrixes: false,
      });
    }
    return this.landmarker;
  }

  setSensitivity(preset) {
    if (SENSITIVITY_PRESETS[preset]) {
      this.sensitivity = preset;
    }
  }

  getThresholds() {
    return SENSITIVITY_PRESETS[this.sensitivity];
  }

  startCalibration() {
    this.calSamples = [];
  }

  addCalibrationSample(raw) {
    if (this.calSamples && raw) {
      this.calSamples.push(raw);
    }
  }

  finishCalibration() {
    if (!this.calSamples || this.calSamples.length < 3) {
      this.calSamples = null;
      return;
    }
    const avg = [0, 0, 0, 0];
    for (const s of this.calSamples) {
      for (let i = 0; i < 4; i++) avg[i] += s[i];
    }
    for (let i = 0; i < 4; i++) {
      // Cap resting baseline compensation so extreme expressions during countdown don't lock out a lane
      this.baseline[i] = Math.min(0.22, avg[i] / this.calSamples.length);
    }
    this.calSamples = null;
  }

  resetTriggers() {
    this.activeState = [false, false, false, false];
    this.lastTriggerMs = [0, 0, 0, 0];
  }

  detectFrame(videoEl, timestampMs) {
    if (!this.landmarker || !videoEl || videoEl.readyState < 2) return null;
    const res = this.landmarker.detectForVideo(videoEl, timestampMs);
    if (!res.faceLandmarks || res.faceLandmarks.length === 0) return null;

    const map = {};
    if (res.faceBlendshapes?.[0]?.categories) {
      for (const c of res.faceBlendshapes[0].categories) {
        map[c.categoryName] = c.score;
      }
    }

    const raw = [
      bsVal(map, "jawOpen"),
      0.48 * bsVal(map, "browInnerUp") + 0.26 * (bsVal(map, "browOuterUpLeft") + bsVal(map, "browOuterUpRight")),
      0.5 * (bsVal(map, "mouthSmileLeft") + bsVal(map, "mouthSmileRight")),
      bsVal(map, "mouthPucker"),
    ];

    if (this.calSamples) {
      this.addCalibrationSample(raw);
    }

    const values = raw.map((v, i) => Math.max(0, Math.min(1, v - this.baseline[i] * 0.85)));
    const { trigger, release } = this.getThresholds();
    const triggeredLanes = [];

    for (let i = 0; i < 4; i++) {
      if (!this.activeState[i]) {
        if (values[i] >= trigger[i] && timestampMs - this.lastTriggerMs[i] >= this.debounceMs) {
          this.activeState[i] = true;
          this.lastTriggerMs[i] = timestampMs;
          triggeredLanes.push(i);
        }
      } else if (values[i] <= release[i]) {
        this.activeState[i] = false;
      }
    }

    return {
      landmarks: res.faceLandmarks[0],
      raw,
      values,
      triggeredLanes,
    };
  }
}

export function drawMiniFaceMesh(ctx, landmarks, w, h, activeMask = [false, false, false, false]) {
  ctx.save();
  ctx.clearRect(0, 0, w, h);
  // Mirror horizontally to match mirrored <video>
  ctx.translate(w, 0);
  ctx.scale(-1, 1);

  const anyActive = activeMask.some(Boolean);
  ctx.strokeStyle = anyActive ? "rgba(34,211,238,0.88)" : "rgba(255,255,255,0.42)";
  ctx.lineWidth = anyActive ? 1.9 : 1.2;
  ctx.lineJoin = "round";

  for (const chain of MESH_CONTOURS) {
    ctx.beginPath();
    for (let i = 0; i < chain.length; i++) {
      const p = landmarks[chain[i]];
      if (!p) continue;
      const x = p.x * w;
      const y = p.y * h;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}
