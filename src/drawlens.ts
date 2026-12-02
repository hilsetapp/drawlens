import * as THREE from 'three';
export interface DrawlensOptions { renderer:THREE.WebGLRenderer;scene:THREE.Scene;camera:THREE.Camera;root?:THREE.Object3D;select?:(object:THREE.Object3D)=>void;getSelected?:()=>THREE.Object3D; }
export function attachInspector(options:DrawlensOptions){
 const {root=options.scene}=options;let heat=false;const originals=new Map<THREE.Mesh,THREE.Material|THREE.Material[]>();const heatMaterials=new Map<THREE.Mesh,THREE.Material>();let metricTick=0;let onMetrics=()=>{};
 function select(object:THREE.Object3D){options.select?.(object);}
 function geometryScore(mesh:THREE.Mesh){const g=mesh.geometry;return g.index?g.index.count/3:(g.attributes.position?.count??0)/3;}
 function heatColor(score:number){const x=Math.min(score/3000,1);return new THREE.Color().setHSL(.34-x*.34,.82,.54);}
 function setHeatmap(on:boolean){if(heat===on)return;heat=on;root.traverse(o=>{if(!(o as THREE.Mesh).isMesh)return;const mesh=o as THREE.Mesh;if(on){originals.set(mesh,mesh.material);const mat=new THREE.MeshBasicMaterial({color:heatColor(geometryScore(mesh)),wireframe:false,transparent:true,opacity:.88});heatMaterials.set(mesh,mat);mesh.material=mat;}else{const old=originals.get(mesh);if(old)mesh.material=old;heatMaterials.get(mesh)?.dispose();originals.delete(mesh);heatMaterials.delete(mesh);}});}
 function tick(_frameMs:number,_fps:number){if(++metricTick%8===0)onMetrics();}
 function destroy(){if(heat)setHeatmap(false);}
 return {select,getSelected:options.getSelected??(()=>root),originalMaterial:(mesh:THREE.Mesh)=>originals.get(mesh)??mesh.material,setHeatmap,tick,destroy,set onMetrics(fn:()=>void){onMetrics=fn;}};
}
