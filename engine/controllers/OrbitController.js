import { quat, vec3 } from 'glm';
import { Transform } from '../core/Transform.js';

export class OrbitController {

    constructor(entity, target, domElement, {
        rotation = [0, 0, 0, 1],
        distance = 4,
        moveSensitivity = 0.004,
        zoomSensitivity = 0.002,
    } = {}) {
        this.entity = entity;   // camera
        this.target = target;   // the object to follow
        this.domElement = domElement;

        this.rotation = quat.fromValues(...rotation);
        this.distance = distance;

        this.moveSensitivity = moveSensitivity;
        this.zoomSensitivity = zoomSensitivity;

        this.initHandlers();
    }

    initHandlers() {
        this.pointerdownHandler = this.pointerdownHandler.bind(this);
        this.pointerupHandler = this.pointerupHandler.bind(this);
        this.pointermoveHandler = this.pointermoveHandler.bind(this);
        this.wheelHandler = this.wheelHandler.bind(this);

        this.domElement.addEventListener('pointerdown', this.pointerdownHandler);
        this.domElement.addEventListener('wheel', this.wheelHandler);
    }

    pointerdownHandler(e) {
        this.domElement.setPointerCapture(e.pointerId);
        this.domElement.requestPointerLock();
        this.domElement.removeEventListener('pointerdown', this.pointerdownHandler);
        this.domElement.addEventListener('pointerup', this.pointerupHandler);
        this.domElement.addEventListener('pointermove', this.pointermoveHandler);
    }

    pointerupHandler(e) {
        this.domElement.releasePointerCapture(e.pointerId);
        this.domElement.ownerDocument.exitPointerLock();
        this.domElement.addEventListener('pointerdown', this.pointerdownHandler);
        this.domElement.removeEventListener('pointerup', this.pointerupHandler);
        this.domElement.removeEventListener('pointermove', this.pointermoveHandler);
    }

    pointermoveHandler(e) {
        const dx = e.movementX;
        const dy = e.movementY;

        quat.rotateX(this.rotation, this.rotation, -dy * this.moveSensitivity);
        quat.rotateY(this.rotation, this.rotation, -dx * this.moveSensitivity);
        quat.normalize(this.rotation, this.rotation);
    }

    wheelHandler(e) {
        this.distance *= Math.exp(this.zoomSensitivity * e.deltaY);
    }

    update() {
        const camTransform = this.entity.getComponentOfType(Transform);
        const targetTransform = this.target.getComponentOfType(Transform);

        if (!camTransform || !targetTransform) return;

        // Camera rotation
        quat.copy(camTransform.rotation, this.rotation);

        // Compute camera position: rotated offset plus target position
        const offset = vec3.fromValues(0, 0, this.distance);
        vec3.transformQuat(offset, offset, this.rotation);  // rotate offset
        vec3.add(camTransform.translation, targetTransform.translation, offset); // follow target
    }
}
