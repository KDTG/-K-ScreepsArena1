import { getObjectsByPrototype, getTicks, getRange } from 'game/utils';
import { Flag, Creep, StructureContainer, StructureTower } from 'game/prototypes';
import { ERR_NOT_IN_RANGE, RESOURCE_ENERGY } from 'game/constants';
import { ATTACK, HEAL, RANGED_ATTACK, CARRY } from 'game';

var WORKER = [WORK, CARRY, MOVE]; // 200 energy
var FIGHTER = [ATTACK, ATTACK, MOVE, MOVE];
var RANGED = [RANGED_ATTACK, MOVE];
var HEALER = [HEAL, MOVE];

export function loop() {

    var creeps = getObjectsByPrototype(Creep);
    var flags = getObjectsByPrototype(Flag);
    creeps[0].moveTo(flags[0]);
    var myCreep = getObjectsByPrototype(Creep).find(creep => creep.my);
    var enemyCreep = getObjectsByPrototype(Creep).find(creep => !creep.my);
    if (myCreep.attack(enemyCreep) == ERR_NOT_IN_RANGE) {
        myCreep.moveTo(enemyCreep);
    }


    var spawn = getObjectsByPrototype(StructureSpawn)[0];
    var source = getObjectsByPrototype(Source)[0];

    // creep lists based on body parts
    var myCreeps = getObjectsByPrototype(Creep).filter((creep) => creep.my);
    var workers = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "work"),
    );
    var fighters = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "attack"),
    );
    var ranged = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "ranged_attack"),
    );
    var healers = myCreeps.filter((creep) =>
        creep.body.some((part) => part.type === "heal"),
    );

    // other entity lists
    var enemies = getObjectsByPrototype(Creep).filter((creep) => !creep.my);
    var damaged = myCreeps.filter((i) => i.hits < i.hitsMax);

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
    for (var w of workers) {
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
    for (var f of fighters) {
        if (enemies.length > 0) {
            const target = findInRange(f, enemies, 25)[0];
            if (f.attack(target) === ERR_NOT_IN_RANGE) {
                f.moveTo(target);
            }
        }
    }
    for (var r of ranged) {
        if (enemies.length > 0) {
            const target = findInRange(r, enemies, 25)[0];
            if (r.rangedAttack(target) === ERR_NOT_IN_RANGE) {
                r.moveTo(target);
            }
        }
    }
    for (var h of healers) {
        if (damaged.length > 0) {
            const target = findInRange(h, damaged, 25)[0];
            if (h.heal(target) === ERR_NOT_IN_RANGE) {
                h.moveTo(target);
            }
        }
    }
}