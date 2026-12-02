# Drawlens

A small Three.js scene inspector that stays on the page you're working on. The demo has a live scene, a selectable object list, editable standard-material properties, shader uniform controls, and renderer counters.

**[Open the live demo](https://hilsetapp.github.io/drawlens/) · [GitHub repository](https://github.com/hilsetapp/drawlens)**

![Drawlens scene inspector](assets/drawlens-desktop.png)

**[Русский](README.ru.md) · [Español](README.es.md) · [简体中文](README.zh-CN.md)**

## Try it

```sh
npm install
npm run dev
```

The demo runs at the local Vite address. Drag in the viewport to orbit, scroll to zoom, click a mesh or choose it in the hierarchy, then edit its material. Use **Import model** or drop files onto the viewport to add `.glb`, `.gltf` or `.obj` models; for OBJ, include its `.mtl` and any linked texture files in the same selection. glTF sidecar files such as `.bin` and textures can be selected alongside the `.gltf`. Imported meshes join the hierarchy and can be inspected like the built-in scene. In the **Material** tab, load or save portable Drawlens JSON presets. You can edit colors on imported OBJ/MTL materials, adjust Phong shininess, and tune standard-material roughness and metalness. The **Cost view** colors meshes by triangle count. The GPU tab reports `WebGLRenderer.info` counters; these are renderer-wide counts, not GPU timings.

## Add the compact HUD to a Three.js page

Build the standalone browser script:

```sh
npm run build
```

This writes `dist/drawlens.iife.js`. Serve that file from your app (or a static host), and add it after your renderer, scene and camera exist:

```html
<script src="/vendor/drawlens.iife.js"></script>
<script>
  const drawlens = window.Drawlens.attach({ renderer, scene, camera });
  // Later, when the page is being torn down:
  // drawlens.dispose();
</script>
```

The HUD mounts in a closed Shadow DOM so its styles do not leak into the host page. It reads `renderer.info`, lets you select meshes from the canvas or a list, and edits `MeshStandardMaterial` color/roughness/metalness plus numeric or color uniforms on `ShaderMaterial`. The geometry heatmap is based on triangle count, not measured GPU load. The tool does not patch WebGL calls or capture frames.

An example host page is in [`examples/host.html`](examples/host.html); run `npm run build` first, then open it from the Vite server.

![Compact HUD on a separate Three.js host page](assets/drawlens-embed.png)

## Scope

This is an early Three.js/WebGL prototype. It does not currently support Babylon.js, PixiJS, WebGPU, browser extensions, arbitrary websites without adding the script, texture editing, or GPU-time profiling. The demo and HUD run in the current page; there is no service or telemetry endpoint in this project.

## Development

```sh
npm run check   # TypeScript and production builds (demo and standalone HUD)
npx playwright install chromium  # once, for browser tests
npm run test:e2e                # demo controls, mobile layout and embed smoke test
npm run build
```

MIT licensed. See [LICENSE](LICENSE).
