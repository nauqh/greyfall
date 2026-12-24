import { SKILLS, type Skill } from "@greyfall/engine";

/** The blade's two sheets, four frames each: the falling cut and the rising one. */
export type Blade = "attack" | "attack2";
/** Seconds in, sheet, frame, turned about. */
export type Pose = [number, Blade, number, boolean?];

/** The skills, strung from the poses the blade's sheets draw. The lunge glides
 *  with the blade low behind and cuts up; the whirl is the falling arc before and the rising one behind, a whole ring;
 *  the skybreaker leaps, blade overhead, and comes down on it; the ember wave is the rising cut, its fire flung off it. */
export const POSES: Record<"lunge" | "whirl" | "skybreaker" | "emberwave", Pose[]> = {
  lunge: [[0, "attack2", 0], [0.12, "attack2", 1], [SKILLS.lunge.hit, "attack2", 2], [SKILLS.lunge.hit + 0.1, "attack2", 3]],
  whirl: [
    [0, "attack", 0], [0.1, "attack", 1], [SKILLS.whirl.hit, "attack", 2],
    [SKILLS.whirl.hit + 0.12, "attack2", 2, true], [SKILLS.whirl.hit + 0.22, "attack2", 3, true], [SKILLS.whirl.hit + 0.34, "attack2", 3],
  ],
  skybreaker: [[0, "attack2", 1], [0.12, "attack", 0], [0.26, "attack", 1], [SKILLS.skybreaker.hit, "attack", 2], [SKILLS.skybreaker.hit + 0.12, "attack", 3]],
  emberwave: [[0, "attack2", 0], [0.14, "attack2", 1], [SKILLS.emberwave.hit, "attack2", 2], [SKILLS.emberwave.hit + 0.12, "attack2", 3]],
};

/** Seconds in, when a skill has struck its last pose and the next act may cut in. */
export const spent = (skill: Exclude<Skill, "lastEmber">): number => (skill in POSES ? POSES[skill as keyof typeof POSES].at(-1)![0] + 0.06 : SKILLS[skill].hit + 0.12);

/** Seconds in, when the Cinder Storm's cut `i` lands, the last on its `hit`. */
export const stormCut = (i: number): number => SKILLS.cinderStorm.hit - (SKILLS.cinderStorm.cuts - 1 - i) * 0.14;

/** L held on out of a cut, a skill or another charge: the blade drawn from its follow-through round and overhead. */
export const RAISE: Pose[] = [[0, "attack", 3], [0.08, "attack2", 0], [0.17, "attack2", 1], [0.25, "attack", 0], [0.33, "attack", 1]];
/** Seconds of its follow-through a skill or a charge gives up to that. */
export const RUN_ON = 0.15;
