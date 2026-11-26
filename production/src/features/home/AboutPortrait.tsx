"use client";

import { useEffect, useRef, useState } from "react";
import { useMotionPreference } from "../../components/ui/MotionPreferenceProvider";
import { createParticleInteraction } from "../particles/particle-interaction";
import { createParticlePointerInput } from "../particles/particle-pointer-input";
import styles from "./AboutSection.module.css";

type AboutPointFile = {
  sets: { person: [number, number, number][] };
};

export function AboutPortrait({ locale }: { locale: "es" | "en" }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const { reducedMotion } = useMotionPreference();

  useEffect(() => {
    if (reducedMotion) return;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    let disposed = false;
    let cleanup = () => {};
    const controller = new AbortController();

    async function initialize() {
      try {
        const [THREE, response] = await Promise.all([
          import("three"),
          fetch("/about/points.json", { signal: controller.signal }),
        ]);
        if (!response.ok) throw new Error("About points unavailable");
        const data = (await response.json()) as AboutPointFile;
        if (disposed || !stage || !canvas) return;

        const renderer = new THREE.WebGLRenderer({
          canvas,
          antialias: true,
          alpha: false,
        });
        const scene = new THREE.Scene();
        const camera = new THREE.Camera();
        renderer.setClearColor(0x080808);
        renderer.setPixelRatio(2);

        const points = data.sets.person;
        const positions = new Float32Array(points.length * 3);
        const sizes = new Float32Array(points.length);
        const rest = new Float32Array(points.length * 3);
        const interaction = createParticleInteraction(points.length, 1);
        const imageSpan = 1254 * 1.1;

        points.forEach(([x, y, diameter], index) => {
          const u = 0.5 + (x - 720) / imageSpan;
          const v = 0.5 + (y - 627) / imageSpan;
          rest[index * 3] = u;
          rest[index * 3 + 1] = v;
          positions[index * 3] = u;
          positions[index * 3 + 1] = v;
          sizes[index] = diameter / imageSpan;
        });

        const geometry = new THREE.BufferGeometry();
        const positionAttribute = new THREE.BufferAttribute(positions, 3);
        positionAttribute.setUsage(THREE.DynamicDrawUsage);
        geometry.setAttribute("position", positionAttribute);
        geometry.setAttribute("pointSize", new THREE.BufferAttribute(sizes, 1));
        const material = new THREE.ShaderMaterial({
          uniforms: {
            stageSize: { value: new THREE.Vector2(1, 1) },
            imageOrigin: { value: new THREE.Vector2(0, 0) },
            imageSide: { value: 1 },
            pixelRatio: { value: renderer.getPixelRatio() },
          },
          vertexShader: `
            attribute float pointSize;
            uniform vec2 stageSize;
            uniform vec2 imageOrigin;
            uniform float imageSide;
            uniform float pixelRatio;
            void main() {
              vec2 pixel = imageOrigin + position.xy * imageSide;
              gl_Position = vec4(pixel.x / stageSize.x * 2.0 - 1.0,
                                 1.0 - pixel.y / stageSize.y * 2.0, 0.0, 1.0);
              gl_PointSize = max(1.0, pointSize * imageSide * pixelRatio * 1.22);
            }
          `,
          fragmentShader: `
            void main() {
              float distanceFromCenter = length(gl_PointCoord - vec2(0.5));
              float alpha = 1.0 - smoothstep(0.42, 0.5, distanceFromCenter);
              if (alpha <= 0.0) discard;
              gl_FragColor = vec4(vec3(0.933), alpha);
            }
          `,
          transparent: true,
          depthWrite: false,
        });
        const cloud = new THREE.Points(geometry, material);
        cloud.frustumCulled = false;
        scene.add(cloud);

        let width = 1;
        let height = 1;
        let side = 1;
        let originX = 0;
        let originY = 0;
        let visible = false;
        let frame = 0;
        let interacting = false;
        let contextLost = false;

        const draw = () => renderer.render(scene, camera);
        const resize = () => {
          width = stage.clientWidth;
          height = stage.clientHeight;
          if (!width || !height) return;
          side = Math.max(width, height) * 1.1;
          originX = (width - side) / 2 + width * 0.05;
          originY = height - side + side * 0.04;
          renderer.setSize(width, height, false);
          material.uniforms.stageSize.value.set(width, height);
          material.uniforms.imageOrigin.value.set(originX, originY);
          material.uniforms.imageSide.value = side;
          if (visible && !document.hidden) draw();
        };

        const canInteract = () => !disposed && visible && !document.hidden && !contextLost;
        const schedule = () => {
          if (canInteract() && !frame && (input.hasPending || interacting)) frame = requestAnimationFrame(tick);
        };
        const tick = (now: number) => {
          frame = 0;
          if (!canInteract()) return;
          const samples = input.drain();
          if (samples.length) {
            const bounds = stage.getBoundingClientRect();
            const contacts = samples.map(({ x, y }) => ({
              x: (x - bounds.left - originX) / side,
              y: (y - bounds.top - originY) / side,
            }));
            if (interaction.moveMany(rest, sizes, contacts, 1, now)) interacting = true;
          }
          if (!interacting) return;
          interacting = interaction.advance(now, positions, rest, 1);
          positionAttribute.needsUpdate = true;
          draw();
          schedule();
        };
        const input = createParticlePointerInput({ stage, signal: controller.signal, canInteract, schedule });
        const reset = () => {
          input.clear();
          if (frame) cancelAnimationFrame(frame);
          frame = 0;
          interacting = false;
          interaction.reset();
          positions.set(rest);
          positionAttribute.needsUpdate = true;
        };
        const observer = new IntersectionObserver(([entry]) => {
          visible = entry.isIntersecting;
          if (!visible) reset();
          else if (!document.hidden) draw();
        });
        const onVisibilityChange = () => {
          if (document.hidden) reset();
          else if (visible) draw();
        };
        const onContextLost = (event: Event) => {
          event.preventDefault();
          contextLost = true;
          setReady(false);
          reset();
        };
        const resizeObserver = new ResizeObserver(resize);
        resizeObserver.observe(stage);
        observer.observe(stage);
        document.addEventListener("visibilitychange", onVisibilityChange);
        canvas.addEventListener("webglcontextlost", onContextLost);
        resize();
        draw();
        if (!disposed) setReady(true);

        cleanup = () => {
          observer.disconnect();
          resizeObserver.disconnect();
          document.removeEventListener("visibilitychange", onVisibilityChange);
          canvas.removeEventListener("webglcontextlost", onContextLost);
          reset();
          geometry.dispose();
          material.dispose();
          renderer.dispose();
        };
      } catch {
        if (!disposed) setReady(false);
      }
    }
    const initializationObserver = new IntersectionObserver(
      (entries) => {
        if (disposed || !entries.some((entry) => entry.isIntersecting)) {
          return;
        }

        initializationObserver.disconnect();

        void initialize();
      },
      {
        rootMargin: "300px",
        threshold: 0,
      },
    );

    initializationObserver.observe(stage);

    return () => {
      disposed = true;
      initializationObserver.disconnect();
      controller.abort();
      cleanup();
      setReady(false);
    };
  }, [reducedMotion]);

  return (
    <div ref={stageRef} className={styles.portrait} data-particle-interactive={ready && !reducedMotion}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/about/736.webp"
        alt={
          locale === "es"
            ? "Retrato de César Bastidas"
            : "Portrait of César Bastidas"
        }
        width={736}
        height={736}
        loading="lazy"
        decoding="async"
        className={styles.image}
      />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={styles.canvas}
        data-ready={ready && !reducedMotion}
      />
    </div>
  );
}
