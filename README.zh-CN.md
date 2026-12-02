# Drawlens

一个运行在当前页面中的轻量 Three.js 场景检查器。演示包含交互场景、对象选择、标准材质编辑、着色器 uniform 控件以及渲染器计数。

**[打开在线演示](https://hilsetapp.github.io/drawlens/) · [GitHub 仓库](https://github.com/hilsetapp/drawlens)**

![Drawlens 场景检查器](assets/drawlens-desktop.png)

**[English](README.md) · [Русский](README.ru.md) · [Español](README.es.md)**

## 运行

```sh
npm install
npm run dev
```

打开 Vite 提供的本地地址。拖动视口可旋转场景，滚轮可缩放；点击网格或在层级列表中选择对象，然后编辑材质。点击 **Import model** 或将文件拖入视口，即可添加 `.glb`、`.gltf` 或 `.obj` 模型；OBJ 需同时选择 `.mtl` 和相关纹理，glTF 可同时选择 `.bin` 等依赖文件。导入的网格会显示在层级列表中并可检查。在 **Material** 标签中，可载入或保存 Drawlens JSON 材质预设。导入的 OBJ/MTL 材质可编辑颜色和 Phong 光泽度；标准材质还支持粗糙度和金属度。**Cost view** 按三角形数量给网格着色。GPU 标签显示 `WebGLRenderer.info` 的渲染器级计数，并非 GPU 耗时。

## 将 HUD 添加到 Three.js 页面

```sh
npm run build
```

构建会生成 `dist/drawlens.iife.js`。将文件放到你的站点中，并在创建 renderer、scene 和 camera 后加载：

```html
<script src="/vendor/drawlens.iife.js"></script>
<script>
  const drawlens = window.Drawlens.attach({ renderer, scene, camera });
  // 页面卸载时调用：drawlens.dispose();
</script>
```

HUD 使用封闭的 Shadow DOM，避免影响宿主页面样式。它读取 `renderer.info`，支持从画布或列表选择网格，并编辑 `MeshStandardMaterial` 的颜色、粗糙度和金属度，以及 `ShaderMaterial` 的数值或颜色 uniform。几何热图按三角形数量着色，不代表 GPU 实测负载。此工具不会拦截 WebGL 调用，也不会捕获帧。

## 当前范围

这是一个早期 Three.js/WebGL 原型。目前不支持 Babylon.js、PixiJS、WebGPU、浏览器扩展、未接入脚本的任意网站、纹理编辑或 GPU 时间分析。演示和 HUD 均在当前页面运行；项目没有服务器或遥测接口。

## 开发

```sh
npm run check   # TypeScript 检查及演示/HUD 生产构建
npm run build
```

采用 MIT 许可证，见 [LICENSE](LICENSE)。
