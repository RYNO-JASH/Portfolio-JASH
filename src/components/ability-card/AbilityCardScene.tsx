import { Canvas, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { CanvasTexture, Shape, type Group } from "three";

export interface SceneProps {
  surface: HTMLElement;
  prints: HTMLCanvasElement[];
  fail: () => void;
  ready: () => void;
}

function outline() {
  const s = new Shape();
  s.moveTo(-0.89, -1.4);
  s.lineTo(0.89, -1.4);
  s.quadraticCurveTo(1, -1.4, 1, -1.29);
  s.lineTo(1, 1.29);
  s.quadraticCurveTo(1, 1.4, 0.89, 1.4);
  s.lineTo(-0.89, 1.4);
  s.quadraticCurveTo(-1, 1.4, -1, 1.29);
  s.lineTo(-1, -1.29);
  s.quadraticCurveTo(-1, -1.4, -0.89, -1.4);
  return s;
}

const shape = outline();
const edge = {
  depth: 0.044,
  bevelThickness: 0.012,
  bevelSize: 0.012,
  bevelSegments: 4,
};
// Print textures contain display-encoded colour. Composite foil in display space.
const vertexShader = `
varying vec2 coord;
varying vec3 normalV;
void main(){
  coord=position.xy/vec2(2.,2.8)+.5;
  normalV=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const fragmentShader = `
uniform sampler2D artwork;
uniform float reverse;
varying vec2 coord;
varying vec3 normalV;
void main(){
  vec3 n=normalize(normalV);
  vec3 base=texture2D(artwork,coord).rgb;
  float phase=coord.x+.63*coord.y+1.65*n.x-1.15*n.y;
  float incidence=1.-clamp(n.z,0.,1.);
  float band=exp(-14.*pow(abs(phase-.87),2.));
  float line=.84+.16*cos(phase*510.);
  vec3 goldTint=vec3(1.0,.86,.56);
  vec3 spectrum=mix(goldTint,.54+.46*cos(phase*11.+vec3(0.,2.1,4.2)),.48);
  float margin=min(min(coord.x,1.-coord.x),min(coord.y,1.-coord.y));
  float mask=mix(1.,.36,reverse);
  if(margin<.06) mask=1.3;
  float sheen=(.10+min(.42,incidence*7.5))*line*band*mask;
  gl_FragColor=vec4(base+(1.-base)*sheen*spectrum+goldTint*(.10*incidence),1.);
}`;

function Faces({ surface, prints, ready, fail }: SceneProps) {
  const group = useRef<Group>(null);
  const { invalidate, gl } = useThree();
  const uniforms = useMemo(
    () =>
      prints.map((print, i) => ({
        artwork: { value: new CanvasTexture(print) },
        reverse: { value: i },
      })),
    [prints],
  );
  useEffect(() => {
    const canvas = gl.domElement;
    const sync = () => {
      group.current?.rotation.set(
        Number(surface.dataset.pitch),
        Number(surface.dataset.yaw),
        0,
        "XYZ",
      );
      invalidate();
    };
    surface.addEventListener("pose", sync);
    canvas.addEventListener("webglcontextlost", fail);

    sync();
    return () => {
      surface.removeEventListener("pose", sync);
      canvas.removeEventListener("webglcontextlost", fail);
      uniforms.forEach((u) => u.artwork.value.dispose());
    };
  }, [surface, gl, invalidate, uniforms, fail]);
  return (
    <group ref={group}>
      <mesh position-z={-0.022}>
        <extrudeGeometry args={[shape, edge]} />
        <meshStandardMaterial
          color="#e5bb79"
          metalness={0.65}
          roughness={0.26}
        />
      </mesh>
      {uniforms.map((u, i) => (
        <mesh
          key={i}
          position-z={i ? -0.035 : 0.035}
          rotation-y={i * Math.PI}
          onAfterRender={ready}
        >
          <shapeGeometry args={[shape]} />
          <shaderMaterial
            uniforms={u}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
          />
        </mesh>
      ))}
    </group>
  );
}

export default function AbilityCardScene(props: SceneProps) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 14], fov: 14.25 }}
      onCreated={({ gl }) => {
        gl.debug.onShaderError = props.fail;
      }}
      gl={{ alpha: true, antialias: true }}
    >
      <ambientLight intensity={1.5} />
      <directionalLight position={[3, 4, 3]} intensity={4} />
      <directionalLight position={[-4, -2, 1]} intensity={3} />
      <Faces {...props} />
    </Canvas>
  );
}
