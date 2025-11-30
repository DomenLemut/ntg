import { vec3 } from 'glm';
import { Transform } from '../core/Transform.js';

export class EntityMovementController {
    constructor(entity, {
        speed = 1,        // units per second
    } = {}) {
        this.entity = entity;
        this.speed = speed;

        this.keys = {};
        this.initHandlers();
    }

    initHandlers() {
        window.addEventListener('keydown', (e) => {
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
                this.keys[e.code] = true;
            }
        });

        window.addEventListener('keyup', (e) => {
            if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)) {
                this.keys[e.code] = false;
            }
        });
    }

    update() {
        const dt = 0.01;
        const transform = this.entity.getComponentOfType(Transform);
        if (!transform) return;

        // Build movement vector
        let moveX = 0;
        let moveZ = 0;

        if (this.keys['ArrowUp'] || this.keys['KeyW']) moveZ -= 1;
        if (this.keys['ArrowDown'] || this.keys['KeyS']) moveZ += 1;
        if (this.keys['ArrowLeft'] || this.keys['KeyA']) moveX -= 1;
        if (this.keys['ArrowRight'] || this.keys['KeyD']) moveX += 1;

        // Only move if there is input
        if (moveX !== 0 || moveZ !== 0) {
            // Normalize manually to prevent diagonal speed boost
            const len = Math.sqrt(moveX*moveX + moveZ*moveZ);
            moveX /= len;
            moveZ /= len;

            // Scale by speed and delta time
            const deltaMoveX = moveX * this.speed * dt;
            const deltaMoveZ = moveZ * this.speed * dt;

            transform.translation[0] += deltaMoveX;
            transform.translation[2] += deltaMoveZ;
        }
    }
}
