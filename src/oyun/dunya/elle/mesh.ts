// Elle modellenen yuzeylerin sahneye konacak nesneleri: en cok bes cizim cagrisi.
import * as THREE from "three";
import type { Malzemeler } from "../malzeme";
import type { Yapi } from "./yuz";

export function elleMesh(y: Yapi, m: Malzemeler): THREE.Mesh[] {
  const l: THREE.Mesh[] = [],
    koy = (o: THREE.Mesh, ad: string, golge: boolean) => {
      o.name = ad;
      o.castShadow = golge;
      // Uzakta yerine gececek yalin hali yoktur: parcasi yuklu oldukca gorunur
      o.userData.hep = true;
      l.push(o);
    };
  if (y.siva.s.length) koy(new THREE.Mesh(y.siva.geo(), m.siva), "simge-tas", true);
  if (y.parca.s.length) koy(new THREE.Mesh(y.parca.geo(), m.parca), "simge-parlak", true);
  if (y.levha.s.length) koy(new THREE.Mesh(y.levha.geo(), m.levha("karadut")), "simge-levha", false);
  if (y.saydam.s.length) koy(new THREE.Mesh(y.saydam.geo(), m.saydam), "simge-cam", false);
  if (y.cam.length) {
    const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), m.cam, y.cam.length / 16);
    (o.instanceMatrix.array as Float32Array).set(y.cam);
    koy(o, "simge-pencere", false);
  }
  return l;
}
