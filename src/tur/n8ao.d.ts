declare module "n8ao" {
  import type { Camera, Scene } from "three";
  import { Pass } from "postprocessing";
  export class N8AOPostPass extends Pass {
    constructor(s: Scene, k: Camera, w: number, h: number);
    configuration: Record<string, unknown>;
    setQualityMode(m: "Performance" | "Low" | "Medium" | "High" | "Ultra"): void;
  }
}
