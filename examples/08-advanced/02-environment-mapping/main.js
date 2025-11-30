    import { GUI } from 'dat';

    import {
        Camera,
        Model,
    } from 'engine/core/core.js';

    import { quat } from 'glm';

    import { ImageLoader } from 'engine/loaders/ImageLoader.js';
    import { GLTFLoader } from 'engine/loaders/GLTFLoader.js';

    import { OrbitController } from 'engine/controllers/OrbitController.js';
    import { EntityMovementController } from 'engine/controllers/EntityMovementController.js';
    import { GravityController } from 'engine/controllers/GravityController.js';

    import { ResizeSystem } from 'engine/systems/ResizeSystem.js';
    import { UpdateSystem } from 'engine/systems/UpdateSystem.js';

    import { Renderer } from './Renderer.js';

    const canvas = document.querySelector('canvas');
    const renderer = new Renderer(canvas);
    await renderer.initialize();

    const loader = new GLTFLoader();
    const modelUrls = [
        new URL('../../../models/scene/scene.gltf', import.meta.url),
    ];

    await Promise.all(modelUrls.map(url => loader.load(url)));
    const scene = loader.loadScene();
    const camera = loader.loadNode('Camera');
    const model = loader.loadNode('Sphere.005');
    camera.addComponent(new OrbitController(camera, model, canvas));
    camera.addComponent(new EntityMovementController(model));

    const material = model.getComponentOfType(Model).primitives[0].material;
    material.reflectance = 1;
    material.transmittance = 0;
    material.ior = 1;
    material.effect = 0;

    const model1 = loader.loadNode('Sphere.001');
    const model2 = loader.loadNode('Sphere.002');
    const model3 = loader.loadNode('Sphere.003');
    const model4 = loader.loadNode('Sphere.004');

    const planets = [model1, model2, model3, model4];
    planets.forEach((planet) => {
        const material = planet.getComponentOfType(Model).primitives[0].material;
        material.reflectance = 0;
        material.transmittance = 0;
        material.ior = 0;
        material.effect = 0;
    });

    const imageLoader = new ImageLoader();
    const environmentImages = await Promise.all([
        'px.png',
        'nx.png',
        'py.png',
        'ny.png',
        'pz.png',
        'nz.png',
    ].map(url => imageLoader.load(url)));

    renderer.setEnvironment(environmentImages);

    const gravity = new GravityController(model /* astronaut */, planets, {
        gravityConstant: 5,
    });
        

    function update(t, dt) {
        gravity.update(dt);

        for (const entity of scene) {
            for (const component of entity.components) {
                component.update?.(t, dt);
            }
        }
    }

    function render() {
        renderer.render(scene, camera);
    }

    function resize({ displaySize: { width, height }}) {
        camera.getComponentOfType(Camera).aspect = width / height;
    }

    new ResizeSystem({ canvas, resize }).start();
    new UpdateSystem({ update, render }).start();