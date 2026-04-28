import {
    ATTACK,
    CARRY,
    ERR_NOT_IN_RANGE,
    HEAL,
    MOVE,
    RANGED_ATTACK,
    RESOURCE_ENERGY,
    WORK,
} from "game/constants";
import { Creep, Source, StructureSpawn } from "game/prototypes";
import { findInRange, getObjectsByPrototype } from "game/utils";

// unit definitions
const WORKER = [WORK, CARRY, MOVE]; // 200 energy
const FIGHTER = [ATTACK, ATTACK, MOVE, MOVE]; // 260 energy
const RANGED = [RANGED_ATTACK, MOVE]; // 200 energy
const HEALER = [HEAL, MOVE]; // 300 energy

export function loop() {
    // game board objects
    const spawn = getObjectsByPrototype(StructureSpawn)[0];
    const source = getObjectsByPrototype(Source)[0];

    // creep lists based on body parts
    const myCreeps = getObjectsByPrototype(Creep).filter((creep) => creep.my);
    const workers = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "work"),
    );
    const fighters = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "attack"),
    );
    const ranged = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "ranged_attack"),
    );
    const healers = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "heal"),
    );

    // other entity lists
    const enemies = getObjectsByPrototype(Creep).filter((creep) => !creep.my);
    const damaged = myCreeps.filter((i) => i.hits < i.hitsMax);

    // build orders
    if (!spawn.spawning) {
        if (workers.length < 3) {
            if (spawn.store[RESOURCE_ENERGY] >= 200) {
                spawn.spawnCreep(WORKER);
            }
        } else if (fighters.length < 2) {
            if (spawn.store[RESOURCE_ENERGY] >= 260) {
                spawn.spawnCreep(FIGHTER);
            }
        } else if (ranged.length < 4) {
            if (spawn.store[RESOURCE_ENERGY] >= 200) {
                spawn.spawnCreep(RANGED);
            }
        } else if (healers.length < 2) {
            if (spawn.store[RESOURCE_ENERGY] >= 300) {
                spawn.spawnCreep(HEALER);
            }
        } else if (workers.length < 5) {
            // add two extra workers if army ready
            if (spawn.store[RESOURCE_ENERGY] >= 200) {
                spawn.spawnCreep(WORKER);
            }
        } else {
            // churn out fighters if all quotas met
            if (spawn.store[RESOURCE_ENERGY] >= 260) {
                spawn.spawnCreep(FIGHTER);
            }
        }
    }

    // move orders
    for (const w of workers) {
        if (w.store.getFreeCapacity(RESOURCE_ENERGY)) {
            if (w.harvest(source) === ERR_NOT_IN_RANGE) {
                w.moveTo(source);
            }
        } else {
            if (w.transfer(spawn, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                w.moveTo(spawn);
            }
        }
    }
    for (const f of fighters) {
        if (enemies.length > 0) {
            const target = findInRange(f, enemies, 25)[0];
            if (f.attack(target) === ERR_NOT_IN_RANGE) {
                f.moveTo(target);
            }
        }
    }
    for (const r of ranged) {
        if (enemies.length > 0) {
            const target = findInRange(r, enemies, 25)[0];
            if (r.rangedAttack(target) === ERR_NOT_IN_RANGE) {
                r.moveTo(target);
            }
        }
    }
    for (const h of healers) {
        if (damaged.length > 0) {
            const target = findInRange(h, damaged, 25)[0];
            if (h.heal(target) === ERR_NOT_IN_RANGE) {
                h.moveTo(target);
            }
        }
    }
}