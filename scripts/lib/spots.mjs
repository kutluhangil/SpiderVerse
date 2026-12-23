// Where looks.mjs stands in each city: [x, z, yaw], the yaw the way the
// player faces (0 looks along +z). `street` is open road with fronts
// beside it; `water` is the bank, looking out over the river. They were
// picked by eye from open places near each summit, and looks.mjs checks
// before a picture that nothing stands between the camera and the player.
const turn = Math.PI
export const STREET = -19.2
export const spots = {
  manhattan:{street:[-41.15,-37.7,turn],water:[115.9,1319.3,0]},
  sunset:{street:[80,406,turn/2],water:[94,-126,2.749]},
  istanbul:{street:[42,210,5.236]},
  tokyo:{street:[-112,210,4.974]},
  paris:{street:[-420,126,.524],water:[84.5,-181.3,1.178]},
  rotterdam:{street:[140,14,3.665],water:[8.7,99.6,0]},
  amsterdam:{street:[38,-111.7,5.498],water:[-217,-148.8,.393]},
  frankfurt:{street:[280,-210,3.403],water:[-308.5,367.7,4.32]},
  berlin:{street:[252,98,.785],water:[-93.8,-531.8,2.749]},
  chicago:{street:[140,-70,4.712],water:[-169.7,-169.7,1.178]},
  hongkong:{street:[-70,-238,5.236],water:[219.2,-19.2,.393]},
  dubai:{street:[-224,-252,2.618],water:[-1333,-357.2,0]},
  london:{street:[140,28,1.047],water:[-657.5,-57.5,3.927]}
}
