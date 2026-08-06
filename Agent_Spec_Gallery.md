# Specification: WebGL Infinite Image Gallery

## 1. Overview & Objective
Build an interactive, high-performance **2D/3D Infinite Grid Image Gallery** rendered via WebGL (using Three.js or OGL). The gallery allows users to pan/scroll infinitely in both $X$ and $Y$ directions with smooth inertia, vertex-shader based momentum distortion (bending/skewing on drag), and depth-based z-index transitions.

---

## 2. Core Architecture & Mental Model

Instead of generating an infinite number of DOM elements or 3D meshes:
1. Maintain a fixed grid pool of **$N \times M$ Plane Meshes** (e.g., $5 \times 5 = 25$ total meshes) sized to cover the viewport plus a border buffer.
2. Track a virtual continuous 2D scroll vector: $\vec{S} = (S_x, S_y)$.
3. Wrap mesh coordinates dynamically using **Modulo Arithmetic** when they move out of the viewport bounds.
4. Sync plane positions and dimensions with virtual world coordinates or target DOM bounds.

---

## 3. Technical Requirements & Stack

- **WebGL Library:** Three.js or OGL (lightweight option)
- **Animation/Physics:** GSAP (or custom lerp math for smooth momentum)
- **Shaders:** Custom Vertex and Fragment GLSL shaders per plane

---

## 4. Key Mathematical Mechanics

### A. Virtual Scroll & Velocity (Inertia)
On mouse drag, touch swipe, or wheel scroll:
$$\vec{V}_{target} = \text{deltaInput} \times \text{sensitivity}$$
$$\vec{V}_{current} = \text{lerp}(\vec{V}_{current}, \vec{V}_{target}, \text{ease})$$
$$\vec{S} = \vec{S} + \vec{V}_{current}$$

### B. Infinite Wrapping Logic
For each mesh item $i$ with base grid offset $(O_{x,i}, O_{y,i})$:
$$X_{raw} = O_{x,i} + S_x$$
$$Y_{raw} = O_{y,i} + S_y$$

To keep mesh $(X, Y)$ within bounding box $[-W_{total}/2, W_{total}/2]$ and $[-H_{total}/2, H_{total}/2]$:
$$X_{wrapped} = \left( (X_{raw} + \frac{W_{total}}{2}) \pmod{W_{total}} \right) - \frac{W_{total}}{2}$$
$$Y_{wrapped} = \left( (Y_{raw} + \frac{H_{total}}{2}) \pmod{H_{total}} \right) - \frac{H_{total}}{2}$$

*Note: Update texture index dynamically whenever an element wraps around its boundary.*

---

## 5. Shader Specifications

### A. Vertex Shader: Momentum Bending / Lens Distortion
Distort plane vertices backward or along a wave curve based on scroll velocity magnitude to give an organic, physical feel.

```glsl
uniform vec2 uVelocity;
uniform float uDistortionStrength;
varying vec2 vUv;

void main() {
  vUv = uv;
  vec3 pos = position;

  // Bend z-axis based on velocity and distance from center
  float distanceToCenter = length(pos.xy);
  float bend = sin(position.x * 2.0) * uVelocity.x + cos(position.y * 2.0) * uVelocity.y;
  
  pos.z -= bend * uDistortionStrength;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}