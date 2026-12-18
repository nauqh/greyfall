# The band: covering the captain

Read 2026-12-18.

- [Diablo IV: Vessel of Hatred, New Mercenaries](https://diablo4.blizzard.com/en-us/vessel-of-hatred)
  gives recruits distinct combat abilities and progression. Greyfall already
  gives each person a job. Keep their time with the captain tied to their own
  story rather than introducing a second levelling track.
- [Path of Exile: Minion Gems](https://www.pathofexile.com/forum/view-thread/2623295)
  distinguishes defensive targeting near the player from aggressive pursuit.
  Its Deathmark example overrides both until the target is gone. Use that
  distinction for Follow and Attack: protect the captain by default and
  honour an explicit target even if a different foe is nearer.

In [band.ts](../../packages/engine/src/band.ts), Corwin should leave a fight
at the edge of the guard radius to intercept a closer threat to the captain.
Wren should take an available shot before walking. The Sister mends instead
of attacking. Show only useful orders beside each person's health, using
the existing blue idle sheets and portrait crops from character creation.
