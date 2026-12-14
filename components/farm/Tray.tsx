import { OrbitControls, useGLTF } from '@react-three/drei/native';
import { Canvas } from '@react-three/fiber/native';
import { useAssets } from 'expo-asset';
import React, { Suspense, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, ScrollView, Platform } from 'react-native';
import * as THREE from 'three';

type GLTFResult = { scene: THREE.Group };

import { ThemedText } from '@/components/themed-text';
import { EQUIPMENT } from '@/constants/farm';
import { WunderGrowColors } from '@/constants/theme';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { useTranslation } from '@/hooks/use-translation';
import { useUserData } from '@/hooks/use-user-data';
import type { BugInstance } from '@/types';
import { Bug } from './Bug';
import { setScrollLocked } from '@/hooks/use-scroll-lock';

const trayModelAsset = require('../../assets/Models/tray.glb');
const eggModelAsset = require('../../assets/Models/egg.glb');
const larvaeModelAsset = require('../../assets/Models/larvae.glb');
const pupaeModelAsset = require('../../assets/Models/pupae.glb');
const beetleModelAsset = require('../../assets/Models/beetle.glb');

function TrayModel() {
  const { scene } = useGLTF(trayModelAsset) as unknown as GLTFResult;
  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((node: any) => {
      if (node.isMesh) {
        // Apply blueish app theme color to the tray
        node.material = new THREE.MeshStandardMaterial({ color: '#4A90E2', roughness: 0.7 });
      }
    });
    return clone;
  }, [scene]);
  return <primitive object={clonedScene} />;
}

function Bug3DModel({ stage, seed, index }: { stage: string; seed: string; index: number }) {
  const isLarva = stage === 'larva';
  const isBeetle = stage === 'beetle';

  let asset = pupaeModelAsset;
  if (stage === 'egg') asset = eggModelAsset;
  else if (isBeetle) asset = beetleModelAsset;
  else if (isLarva) asset = larvaeModelAsset;

  const { scene } = useGLTF(asset) as unknown as GLTFResult;

  const clonedScene = useMemo(() => {
    const clone = scene.clone();
    clone.traverse((node: any) => {
      if (node.isMesh) {
        // Color based on stage
        let color = '#6B4423';
        if (stage === 'egg') color = '#FFFDD0'; // Cream white for egg
        else if (isLarva) color = '#F4D03F'; // Yellow-brown for larvae
        else if (isBeetle) color = '#2B1D0E'; // Dark adult beetle

        node.material = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
      }
    });
    return clone;
  }, [scene, stage, isLarva, isBeetle]);

  const pos = useMemo(() => {
    // Rigid Grid Layout to prevent any overlapping
    // Assume roughly 3-4 bugs per row
    const cols = 4;
    const row = Math.floor(index / cols);
    const col = index % cols;

    // Tighter spread width (X axis): -0.6 to 0.6
    const xStep = 1.2 / Math.max(1, cols - 1);
    const zStep = 0.25; // Even tighter row spacing

    // Calculate grid position
    let gridX = (col * xStep) - 0.6;
    let gridZ = (row * zStep) - 0.1;

    return [gridX, 0, gridZ];
  }, [index, seed]);

  let yOffset = 0;
  if (stage === 'egg') yOffset = 0.02;
  if (isLarva) yOffset = -0.06; // Sink it down to counter the rotation lift
  if (isBeetle) yOffset = -0.02;

  const rotation: [number, number, number] =
    isLarva ? [Math.PI / 2, 0, 0] :
    isBeetle ? [0, Math.PI / 10, 0] :
    [0, 0, 0];

  const scale = isBeetle ? 0.07 : 0.08;

  return (
    <primitive
      object={clonedScene}
      position={[pos[0], pos[1] + yOffset, pos[2]]}
      rotation={rotation}
      scale={scale}
    />
  );
}
interface TrayProps {
  trayId: string;
  bugs: BugInstance[];
  capacity: number;
  envHealthy: boolean;
  showMood: boolean;
  artKind: 'horizontal' | 'vertical';
  multiplier: number;
  onBugTap: (bugId: string) => void;
  onBugLongPress: (bugId: string) => void;
  onBugReady: (bugId: string) => void;
  onPlantPress: () => void;
  eggsAvailable: number;
}

