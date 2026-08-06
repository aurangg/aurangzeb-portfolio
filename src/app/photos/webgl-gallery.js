"use client";
import { useEffect, useRef, useState } from "react";
import { Renderer, Camera, Transform, Plane, Program, Mesh, Texture } from "ogl";

// Tunable layout — pool of GRID_COLS x GRID_ROWS meshes recycled via modulo wrapping (spec §2/§4)
const GRID_COLS = 5;
const GRID_ROWS = 5;
const TILE_WIDTH = 220;
const TILE_HEIGHT = 340;
const GAP = 18;
const WHEEL_SENSITIVITY = 1;
const DRAG_SENSITIVITY = 1;
const FRICTION = 0.94;
const CLICK_DRAG_THRESHOLD = 6; // px — below this, a pointerup is a click, not a drag
const DISTORTION_STRENGTH = 0.06;

const vertex = /* glsl */ `
  attribute vec3 position;
  attribute vec2 uv;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform vec2 uVelocity;
  uniform float uDistortionStrength;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vec3 pos = position;
    float bend = sin(position.x * 0.02) * uVelocity.x + cos(position.y * 0.02) * uVelocity.y;
    pos.z -= bend * uDistortionStrength;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const fragment = /* glsl */ `
  precision highp float;
  uniform sampler2D uTexture;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uTexture, vUv);
    gl_FragColor = vec4(tex.rgb, tex.a * uOpacity);
  }
