import { Component, ReactNode, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber/native';
import { Asset } from 'expo-asset';
import { File } from 'expo-file-system';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import * as THREE from 'three';

import { areaFromPoint } from '../booking/bodyGuide';
import { colors } from '../theme/colors';
import { meshFromGlb } from './glbGeometry';

type Props = {
  onSelect: (areaId: string) => void;
  onReady: () => void;
  onError: (message: string) => void;
};

function pointerX(event: ThreeEvent<PointerEvent>): number {
  const native = event.nativeEvent as PointerEvent & { offsetX?: number; locationX?: number };
  return native.offsetX ?? native.locationX ?? 0;
}

function Figure({ geometry, onSelect }: { geometry: THREE.BufferGeometry; onSelect: (areaId: string) => void }) {
  const group = useRef<THREE.Group>(null);
  const plane = useRef<THREE.Mesh>(null);
  const marker = useRef<THREE.Mesh>(null);
  const yaw = useRef(0);
  const lastX = useRef<number | null>(null);
  const moved = useRef(0);
  const intro = useRef(0);
  const [mark, setMark] = useState<THREE.Vector3 | null>(null);

  useFrame((_, delta) => {
    const node = group.current;
    if (!node) return;
    intro.current = Math.min(1, intro.current + delta * 0.85);
    const ease = 1 - (1 - intro.current) ** 3;
    node.scale.setScalar(0.9 + ease * 0.1);
    node.rotation.y = yaw.current + (1 - ease) * 0.7;
    node.position.y = (1 - ease) * -0.1;
    if (marker.current) {
      const pulse = 1 + Math.sin(intro.current * 12 + performance.now() / 240) * 0.1;
      marker.current.scale.setScalar(pulse);
    }
  });

  function rememberPointer(event: ThreeEvent<PointerEvent>) {
    lastX.current = pointerX(event);
    moved.current = 0;
  }

  function rotatePointer(event: ThreeEvent<PointerEvent>) {
    const x = pointerX(event);
    if (lastX.current == null) {
      lastX.current = x;
      return;
    }
    const deltaX = x - lastX.current;
    lastX.current = x;
    moved.current += Math.abs(deltaX);
    if (moved.current > 6) yaw.current += deltaX * 0.012;
  }

  return (
    <group
      ref={group}
      onPointerDown={rememberPointer}
      onPointerMove={rotatePointer}
      onClick={(event) => {
        if (event.object === plane.current || moved.current > 18) return;
        event.stopPropagation();
        const local = group.current ? group.current.worldToLocal(event.point.clone()) : event.point.clone();
        setMark(local);
        onSelect(areaFromPoint(local.x, local.y, local.z));
      }}
    >
      <mesh ref={plane} position={[0, 0, -0.7]}>
        <planeGeometry args={[8, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh geometry={geometry}>
        <meshStandardMaterial color="#e4cbb8" roughness={0.62} metalness={0.02} side={THREE.DoubleSide} />
      </mesh>
      {mark ? (
        <mesh ref={marker} position={mark}>
          <sphereGeometry args={[0.04, 22, 22]} />
          <meshStandardMaterial color="#1A4E8C" emissive="#1A4E8C" emissiveIntensity={0.4} />
        </mesh>
      ) : null}
    </group>
  );
}

function Stage({ onSelect, onReady, onError }: Props) {
  const [geometry, setGeometry] = useState<THREE.BufferGeometry | null>(null);

  const onReadyRef = useRef(onReady);
  const onErrorRef = useRef(onError);
  onReadyRef.current = onReady;
  onErrorRef.current = onError;

  useEffect(() => {
    let alive = true;
    loadHumanModel()
      .then((loaded) => {
        if (!alive) return;
        setGeometry(loaded);
        onReadyRef.current();
      })
      .catch(() => {
        if (alive) onErrorRef.current('Не удалось открыть модель человека.');
      });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <View style={styles.fill}>
      <Canvas
        style={styles.fill}
        camera={{ position: [0, 0.05, 3.25], fov: 38 }}
        gl={{ antialias: true }}
        onCreated={({ gl }) => {
          const context = gl.getContext() as WebGLRenderingContext;
          const pixelStorei = context.pixelStorei.bind(context);
          context.pixelStorei = ((parameter: number, value: number) => {
            if (parameter === context.UNPACK_FLIP_Y_WEBGL) return;
            pixelStorei(parameter, value);
          }) as typeof context.pixelStorei;
        }}
      >
        <color attach="background" args={[colors.background]} />
        <ambientLight intensity={0.92} />
        <directionalLight position={[2.2, 3.2, 4]} intensity={1.2} />
        <directionalLight position={[-2.4, 1.2, -1.5]} intensity={0.35} />
        {geometry ? <Figure geometry={geometry} onSelect={onSelect} /> : null}
      </Canvas>
      {!geometry ? <ModelLoading /> : null}
    </View>
  );
}

export function ModelLoading() {
  return (
    <View style={styles.loading} pointerEvents="none">
      <ActivityIndicator color={colors.primary} />
    </View>
  );
}

class ModelBoundary extends Component<{ children: ReactNode; onError: (message: string) => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(): void {
    this.props.onError('Модель не открылась на этом экране.');
  }

  render() {
    if (this.state.failed) return null;
    return this.props.children;
  }
}

export function HumanStage({ onSelect, onReady, onError }: Props) {
  return (
    <ModelBoundary onError={onError}>
      <Stage onSelect={onSelect} onReady={onReady} onError={onError} />
    </ModelBoundary>
  );
}

async function loadHumanModel(): Promise<THREE.BufferGeometry> {
  const asset = Asset.fromModule(require('../../human-model-3d/human-anatomy-model.glb'));
  if (!asset.downloaded) await asset.downloadAsync();
  const uri = asset.localUri ?? asset.uri;
  const buffer = await readGlb(uri);
  return meshFromGlb(buffer);
}

async function readGlb(uri: string): Promise<ArrayBuffer> {
  if (uri.startsWith('file://')) {
    try {
      return await new File(uri).arrayBuffer();
    } catch {
      return readBase64(uri);
    }
  }
  try {
    const response = await fetch(uri);
    if (response.ok) return await response.arrayBuffer();
  } catch {
    const resolved = Image.resolveAssetSource(require('../../human-model-3d/human-anatomy-model.glb'));
    if (resolved?.uri && resolved.uri !== uri) {
      const response = await fetch(resolved.uri);
      if (response.ok) return await response.arrayBuffer();
    }
  }
  return readBase64(uri);
}

async function readBase64(uri: string): Promise<ArrayBuffer> {
  const base64 = await readAsStringAsync(uri, { encoding: EncodingType.Base64 });
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes.buffer;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  loading: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
