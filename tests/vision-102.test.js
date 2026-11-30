"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const CareerSave = require("../career-save-102");
const Match = require("../match-engine-99-specials");

function storage() {
  const records = new Map();
  return {
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value)
  };
}

function career() {
  return {
    version: 1, club: "barcelona", season: 2026, round: 0, budget: 1_000_000,
    history: [], news: [], rosters: {barcelona: [{id: "a"}]}
  };
}

test("career reload and a stale tab preserve the latest save", () => {
  const disk = storage();
  const validate = () => true;
  const firstTab = CareerSave.load(disk, validate);
  const secondTab = CareerSave.load(disk, validate);
  const team = career();

  const firstWrite = CareerSave.save(disk, team, firstTab.revision);
  assert.equal(firstWrite.ok, true);
  team.round = 1;
  assert.equal(CareerSave.save(disk, team, firstWrite.revision).ok, true);
  assert.equal(CareerSave.save(disk, career(), secondTab.revision).ok, false);
  assert.deepEqual(CareerSave.load(disk, validate).game, team);
});

test("recovering a damaged career does not rotate the damaged save into the backup", () => {
  const disk = storage();
  const team = career();
  const backup = JSON.stringify(team);
  disk.setItem(CareerSave.KEY, JSON.stringify({...team, round: 12}));
  disk.setItem(CareerSave.BACKUP_KEY, backup);
  const validate = game => game.round < 5;
  const recovered = CareerSave.load(disk, validate);

  assert.deepEqual(recovered.game, team);
  assert.equal(recovered.revision.valid, false);
  assert.equal(CareerSave.save(disk, {...team, round: 1}, recovered.revision).ok, true);
  assert.equal(disk.getItem(CareerSave.BACKUP_KEY), backup);
});

function match() {
  const side = prefix => ({
    players: Match.SHAPE.map(([pos], i) => ({id: prefix + i, name: prefix + i, pos, overall: 80}))
  });
  return Match.create({home: side("home"), away: side("away"), seed: 27});
}

test("a direct restart keeps the same pass legal when open play would be offside", () => {
  for (const direct of [false, true]) {
    const game = match();
    const passer = game.players[9];
    const receiver = game.players[8];
    game.phase = "playing";
    Object.assign(passer, {x: 22, z: 0, cooldown: 0});
    Object.assign(receiver, {x: 30, z: 0, cooldown: 0});
    for (const player of game.players) {
      if (player.team === 1) Object.assign(player, {x: player.index === 0 ? 49 : 26, z: 20});
      else if (player !== passer && player !== receiver) Object.assign(player, {x: -45, z: 30});
    }
    Object.assign(game.ball, {x: passer.x, z: passer.z, owner: 9});
    if (direct) game.directDelivery = {x: passer.x, z: passer.z};

    assert.ok(Match.action(game, "pass", {x: 1}));
    assert.equal(game.passTarget, 8);
    assert.equal(game.offsideTarget, direct ? null : 8);
    assert.equal(game.directDelivery, null);
  }
});

test("live match summary rounds possession to 100% and pass accuracy uses completed passes", () => {
  const game = match();
  assert.deepEqual(Match.summary(game).map(team => team.possession), [0, 0]);
  Object.assign(game.stats[0], {possession: 13, passes: 8, completed: 6});
  Object.assign(game.stats[1], {possession: 27, passes: 3, completed: 1});
  assert.deepEqual(Match.summary(game).map(team => team.possession), [33, 67]);
  assert.deepEqual(Match.summary(game).map(team => team.accuracy), [75, 33]);
});
