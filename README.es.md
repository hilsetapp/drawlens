# Drawlens

Un inspector sencillo para escenas Three.js que funciona en la misma página. La demo incluye una escena interactiva, selección de objetos, edición de materiales estándar, controles de uniforms y contadores del renderizador.

**[Abrir demo](https://hilsetapp.github.io/drawlens/) · [Repositorio en GitHub](https://github.com/hilsetapp/drawlens)**

![Inspector de escena Drawlens](assets/drawlens-desktop.png)

**[English](README.md) · [Русский](README.ru.md) · [简体中文](README.zh-CN.md)**

## Probarlo

```sh
npm install
npm run dev
```

Abre la dirección local de Vite. Arrastra en la vista para orbitar, usa la rueda para acercar o alejar y haz clic en una malla o selecciónala en la jerarquía. Usa **Import model** o arrastra archivos a la vista para añadir modelos `.glb`, `.gltf` u `.obj`; con OBJ, selecciona también su `.mtl` y las texturas vinculadas. Para glTF puedes incluir sus archivos auxiliares `.bin` y texturas. Las mallas importadas aparecen en la jerarquía y se pueden inspeccionar. En la pestaña **Material** puedes cargar y guardar presets JSON de Drawlens. Los materiales OBJ/MTL importados permiten editar el color y el brillo Phong; los materiales estándar también exponen rugosidad y metalizado. **Cost view** colorea los objetos según su número de triángulos. La pestaña GPU muestra contadores de `WebGLRenderer.info` para todo el renderizador; no mide tiempos de GPU.

## Añadir el HUD a una página Three.js

```sh
npm run build
```

La compilación genera `dist/drawlens.iife.js`. Sírvelo desde tu aplicación y cárgalo después de crear el renderizador, la escena y la cámara:

```html
<script src="/vendor/drawlens.iife.js"></script>
<script>
  const drawlens = window.Drawlens.attach({ renderer, scene, camera });
  // Al desmontar la página: drawlens.dispose();
</script>
```

El HUD vive en un Shadow DOM cerrado para aislar sus estilos. Lee `renderer.info`, permite seleccionar mallas y editar color/roughness/metalness de `MeshStandardMaterial`, además de uniforms numéricos o de color de `ShaderMaterial`. El mapa de geometría usa el recuento de triángulos, no una medición de carga GPU. No intercepta llamadas WebGL ni captura fotogramas.

## Alcance

Es un prototipo inicial para Three.js/WebGL. Todavía no admite Babylon.js, PixiJS, WebGPU, extensiones del navegador, otras páginas sin añadir el script, edición de texturas ni perfilado del tiempo de GPU. La demo y el HUD funcionan en la página actual; el proyecto no incluye servidor ni telemetría.

## Desarrollo

```sh
npm run check   # TypeScript y compilaciones de la demo y el HUD
npm run build
```

Licencia MIT. Consulta [LICENSE](LICENSE).
