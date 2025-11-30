import { vec3, quat, mat3 } from 'glm';
import { Transform } from '../core/Transform.js';

export class GravityController {
    constructor(astronaut, planets, {
        gravityConstant = 0.7,
        maxAcceleration = 100,
        maxVelocity = 50,

        // rotation physics
        rotationalStiffness = 4.0,   // how strongly it tries to align
        rotationalDamping = 1.5,     // prevents jitter / overshoot
    } = {}) {

        this.astronaut = astronaut;
        this.planets = planets;

        this.G = gravityConstant;

        this.velocity = vec3.create();
        this.angularVelocity = vec3.create();  // <-- NEW

        this.maxAcceleration = maxAcceleration;
        this.maxVelocity = maxVelocity;

        this.acc = vec3.create();
        this.dir = vec3.create();
        this.temp = vec3.create();

        this.rotationalStiffness = rotationalStiffness;
        this.rotationalDamping = rotationalDamping;
    }

    update(dt) {
        const astro = this.astronaut.getComponentOfType(Transform);
        if (!astro) return;

        const pos = astro.translation;
        const rot = astro.rotation;

        // --------------------------------------------------------------------
        // 1. Gravity → linear acceleration
        // --------------------------------------------------------------------
        vec3.set(this.acc, 0, 0, 0);

        for (const planet of this.planets) {
            const p = planet.getComponentOfType(Transform);
            if (!p) continue;

            const planetPos = p.translation;

            vec3.sub(this.dir, planetPos, pos);
            const distSq = vec3.squaredLength(this.dir);
            if (distSq < 1e-10) continue;

            const dist = Math.sqrt(distSq);
            vec3.scale(this.temp, this.dir, 1 / dist);

            const force = this.G / distSq;
            vec3.scaleAndAdd(this.acc, this.acc, this.temp, force);
        }

        // clamp acceleration
        const aMag = vec3.length(this.acc);
        if (aMag > this.maxAcceleration)
            vec3.scale(this.acc, this.acc, this.maxAcceleration / aMag);

        // integrate linear velocity
        vec3.scaleAndAdd(this.velocity, this.velocity, this.acc, dt);

        // speed limit
        const speed = vec3.length(this.velocity);
        if (speed > this.maxVelocity)
            vec3.scale(this.velocity, this.velocity, this.maxVelocity / speed);

        // integrate position
        vec3.scaleAndAdd(pos, pos, this.velocity, dt);

        // --------------------------------------------------------------------
        // 2. Natural rotation via angular velocity
        // --------------------------------------------------------------------
        if (speed > 0.0001) {

            // target forward direction
            const forward = vec3.create();
            vec3.normalize(forward, this.velocity);

            // current forward vector (assuming model faces +Z)
            const currentForward = vec3.fromValues(0, 0, 1);
            vec3.transformQuat(currentForward, currentForward, rot);

            // rotation axis = cross product
            const axis = vec3.create();
            vec3.cross(axis, currentForward, forward);

            const dot = Math.min(1, Math.max(-1, vec3.dot(currentForward, forward)));
            let angle = Math.acos(dot);

            if (angle > 0.00001) {
                vec3.normalize(axis, axis);

                // spring torque → natural physical rotation
                const torque = vec3.create();
                vec3.scale(torque, axis, angle * this.rotationalStiffness);

                // damping
                const damp = vec3.create();
                vec3.scale(damp, this.angularVelocity, this.rotationalDamping);
                vec3.sub(torque, torque, damp);

                // integrate angular velocity
                vec3.scaleAndAdd(this.angularVelocity, this.angularVelocity, torque, dt);
            }
        }

        // integrate rotation using angular velocity (very realistic)
        const ang = vec3.length(this.angularVelocity);
        if (ang > 0.000001) {
            const axis = vec3.create();
            vec3.scale(axis, this.angularVelocity, 1 / ang);
            const delta = quat.create();
            quat.setAxisAngle(delta, axis, ang * dt);
            quat.normalize(delta, delta);
            quat.multiply(rot, delta, rot);
            quat.normalize(rot, rot);
        }
    }
}
