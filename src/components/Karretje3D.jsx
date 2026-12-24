import { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { useGLTF, OrbitControls, Stage } from '@react-three/drei';

const STORAGE_KEY = 'karretje-3d-model';

// Camera margin and zoom limits differ because the models differ in size and shape.
const MODELS = {
  karretje: {
    url: '/assets/models/karretje.glb',
    title: 'Sleep om het karretje te draaien!',
    switchLabel: '🐟 Toon de vis',
    other: 'fish',
    cameraZ: 2,
    margin: 1.2,
    minDistance: 0.6,
    maxDistance: 6,
  },
  fish: {
    url: '/assets/models/barramundi-fish.glb',
    title: 'Sleep om de vis te draaien!',
    switchLabel: '🛒 Toon het karretje',
    other: 'karretje',
    cameraZ: 0.9,
    margin: 0.9,
    minDistance: 0.15,
    maxDistance: 2.5,
  },
};

function loadModelKey() {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'fish' ? 'fish' : 'karretje';
  } catch {
    return 'karretje';
  }
}

function saveModelKey(key) {
  try {
    localStorage.setItem(STORAGE_KEY, key);
  } catch {
    // Storage unavailable: the choice just won't survive a reload
  }
}

function Model({ url }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

// Only the model that is shown first; the other one loads when switched to
useGLTF.preload(MODELS[loadModelKey()].url);

export function Karretje3D() {
  const [modelKey, setModelKey] = useState(loadModelKey);
  const model = MODELS[modelKey];

  const switchModel = () => {
    saveModelKey(model.other);
    setModelKey(model.other);
  };

  return (
    <div
      style={{
        position: 'relative',
        width: 'min(480px, 90vw)',
        aspectRatio: '4 / 3',
        margin: '10px auto',
        flexShrink: 0,
        cursor: 'grab',
      }}
      title={model.title}
    >
      {/* key: start with a fresh camera, so each model is framed from scratch */}
      <Canvas key={modelKey} camera={{ position: [0, 0, model.cameraZ], fov: 40 }}>
        <Suspense fallback={null}>
          <Stage environment="city" intensity={0.5} shadows={false} adjustCamera={model.margin}>
            <Model url={model.url} />
          </Stage>
        </Suspense>
        <OrbitControls
          enablePan={false}
          enableZoom={true}
          minDistance={model.minDistance}
          maxDistance={model.maxDistance}
          autoRotate
          autoRotateSpeed={90}
        />
      </Canvas>
      <button type="button" className="model-toggle-btn" onClick={switchModel} title={model.switchLabel}>
        {model.switchLabel}
      </button>
    </div>
  );
}
