import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Exercise } from '../../workouts/library'
import { glbDemoFor } from '../../workouts/glbDemos'

// الشخصية وحركاتها جاهزة في nadiy-character.glb (Microsoft Rocketbox، MIT —
// انظر public/LICENSE-character.txt). هنا نعرضها فقط كما هي: لا رسم ولا تعديل.
// الملف يُحمَّل مرة واحدة ويُعاد استخدامه لكل التمارين.
let gltfPromise: Promise<GLTF> | null = null
function loadCharacter(): Promise<GLTF> {
  gltfPromise ??= new GLTFLoader().loadAsync(`${import.meta.env.BASE_URL}nadiy-character.glb`)
  return gltfPromise
}

export default function GlbDemo({ e, playing }: { e: Exercise; playing: boolean }) {
  const hostRef = useRef<HTMLDivElement>(null)
  const playingRef = useRef(playing)
  playingRef.current = playing

  useEffect(() => {
    const host = hostRef.current
    const demo = glbDemoFor(e.id)
    if (!host || !demo) return
    let disposed = false
    let raf = 0

    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const size = host.clientWidth || 320
    renderer.setSize(size, size)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    host.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xffffff)

    const camera = new THREE.PerspectiveCamera(28.8, 1, 0.1, 100)
    camera.position.set(...demo.camera)
    camera.lookAt(...demo.lookAt)

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d8d8, 1.1))
    const sun = new THREE.DirectionalLight(0xffffff, 2.2)
    sun.position.set(2.5, 4, 3)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.camera.left = -2
    sun.shadow.camera.right = 2
    sun.shadow.camera.top = 3
    sun.shadow.camera.bottom = -1
    scene.add(sun)

    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 10),
      new THREE.ShadowMaterial({ opacity: 0.18 }),
    )
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = true
    scene.add(ground)

    const clock = new THREE.Clock()
    let mixer: THREE.AnimationMixer | null = null

    loadCharacter()
      .then((gltf) => {
        if (disposed) return
        const model = cloneSkinned(gltf.scene)
        model.traverse((o) => {
          if ((o as THREE.SkinnedMesh).isSkinnedMesh) o.frustumCulled = false
          if ((o as THREE.Mesh).isMesh) o.castShadow = true
        })
        scene.add(model)
        const clip = THREE.AnimationClip.findByName(gltf.animations, demo.clip)
        if (clip) {
          mixer = new THREE.AnimationMixer(model)
          const action = mixer.clipAction(clip)
          action.setLoop(THREE.LoopRepeat, Infinity)
          action.play()
        }
      })
      .catch(() => { /* يبقى المشهد الأبيض؛ لا بديل مرسوم */ })

    const tick = () => {
      raf = requestAnimationFrame(tick)
      const dt = clock.getDelta()
      if (mixer && playingRef.current) mixer.update(dt)
      renderer.render(scene, camera)
    }
    tick()

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      mixer?.stopAllAction()
      renderer.dispose()
      host.removeChild(renderer.domElement)
    }
  }, [e.id])

  return (
    <div
      ref={hostRef}
      role="img"
      aria-label={`عرض حركة: ${e.ar}`}
      style={{ width: '100%', aspectRatio: '1', borderRadius: 12, overflow: 'hidden', background: '#fff' }}
    />
  )
}
