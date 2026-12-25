extends Node
## Writes the start values of the plan (section 6) to data/attacks/. Run once; tune the .tres files afterwards.
## id: clip, swing_s, contact_s, end_s, windup, swing, hitstop, recovery, N·s, reach, arc
const T := {
	"jab": ["Punch_Jab", 0.10, 0.20, 0.87, 6, 3, 4, 9, 15.0, 0.9, 50.0],
	"cross": ["Punch_Cross", 0.13, 0.30, 0.95, 8, 3, 5, 12, 30.0, 0.9, 50.0],
	"kick": ["kick_front", 0.12, 0.17, 0.50, 9, 3, 6, 13, 60.0, 1.1, 50.0],
	"one_light": ["Sword_Attack", 0.30, 0.43, 0.87, 8, 3, 5, 11, 35.0, 1.2, 90.0],
	"one_heavy": ["one_swing", 0.20, 0.27, 0.70, 12, 4, 7, 15, 55.0, 1.2, 110.0],
	"long_light": ["long_quick", 0.16, 0.24, 0.60, 11, 4, 7, 14, 45.0, 1.9, 110.0],
	"long_heavy": ["long_swing", 0.25, 0.35, 0.85, 15, 5, 10, 19, 80.0, 1.9, 150.0],
	"sling_heavy": ["sling", 0.25, 0.35, 0.85, 18, 5, 10, 22, 100.0, 2.1, 150.0],
	"wide_light": ["wide_shove", 0.17, 0.23, 0.60, 10, 4, 7, 14, 60.0, 1.1, 60.0],
	"wide_heavy": ["wide_swing", 0.30, 0.40, 1.00, 18, 6, 12, 22, 110.0, 1.4, 140.0],
	"overhead_light": ["overhead_shove", 0.19, 0.25, 0.68, 14, 5, 8, 16, 70.0, 1.0, 60.0],
	"overhead_heavy": ["overhead_slam", 0.27, 0.37, 0.95, 20, 6, 12, 24, 120.0, 1.2, 70.0],
	"shield_light": ["shield_bash", 0.16, 0.22, 0.58, 10, 4, 7, 14, 55.0, 1.0, 80.0],
	"shield_heavy": ["shield_charge", 0.20, 0.50, 1.00, 12, 18, 8, 18, 90.0, 1.2, 80.0],
	"foe_jab": ["Punch_Cross", 0.13, 0.30, 0.95, 18, 3, 4, 16, 26.0, 1.05, 60.0],
	"foe_swing": ["haymaker", 0.36, 0.46, 0.95, 24, 4, 6, 20, 48.0, 1.15, 90.0],
	"throw_one": ["throw_one", 0.14, 0.21, 0.50, 7, 3, 0, 10, 0.0, 0.0, 0.0],
	"throw_two": ["throw_two", 0.20, 0.27, 0.60, 10, 4, 0, 13, 0.0, 0.0, 0.0],
	"throw_over": ["throw_over", 0.20, 0.27, 0.62, 10, 4, 0, 13, 0.0, 0.0, 0.0],
	"throw_flat": ["throw_flat", 0.18, 0.26, 0.60, 10, 4, 0, 13, 0.0, 0.0, 0.0],
	"throw_heave": ["throw_heave", 0.22, 0.30, 0.70, 14, 5, 0, 20, 0.0, 0.0, 0.0],
}

func _ready() -> void:
	for id: String in T:
		var v: Array = T[id]
		var d := AttackDef.new()
		d.id = id
		d.clip = v[0]
		d.clip_swing_s = v[1]
		d.clip_contact_s = v[2]
		d.clip_end_s = v[3]
		d.windup = v[4]
		d.swing = v[5]
		d.hitstop = v[6]
		d.recovery = v[7]
		d.impulse_ns = v[8]
		d.reach_m = v[9]
		d.arc_deg = v[10]
		ResourceSaver.save(d, "res://data/attacks/%s.tres" % id)
	get_tree().quit()
