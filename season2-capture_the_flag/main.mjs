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

import { Creep, Source, StructureSpawn, Flag } from "game/prototypes";
import { findInRange, getObjectsByPrototype } from "game/utils";

const Worker = [WORK, CARRY, MOVE];
const Fighter = [ATTACK, MOVE, MOVE];
const Ranged = [RANGED_ATTACK, MOVE];
const Healer = [HEAL, MOVE];

export function loop() {
    const creeps = getObjectsByPrototype(Creep);
    const flags = getObjectsByPrototype(Flag);
    const spawn = getObjectsByPrototype(StructureSpawn)[0];
    const source = getObjectsByPrototype(Source)[0];

    const myCreeps = creeps.filter(c => c.my);
    const enemies = creeps.filter(c => !c.my);

    const workers = myCreeps.filter(c =>
        c.body.some(p => p.type === WORK)
    );
    const fighters = myCreeps.filter(c =>
        c.body.some(p => p.type === ATTACK)
    );
    const ranged = myCreeps.filter(c =>
        c.body.some(p => p.type === RANGED_ATTACK)
    );
    const healers = myCreeps.filter(c =>
        c.body.some(p => p.type === HEAL)
    );

    const damaged = myCreeps.filter(c => c.hits < c.hitsMax);

    // @ts-ignore
    function getTarget(creep) {
        if (enemies.length === 0) return null;
        const inRange = findInRange(creep, enemies, 25);
        return inRange[0] || enemies[0];
    }

    if (spawn && !spawn.spawning) {
        const energy = spawn.store ? spawn.store[RESOURCE_ENERGY] : 0;

        if (workers.length < 3 && energy >= 200) {
            spawn.spawnCreep(Worker);
        } else if (fighters.length < 2 && energy >= 260) {
            spawn.spawnCreep(Fighter);
        } else if (ranged.length < 4 && energy >= 200) {
            spawn.spawnCreep(Ranged);
        } else if (healers.length < 2 && energy >= 300) {
            spawn.spawnCreep(Healer);
        } else if (workers.length < 5 && energy >= 200) {
            spawn.spawnCreep(Worker);
        } else if (energy >= 260) {
            spawn.spawnCreep(Fighter);
        }
    }

    for (const w of workers) {
        if (w.store) {
            if (w.harvest(source) === ERR_NOT_IN_RANGE) {
                w.moveTo(source);
            }
        } else if (w.store) {
            if (w.transfer(spawn, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
                w.moveTo(spawn);
            }
        }
    }

    for (const f of fighters) {
        const target = getTarget(f);
        if (!target) continue;

        if (f.attack(target) === ERR_NOT_IN_RANGE) {
            f.moveTo(target);
        }
    }

    for (const r of ranged) {
        const target = getTarget(r);
        if (!target) continue;

        if (r.rangedAttack(target) === ERR_NOT_IN_RANGE) {
            r.moveTo(target);
        }
    }

    for (const h of healers) {
        if (damaged.length > 0) {
            const healTarget = damaged.reduce((a, b) =>
                (a.hitsMax - a.hits) > (b.hitsMax - b.hits) ? a : b
            );
            if (h.heal(healTarget) === ERR_NOT_IN_RANGE) {
                h.moveTo(healTarget);
            }
        } else {
            // follow closest fighter or ranged creep
            const buddies = fighters.concat(ranged);
            if (buddies.length > 0) {
                const buddy = findInRange(h, buddies, 50)[0] || buddies[0];
                h.moveTo(buddy);
            }
        }
    }

    if (creeps[0] && flags[0]) {
        creeps[0].moveTo(flags[0]);
    }
}
