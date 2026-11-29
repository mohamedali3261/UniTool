import * as THREE from "three";
import { fabricMaterial, type Appearance } from "./fabric";
export const trimZones = ["collar", "leftCuff", "rightCuff", "hem"] as const;
export type TrimZone = (typeof trimZones)[number];
export const trimNames: Record<TrimZone, [string, string]> = {
  collar: ["الياقة", "Collar"],
  leftCuff: ["نهاية الكم الأيسر", "Left cuff"],
  rightCuff: ["نهاية الكم الأيمن", "Right cuff"],
  hem: ["الحافة السفلية", "Bottom hem"],
};
export interface TrimColors {
  color: string;
  striped?: boolean;
  stripeColor?: string;
}
export function trimMaterial(color: string, a: Appearance, zone: TrimZone) {
  const trim = a.trims?.[zone];
  const material = fabricMaterial(
    trim?.color ?? color,
    { ...a, gradient: undefined, backColor: undefined },
    true,
  );
  material.userData.trimZone = zone;
  if (trim?.striped) {
    const compile = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      compile.call(material, shader, renderer);
      shader.uniforms.trimStripeColor = {
        value: new THREE.Color(trim.stripeColor ?? "#e4dfcf"),
      };
      shader.vertexShader = "varying vec2 vTrimUv;\n" + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvTrimUv=uv;",
      );
      shader.fragmentShader =
        "varying vec2 vTrimUv; uniform vec3 trimStripeColor;\n" +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        "studioBase*=studioBrightness;",
        "studioBase=mix(studioBase,trimStripeColor,step(.5,fract(vTrimUv.y*5.0))); studioBase*=studioBrightness;",
      );
    };
    material.customProgramCacheKey = () => "studio-striped-trim-v1";
  }
  return material;
}
