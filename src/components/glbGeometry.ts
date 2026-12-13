import * as THREE from 'three';

type GltfAccessor = {
  bufferView?: number;
  byteOffset?: number;
  componentType: number;
  count: number;
  type: string;
};

type GltfJson = {
  accessors: GltfAccessor[];
  bufferViews: Array<{ byteOffset?: number; byteLength: number }>;
  meshes: Array<{
    primitives: Array<{
      attributes: { POSITION?: number; NORMAL?: number };
      indices?: number;
    }>;
  }>;
};

export function meshFromGlb(buffer: ArrayBuffer): THREE.BufferGeometry {
  const view = new DataView(buffer);
  const jsonLength = view.getUint32(12, true);
  const jsonBytes = new Uint8Array(buffer, 20, jsonLength);
  const json = JSON.parse(new TextDecoder().decode(jsonBytes)) as GltfJson;
  const binHeader = 20 + jsonLength;
  const binLength = view.getUint32(binHeader, true);
  const bin = new Uint8Array(buffer, binHeader + 8, binLength);
  const primitive = json.meshes[0]?.primitives[0];
  const positionIndex = primitive?.attributes.POSITION;
  if (positionIndex === undefined) {
    throw new Error('В модели нет геометрии.');
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(readFloats(json, bin, positionIndex), 3));
  const normalIndex = primitive.attributes.NORMAL;
  if (normalIndex !== undefined) {
    geometry.setAttribute('normal', new THREE.BufferAttribute(readFloats(json, bin, normalIndex), 3));
  } else {
    geometry.computeVertexNormals();
  }
  if (primitive.indices !== undefined) {
    geometry.setIndex(new THREE.BufferAttribute(readIndices(json, bin, primitive.indices), 1));
  }
  geometry.computeBoundingSphere();
  return geometry;
}

function readFloats(json: GltfJson, bin: Uint8Array, accessorIndex: number): Float32Array {
  const bytes = readAccessorBytes(json, bin, accessorIndex);
  return new Float32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
}

function readIndices(json: GltfJson, bin: Uint8Array, accessorIndex: number): Uint16Array | Uint32Array {
  const accessor = json.accessors[accessorIndex];
  const bytes = readAccessorBytes(json, bin, accessorIndex);
  if (accessor.componentType === 5123) {
    return new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 2);
  }
  return new Uint32Array(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
}

function readAccessorBytes(json: GltfJson, bin: Uint8Array, accessorIndex: number): Uint8Array {
  const accessor = json.accessors[accessorIndex];
  if (accessor.bufferView === undefined) {
    throw new Error('В модели пустой буфер.');
  }
  const bufferView = json.bufferViews[accessor.bufferView];
  const start = (bufferView.byteOffset ?? 0) + (accessor.byteOffset ?? 0);
  const itemSize = accessor.type === 'SCALAR' ? 1 : accessor.type === 'VEC2' ? 2 : 3;
  const componentBytes = accessor.componentType === 5123 ? 2 : 4;
  const length = accessor.count * itemSize * componentBytes;
  return bin.slice(start, start + length);
}