`;

function mod(n, m) {
  return ((n % m) + m) % m;
}

export default function WebglGallery({ photos, onOpen }) {
  const containerRef = useRef(null);
  const [hoverCaption, setHoverCaption] = useState(null); // { x, y, albumHeading, alt } | null

  useEffect(() => {
    if (!photos.length) return;
    const container = containerRef.current;

    const renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio || 1, 2), alpha: true });
    const gl = renderer.gl;
    container.appendChild(gl.canvas);
    gl.clearColor(0, 0, 0, 0);

    const camera = new Camera(gl, { near: 0.1, far: 1000, fov: 45 });

    const logicalCols = Math.max(1, Math.ceil(Math.sqrt(photos.length)));
    const logicalRows = Math.max(1, Math.ceil(photos.length / logicalCols));

    const cellStepX = TILE_WIDTH + GAP;
    const cellStepY = TILE_HEIGHT + GAP;
    const poolWidth = GRID_COLS * cellStepX;
    const poolHeight = GRID_ROWS * cellStepY;

    const scene = new Transform();
    const geometry = new Plane(gl, { width: TILE_WIDTH, height: TILE_HEIGHT });

    const textureCache = new Map(); // photoIndex -> Texture
    function getTexture(photoIndex) {
      if (textureCache.has(photoIndex)) return textureCache.get(photoIndex);
      const texture = new Texture(gl, { generateMipmaps: false });
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        texture.image = img;
      };
      img.src = photos[photoIndex].thumbUrl;
      textureCache.set(photoIndex, texture);
      return texture;
    }

    const hoverGate = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    const meshes = [];
    for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
      const col = i % GRID_COLS;
      const row = Math.floor(i / GRID_COLS);
      const baseOffsetX = col * cellStepX - poolWidth / 2 + cellStepX / 2;
      const baseOffsetY = row * cellStepY - poolHeight / 2 + cellStepY / 2;

      const program = new Program(gl, {
        vertex,
        fragment,
        transparent: true,
        uniforms: {
          uTexture: { value: null },
          uOpacity: { value: 0 },
          uVelocity: { value: [0, 0] },
          uDistortionStrength: { value: DISTORTION_STRENGTH },
        },
      });
      const mesh = new Mesh(gl, { geometry, program });
      mesh.setParent(scene);

      meshes.push({
        mesh,
        program,
        col,
        row,
        baseOffsetX,
        baseOffsetY,
        photoIndex: -1,
        opacity: 0,
      });
    }

    // Input state
    let sx = 0,
      sy = 0;
    let velocity = { x: 0, y: 0 };
    let isDragging = false;
    let dragDistance = 0;
    let lastX = 0,
      lastY = 0;
    let downX = 0,
      downY = 0;

    function resize() {
      const width = container.clientWidth;
      const height = container.clientHeight;
      renderer.setSize(width, height);
      const distance = height / 2 / Math.tan((camera.fov * Math.PI) / 180 / 2);
      camera.position.set(0, 0, distance);
      camera.perspective({ aspect: width / height });
    }
    resize();
    window.addEventListener("resize", resize);

    function worldFromEvent(clientX, clientY) {
      const rect = gl.canvas.getBoundingClientRect();
      return {
        x: clientX - rect.left - rect.width / 2,
        y: -(clientY - rect.top - rect.height / 2),
      };
    }

    function hitTest(worldX, worldY) {
      for (const item of meshes) {
        if (item.photoIndex < 0) continue;
        const { x, y } = item.mesh.position;
        if (
          worldX > x - TILE_WIDTH / 2 &&
          worldX < x + TILE_WIDTH / 2 &&
          worldY > y - TILE_HEIGHT / 2 &&
          worldY < y + TILE_HEIGHT / 2
        ) {
          return item;
        }
      }
      return null;
    }

    function onPointerDown(e) {
      isDragging = true;
      dragDistance = 0;
      lastX = downX = e.clientX;
      lastY = downY = e.clientY;
      gl.canvas.setPointerCapture?.(e.pointerId);
    }
    function onPointerMove(e) {
      if (isDragging) {
        const dx = e.clientX - lastX;
        const dy = e.clientY - lastY;
        dragDistance += Math.abs(dx) + Math.abs(dy);
        velocity.x += dx * DRAG_SENSITIVITY - velocity.x * 0.4;
        velocity.y += -dy * DRAG_SENSITIVITY - velocity.y * 0.4;
        lastX = e.clientX;
        lastY = e.clientY;
        if (hoverGate) setHoverCaption(null);
        return;
      }
      if (!hoverGate) return;
      const world = worldFromEvent(e.clientX, e.clientY);
      const hit = hitTest(world.x, world.y);
      if (hit && hit.photoIndex >= 0) {
        const rect = gl.canvas.getBoundingClientRect();
        setHoverCaption({
          x: hit.mesh.position.x + rect.width / 2,
          y: -hit.mesh.position.y + rect.height / 2,
          albumHeading: photos[hit.photoIndex].albumHeading,
          alt: photos[hit.photoIndex].alt,
        });
      } else {
        setHoverCaption(null);
      }
    }
    function onPointerUp(e) {
      isDragging = false;
      if (dragDistance < CLICK_DRAG_THRESHOLD) {
        const world = worldFromEvent(downX, downY);
        const hit = hitTest(world.x, world.y);
        if (hit && hit.photoIndex >= 0) onOpen(photos[hit.photoIndex]);
      }
    }
    function onPointerLeave() {
      isDragging = false;
      if (hoverGate) setHoverCaption(null);
    }
    function onWheel(e) {
      e.preventDefault();
      velocity.x -= e.deltaX * WHEEL_SENSITIVITY * 0.15;
      velocity.y += e.deltaY * WHEEL_SENSITIVITY * 0.15;
    }

    gl.canvas.style.touchAction = "none";
    gl.canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    gl.canvas.addEventListener("pointerleave", onPointerLeave);
    gl.canvas.addEventListener("wheel", onWheel, { passive: false });

    let raf;
    function update() {
      raf = requestAnimationFrame(update);

      if (!isDragging) {
        velocity.x *= FRICTION;
        velocity.y *= FRICTION;
      }
      sx += velocity.x;
      sy += velocity.y;

      for (const item of meshes) {
        const rawX = item.baseOffsetX + sx;
        const rawY = item.baseOffsetY + sy;
        const wrappedX = mod(rawX + poolWidth / 2, poolWidth) - poolWidth / 2;
        const wrappedY = mod(rawY + poolHeight / 2, poolHeight) - poolHeight / 2;

        const poolShiftsX = Math.round((rawX - wrappedX) / poolWidth);
        const poolShiftsY = Math.round((rawY - wrappedY) / poolHeight);
        const logicalCol = item.col + poolShiftsX * GRID_COLS;
        const logicalRow = item.row + poolShiftsY * GRID_ROWS;
        const gridIndex = mod(logicalRow, logicalRows) * logicalCols + mod(logicalCol, logicalCols);
        const photoIndex = mod(gridIndex, photos.length);

        if (photoIndex !== item.photoIndex) {
          item.photoIndex = photoIndex;
          item.opacity = 0; // crossfade: drop to 0, texture swap fades back in
          item.program.uniforms.uTexture.value = getTexture(photoIndex);
        }

        item.opacity += (1 - item.opacity) * 0.12;
        item.program.uniforms.uOpacity.value = item.opacity;
        item.program.uniforms.uVelocity.value = [velocity.x * 0.01, velocity.y * 0.01];

        item.mesh.position.set(wrappedX, wrappedY, 0);
      }

      renderer.render({ scene, camera });
    }
    update();

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      gl.canvas.removeEventListener("pointerdown", onPointerDown);
      gl.canvas.removeEventListener("pointerleave", onPointerLeave);
      gl.canvas.removeEventListener("wheel", onWheel);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      if (container.contains(gl.canvas)) container.removeChild(gl.canvas);
    };
  }, [photos, onOpen]);

  return (
    <div ref={containerRef} className="webgl-gallery">
      {hoverCaption && (
        <div
          className="webgl-gallery-caption"
          style={{ left: hoverCaption.x, top: hoverCaption.y }}
        >
          <p className="picture-caption">{hoverCaption.albumHeading}</p>
          <p className="picture-caption opacity-05">{hoverCaption.alt}</p>
        </div>
      )}
    </div>
  );
}