export function Tray({
  trayId,
  bugs,
  capacity,
  envHealthy: _envHealthy,
  showMood,
  artKind,
  multiplier,
  onBugTap,
  onBugLongPress,
  onBugReady,
  onPlantPress,
  eggsAvailable,
}: TrayProps) {
  const { t } = useTranslation();
  const { userData } = useUserData();
  const isDark = useColorScheme() === 'dark';

  const trayLabel = t('farm_tray_title', { n: trayId.replace('tray-', '') });
  const emptySlots = Math.max(0, capacity - bugs.length);
  const activeBoosts = EQUIPMENT.filter(
    (eq) => eq.growthBoost && userData?.ownedUpgrades?.[eq.id],
  );

  const wrapBg = isDark ? WunderGrowColors.cardBgDark : WunderGrowColors.cardBg;
  const wrapBorder = isDark ? WunderGrowColors.cardBorderDark : WunderGrowColors.cardBorder;
  const titleColor = isDark ? WunderGrowColors.textDark : WunderGrowColors.primaryDark;
  const bodyColor = isDark ? WunderGrowColors.mutedDark : WunderGrowColors.primary;

  const [readyToRender3D, setReadyToRender3D] = useState(false);

  // Pre-load all GLB assets so their local file URIs are definitely generated
  // for Three.js's GLTFLoader to consume.
  const [assets] = useAssets([
    trayModelAsset,
    eggModelAsset,
    larvaeModelAsset,
    pupaeModelAsset,
    beetleModelAsset,
  ]);

  React.useEffect(() => {
    // Delay rendering Canvas slightly so parent layout is fully resolved.
    // expo-gl sometimes renders 0x0 if mounted synchronously with the parent.
    const t = setTimeout(() => setReadyToRender3D(true), 50);
    return () => clearTimeout(t);
  }, []);

  return (
    <View
      style={[styles.wrap, { backgroundColor: wrapBg, borderColor: wrapBorder }, styles.wrapExpanded]}
      onTouchStart={() => setScrollLocked(true)}
      onTouchMove={() => setScrollLocked(true)}
      onTouchEnd={() => setScrollLocked(false)}
      onTouchCancel={() => setScrollLocked(false)}
    >
      {/* 3D GLB Background */}
      {readyToRender3D && assets && (
        <View
          style={[StyleSheet.absoluteFill, { borderRadius: 12, overflow: 'hidden' }]}
        >
          <Canvas camera={{ position: [0, 5, 10], fov: 45 }}>
            <ambientLight intensity={1.5} />
            <directionalLight position={[10, 10, 5]} intensity={2} />
            <group position={[0, -3, 0]} scale={4.5}>
              <Suspense fallback={null}>
                <TrayModel />
              </Suspense>
              {bugs.map((b, i) => (
                <Suspense key={b.id} fallback={null}>
                  <Bug3DModel stage={b.stage} seed={b.id} index={i} />
                </Suspense>
              ))}
            </group>
            <OrbitControls 
              enableZoom={false} 
              enablePan={false} 
              minPolarAngle={0}
              maxPolarAngle={Math.PI / 2 + 0.1}
            />
          </Canvas>
        </View>
      )}

      {/* Header */}
      <View style={styles.header} pointerEvents="box-none">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <ThemedText style={[styles.title, { color: titleColor }]}>{trayLabel}</ThemedText>
        </View>
        <View style={styles.headerRight}>
          {activeBoosts.map((eq) => (
            <ThemedText key={eq.id} style={styles.boostText}>{eq.emoji}</ThemedText>
          ))}
          <ThemedText style={[styles.capText, { color: bodyColor }]}>
            {bugs.length}/{capacity}
          </ThemedText>
        </View>
      </View>

      {/* Bug grid — always visible */}
      <View style={[styles.bugArea, artKind === 'vertical' && styles.bugAreaTall]} pointerEvents="box-none">
        {bugs.map((b, i) => (
          <Bug
            key={b.id}
            stage={b.stage}
            ageInStageMs={b.ageInStageMs}
            multiplier={multiplier}
            golden={b.golden}
            sad={showMood && !b.healthyRun}
            jitterSeed={parseInt(b.id.slice(0, 4), 36) || i}
            onPress={() => onBugTap(b.id)}
            onLongPress={() => onBugLongPress(b.id)}
            onReady={() => onBugReady(b.id)}
          />
        ))}

        {/* Empty plant slots */}
        {Array.from({ length: emptySlots }).map((_, i) => (
          <Pressable
            key={`slot-${i}`}
            style={[styles.emptySlot, eggsAvailable === 0 && styles.emptySlotDisabled]}
            onPress={onPlantPress}
            disabled={eggsAvailable === 0}
          >
            <ThemedText style={[styles.emptySlotIcon, { color: WunderGrowColors.primary }]}>
              {eggsAvailable > 0 ? '+' : '·'}
            </ThemedText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: 12,
    marginBottom: 12,
    padding: 12,
    ...Platform.select({
      web: {
        userSelect: 'none',
      },
      default: {},
    }),
  } as any,
  wrapCollapsed: {
    height: 160,
  },
  wrapExpanded: {
    height: 380,
  },
  collapseBtn: {
    backgroundColor: WunderGrowColors.cardBorder,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  collapseText: {
    fontSize: 10,
    fontFamily: 'Nunito_700Bold',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 14,
    fontFamily: 'Nunito_700Bold',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  boostText: {
    fontSize: 16,
  },
  capText: {
    fontSize: 13,
    fontFamily: 'Nunito_600SemiBold',
  },
  bugArea: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    minHeight: 160,
    alignItems: 'center',
    justifyContent: 'center',
    alignContent: 'center',
    paddingHorizontal: 4,
    paddingBottom: 8,
  },
  bugAreaTall: {
    minHeight: 320,
  },
  emptySlot: {
    width: 64,
    height: 64,
    margin: 4,
    borderRadius: 32,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: WunderGrowColors.locked,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptySlotDisabled: {
    opacity: 0.4,
  },
  emptySlotIcon: {
    fontSize: 32,
    fontWeight: '700',
    lineHeight: 36,
  },
});
