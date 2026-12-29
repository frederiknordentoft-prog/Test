class_name Scenarios
## Fixed little plays. "gør": tick -> what the player presses from then on (keys of Intent; "mod" aims at the opponent).
## "ting": what stands where (relative to the player at the origin, facing north = -Z). "modstander": where he stands.
## "ogsaa": a thing in the other hand. "sker": tick -> what befalls them then, a Callable that gets the room.


static func _every(from: int, step: int) -> Array:
	return range(from, from + step * 12, step)


static func _breaks(r: TestRoom, parts: Array) -> void:
	for part: StringName in parts:
		r.opponent._breaks(part, Vector3.LEFT)


static func all() -> Dictionary:
	var front := Vector3(0, 0, -1.25)
	return {
		"gang_loeb_stop": {"goer": {0: {"move": Vector3(0.38, 0, 0)}, 45: {"move": Vector3(1, 0, 0)}, 85: {"move": Vector3.ZERO}}, "billeder": _every(24, 7), "side": Vector3(0, 0.1, 1), "fov": 15.0},
		"rul": {"goer": {0: {"move": Vector3(1, 0, 0)}, 18: {"dodge": true}, 20: {"dodge": false}}, "billeder": _every(14, 4), "side": Vector3(0, 0.1, 1), "fov": 15.0},
		"jab_cross": {"modstander": front, "goer": {4: {"attack": true}, 7: {"attack": false}, 17: {"attack": true}, 20: {"attack": false}}, "billeder": [2, 8, 11, 13, 16, 21, 26, 29, 32, 38, 46, 60]},
		"spark": {"modstander": Vector3(0, 0, -1.35), "goer": {4: {"kick": true}, 7: {"kick": false}}, "billeder": [2, 7, 10, 13, 15, 17, 21, 25, 31, 40, 55, 75]},
		"stol_let": {"hold": &"office_chair", "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 8: {"attack": false}}, "billeder": [2, 8, 12, 15, 17, 18, 22, 26, 32, 40, 55, 80]},
		"stol_haardt": {"hold": &"office_chair", "modstander": Vector3(0, 0, -1.6), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 10, 16, 21, 24, 26, 28, 32, 40, 48, 62, 90], "fov": 15.0},
		"stol_kast": {"hold": &"office_chair", "modstander": Vector3(0, 0, -3.6), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 10, 16, 19, 24, 30, 36, 42, 48, 58, 72, 100], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"stol_spark": {"ting": [[&"office_chair", Vector3(0, 0.52, -0.95), 180.0]], "modstander": Vector3(0, 0, -4.2), "goer": {4: {"kick": true}, 7: {"kick": false}}, "billeder": [2, 10, 15, 17, 20, 28, 36, 44, 50, 58, 74, 100], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.8, -2.2)},
		"plante_let": {"hold": &"potted_plant", "modstander": Vector3(0, 0, -1.3), "goer": {4: {"attack": true}, 7: {"attack": false}}, "billeder": [2, 8, 11, 13, 14, 15, 18, 22, 30, 42, 60, 90], "fov": 15.0},
		"plante_haardt": {"hold": &"potted_plant", "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 10, 16, 18, 20, 22, 25, 29, 36, 48, 66, 95]},
		"plante_kast": {"hold": &"potted_plant", "modstander": Vector3(0, 0, -3.8), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 8, 12, 15, 19, 24, 30, 36, 42, 52, 70, 95], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"stang_let": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 8: {"attack": false}}, "billeder": [2, 9, 13, 16, 17, 18, 20, 25, 30, 38, 50, 70], "fov": 14.0},
		"stang_haardt": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 10, 16, 19, 21, 23, 25, 30, 36, 44, 60, 85], "fov": 15.0},
		"stang_kast": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -3.8), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 8, 12, 14, 18, 22, 26, 30, 36, 44, 60, 85], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"vaaben_kloeveoekse": {"hold": &"splitting_axe", "modstander": Vector3(0, 0, -1.5), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 12, 20, 24, 27, 28, 30, 33, 38, 46, 62, 90], "fov": 15.0},
		"vaaben_koedoekse": {"hold": &"cleaver", "modstander": Vector3(0, 0, -1.3), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 8, 12, 14, 16, 18, 20, 24, 30, 40, 56, 80], "fov": 14.0},
		"vaaben_slagkugle": {"hold": &"wrecking_ball", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 12, 20, 26, 30, 32, 34, 37, 42, 50, 66, 95], "fov": 16.0},
		"vaaben_slagkugle_gaar": {"hold": &"wrecking_ball", "goer": {0: {"move": Vector3(1, 0, 0)}, 50: {"move": Vector3.ZERO}, 60: {"attack": true}, 63: {"attack": false}}, "billeder": [6, 14, 22, 30, 40, 52, 58, 68, 74, 78, 84, 100], "fov": 16.0},
		"vaaben_gasflaske_kast": {"hold": &"gas_bottle", "modstander": Vector3(0, 0, -3.8), "ting": [[&"office_chair", Vector3(1.3, 0.52, -4.6), 180.0], [&"filing_cabinet", Vector3(-1.3, 0.7, -5.2), 0.0], [&"potted_plant", Vector3(0.6, 0.3, -5.6), 0.0]], "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [10, 20, 34, 50, 66, 76, 80, 84, 88, 94, 104, 125], "fov": 30.0, "side_m": 7.0, "side_fov": 52.0, "midt": Vector3(0, 0.9, -2.6)},
		"vaaben_gasflaske_slag": {"hold": &"metal_rod", "ting": [[&"gas_bottle", Vector3(0, 0.31, -1.1), 0.0], [&"filing_cabinet", Vector3(0.5, 0.7, -6.6), 0.0]], "modstander": Vector3(0.3, 0, -5.6), "goer": {4: {"attack": true}, 14: {"attack": false}, 40: {"move": Vector3(0, 0, 1)}, 70: {"move": Vector3.ZERO}}, "billeder": [12, 24, 34, 50, 64, 74, 80, 86, 92, 98, 108, 130], "fov": 32.0, "side_m": 7.0, "side_fov": 52.0, "midt": Vector3(0, 0.9, -2.8)},
		"vaaben_motorsav": {"hold": &"chainsaw", "modstander": Vector3(0, 0, -1.35), "goer": {4: {"attack": true}, 110: {"attack": false}}, "billeder": [2, 12, 22, 30, 38, 46, 54, 62, 70, 82, 94, 125], "fov": 14.0},
		"vaaben_motorsav_skab": {"hold": &"chainsaw", "ting": [[&"filing_cabinet", Vector3(0, 0.68, -1.25), 0.0]], "goer": {4: {"attack": true}, 150: {"attack": false}}, "billeder": [2, 12, 22, 34, 46, 58, 70, 82, 94, 106, 120, 150], "fov": 15.0},
		"vaaben_vinkelsliber": {"hold": &"angle_grinder", "modstander": Vector3(0, 0, -1.25), "goer": {4: {"attack": true}, 120: {"attack": false}}, "billeder": [2, 12, 22, 30, 38, 46, 54, 62, 74, 88, 102, 130], "fov": 14.0},
		"vaaben_vinkelsliber_skab": {"hold": &"angle_grinder", "ting": [[&"filing_cabinet", Vector3(0, 0.68, -1.2), 0.0]], "goer": {4: {"attack": true}, 150: {"attack": false}}, "billeder": [2, 12, 22, 30, 38, 46, 54, 62, 74, 88, 102, 130], "fov": 14.0},
		"vaaben_motorsav_ben": {"hold": &"chainsaw", "modstander": Vector3(0, 0, -1.3), "goer": {0: {"zone": -1}, 4: {"attack": true}, 120: {"attack": false}}, "billeder": [2, 12, 22, 30, 38, 46, 54, 62, 74, 88, 102, 130], "fov": 14.0},
		"vaaben_plaeneklipper": {"ting": [[&"lawn_mower", Vector3(0, 0.48, -1.05), 0.0], [&"office_chair", Vector3(0.25, 0.52, -6.2), 180.0], [&"coffee_table", Vector3(-0.2, 0.25, -7.4), 0.0]], "modstander": Vector3(0.1, 0, -3.6), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 12, 24, 36, 48, 60, 74, 88, 104, 126, 160, 230], "fov": 27.0, "side_m": 6.2, "side_fov": 52.0, "midt": Vector3(0, 0.9, -3.0)},
		"vaaben_pistol": {"hold": &"pistol", "modstander": Vector3(0.7, 0, -2.6), "goer": {4: {"attack": true}, 7: {"attack": false}, 34: {"zone": 1}, 40: {"attack": true}, 43: {"attack": false}}, "billeder": [2, 5, 6, 8, 11, 16, 26, 38, 41, 43, 48, 70], "fov": 16.0, "side_m": 6.2, "side_fov": 42.0},
		"vaaben_pistol_loeb": {"hold": &"pistol", "sigt": Vector3(0.3, 0, -1), "goer": {0: {"move": Vector3(1, 0, 0)}, 30: {"attack": true}, 33: {"attack": false}, 44: {"move": Vector3.ZERO}, 60: {"grab": true}, 63: {"grab": false}}, "billeder": [4, 12, 20, 28, 31, 33, 36, 42, 50, 58, 70, 78], "fov": 15.0},
		"vaaben_haglgevaer": {"hold": &"shotgun", "modstander": Vector3(0.5, 0, -1.9), "goer": {4: {"attack": true}, 7: {"attack": false}}, "billeder": [2, 5, 6, 8, 11, 16, 20, 24, 28, 34, 44, 70], "fov": 16.0, "side_m": 6.2, "side_fov": 42.0},
		"vaaben_soempistol": {"hold": &"nail_gun", "modstander": Vector3(0.6, 0, -2.3), "goer": {4: {"attack": true}, 170: {"attack": false}}, "billeder": [2, 5, 6, 9, 13, 21, 40, 60, 90, 120, 150, 178], "fov": 10.0, "side_m": 6.2, "side_fov": 24.0},
		"vagt_skyder": {"modstander": Vector3(0.8, 0, -3.6), "slags": [&"vagt"], "hans": &"pistol", "vred": true, "goer": {40: {"move": Vector3(0, 0, 0)}}, "billeder": [10, 30, 50, 62, 80, 98, 103, 105, 107, 110, 116, 130], "fov": 18.0, "side_m": 6.6, "side_fov": 46.0},
		"slukker_haardt_slag": {"hold": &"fire_extinguisher", "modstander": Vector3(0, 0, -1.6), "goer": {4: {"attack": true}, 8: {"attack": false}}, "billeder": [2, 9, 14, 18, 20, 23, 26, 31, 38, 48, 64, 90]},
		"slukker_spray": {"hold": &"fire_extinguisher", "modstander": Vector3(0, 0, -2.2), "goer": {4: {"attack": true}, 60: {"attack": false}}, "billeder": [8, 17, 26, 38, 50, 62, 74, 84, 96, 112, 138, 160], "fov": 22.0},
		"slukker_kast": {"hold": &"fire_extinguisher", "modstander": Vector3(0, 0, -3.8), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 10, 15, 19, 24, 30, 36, 44, 56, 72, 96, 130], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"slukker_riv_loes": {"ved_vaeg": &"fire_extinguisher", "goer": {4: {"grab": true}, 80: {"grab": false}}, "billeder": [2, 6, 10, 18, 26, 30, 32, 34, 37, 41, 48, 60], "side": Vector3(-1, 0.12, 0)},
		"stang_riv_loes": {"ved_vaeg": &"metal_rod", "goer": {4: {"grab": true}, 60: {"grab": false}}, "billeder": [2, 6, 10, 14, 18, 21, 23, 25, 28, 33, 42, 55]},
		"reol_vaelt": {"ting": [[&"bookshelf", Vector3(0, 0.95, -0.95), 0.0]], "modstander": Vector3(0, 0, -2.3), "goer": {4: {"grab": true}, 90: {"grab": false}}, "billeder": [2, 14, 30, 48, 56, 68, 78, 86, 92, 100, 115, 150], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.3)},
		"grib_i_loeb": {"ting": [[&"potted_plant", Vector3(2.0, 0.31, 0), 0.0]], "goer": {0: {"move": Vector3(1, 0, 0)}, 20: {"grab": true}, 24: {"grab": false}}, "billeder": _every(16, 3), "side": Vector3(0, 0.1, 1), "fov": 15.0},
		"grib_stol": {"ting": [[&"office_chair", Vector3(0, 0.52, -0.9), 160.0]], "goer": {4: {"grab": true}, 8: {"grab": false}}, "billeder": _every(2, 2)},
		"snubler_over_stol": {"ting": [[&"office_chair", Vector3(0, 0.52, -2.3), 30.0]], "modstander": front, "goer": {4: {"kick": true}, 7: {"kick": false}}, "billeder": [2, 13, 18, 24, 30, 36, 42, 50, 60, 80, 110, 150], "fov": 24.0, "midt": Vector3(0, 0.8, -1.8)},
		"stang_mod_liggende": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -0.9), "slag_ns": 100.0, "goer": {66: {"mod": true, "attack": true}, 76: {"attack": false}}, "billeder": [50, 66, 72, 77, 80, 83, 86, 90, 96, 104, 116, 130], "fov": 20.0, "midt": Vector3(0, 0.7, -1.2)},
		"stol_mod_liggende": {"hold": &"office_chair", "modstander": Vector3(0, 0, -0.9), "slag_ns": 100.0, "goer": {66: {"mod": true, "attack": true}, 76: {"attack": false}}, "billeder": [50, 66, 74, 80, 84, 88, 92, 98, 106, 114, 124, 140], "fov": 20.0, "midt": Vector3(0, 0.7, -1.2)},
		"stang_ladet_hoved": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"zone": 1, "attack": true}, 64: {"attack": false}}, "billeder": [10, 20, 30, 46, 62, 66, 69, 72, 82, 90, 98, 121], "fov": 17.0},
		"stang_ben": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"zone": -1, "attack": true}, 14: {"attack": false}}, "billeder": [2, 10, 16, 19, 21, 23, 25, 30, 36, 44, 60, 85], "fov": 15.0},
		"stol_ladet_hoved": {"hold": &"office_chair", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"zone": 1, "attack": true}, 70: {"attack": false}}, "billeder": [10, 20, 30, 50, 68, 74, 80, 83, 88, 96, 110, 132], "fov": 17.0},
		"stol_kast_ladet": {"hold": &"office_chair", "modstander": Vector3(0, 0, -3.6), "goer": {4: {"zone": 1, "grab": true}, 56: {"grab": false}}, "billeder": [10, 24, 40, 54, 58, 62, 68, 72, 76, 84, 98, 122], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"naeve_ladet": {"modstander": front, "goer": {4: {"attack": true}, 54: {"attack": false}}, "billeder": [2, 8, 14, 24, 40, 52, 55, 57, 59, 64, 74, 95]},
		"ladet_gang": {"hold": &"metal_rod", "goer": {4: {"attack": true}, 24: {"move": Vector3(1, 0, 0)}, 70: {"move": Vector3.ZERO}, 76: {"attack": false}}, "billeder": _every(18, 6), "side": Vector3(0, 0.1, 1), "fov": 17.0},
		"modstander_slaar": {"modstander": Vector3(0, 0, -1.3), "vred": true, "goer": {}, "billeder": _every(6, 6)},
		"traek_vaad": {"hold": &"metal_rod", "traek": [&"WET"], "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [18, 24, 32, 36, 40, 46, 52, 60, 72, 90, 110, 140], "fov": 19.0},
		"traek_stoed": {"hold": &"potted_plant", "traek": [&"WET", &"SHOCK"], "modstander": Vector3(0, 0, -3.6), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [12, 24, 30, 34, 38, 44, 52, 60, 70, 80, 90, 105], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.2)},
		"traek_varm": {"hold": &"potted_plant", "traek": [&"HOT"], "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 7: {"attack": false}}, "billeder": [10, 15, 20, 24, 28, 34, 42, 52, 70, 100, 150, 196], "fov": 19.0},
		"traek_spild": {"hold": &"office_chair", "traek": [&"SPILL"], "modstander": Vector3(0, 0, -3.6), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [12, 24, 32, 38, 42, 46, 52, 60, 70, 90, 110, 140], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.2)},
		"traek_papir": {"hold": &"potted_plant", "traek": [&"PAPER"], "modstander": Vector3(0, 0, -3.6), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [24, 30, 34, 40, 48, 60, 80, 110, 140, 180, 230, 266], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.2)},
		"traek_sky": {"hold": &"potted_plant", "traek": [&"CLOUD", &"BLIND"], "modstander": Vector3(0, 0, -3.6), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [24, 30, 34, 40, 48, 60, 90, 120, 160, 220, 300, 330], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.2)},
		"arm_braekker": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"side": 1, "attack": true}, 14: {"attack": false}}, "billeder": [2, 16, 21, 23, 24, 25, 27, 30, 36, 46, 60, 85], "fov": 15.0},
		"ben_braekker": {"hold": &"metal_rod", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"zone": -1, "side": -1, "attack": true}, 14: {"attack": false}}, "billeder": [2, 16, 21, 23, 24, 25, 27, 30, 36, 46, 60, 85], "fov": 15.0},
		"braekket_arm": {"modstander": Vector3(0, 0, -3.2), "vred": true, "sker": {2: _breaks.bind([&"LeftArm"])}, "goer": {}, "billeder": _every(8, 11), "fov": 20.0},
		"braekkede_arme": {"modstander": Vector3(0, 0, -2.6), "vred": true, "sker": {2: _breaks.bind([&"LeftArm", &"RightArm"])}, "goer": {}, "billeder": _every(8, 11), "fov": 20.0},
		"braekket_ben": {"modstander": Vector3(0, 0, -4.2), "vred": true, "sker": {2: _breaks.bind([&"LeftLeg"])}, "goer": {}, "billeder": _every(26, 9), "fov": 17.0},
		"rejser_sig": {"modstander": front, "slag_ns": 100.0, "goer": {}, "billeder": [4, 14, 24, 40, 60, 80, 100, 115, 130, 150, 170, 200], "fov": 22.0, "midt": Vector3(0, 0.7, -2.0)},
		"dunk_let": {"hold": &"water_jug", "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 8: {"attack": false}}, "billeder": [2, 9, 15, 19, 21, 23, 26, 31, 37, 46, 60, 85], "fov": 14.0},
		"dunk_haardt": {"hold": &"water_jug", "modstander": Vector3(0, 0, -1.5), "goer": {4: {"attack": true}, 16: {"attack": false}}, "billeder": [2, 11, 18, 25, 28, 30, 32, 35, 44, 52, 66, 95], "fov": 15.0},
		"dunk_kast": {"hold": &"water_jug", "modstander": Vector3(0, 0, -3.4), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 9, 14, 17, 19, 24, 32, 40, 48, 58, 72, 100], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"spand_haardt": {"hold": &"trash_bin", "modstander": Vector3(0, 0, -1.5), "goer": {4: {"attack": true}, 16: {"attack": false}}, "billeder": [2, 10, 16, 20, 22, 24, 26, 29, 36, 46, 60, 90], "fov": 15.0},
		"spand_gang": {"hold": &"trash_bin", "goer": {0: {"move": Vector3(0, 0, 1)}, 34: {"move": Vector3(1, 0, 0)}, 66: {"move": Vector3(0, 0, -1)}}, "billeder": _every(10, 7), "side": Vector3(0.4, 0.1, -1), "fov": 17.0},
		"dunk_mod_liggende": {"hold": &"water_jug", "modstander": Vector3(0, 0, -0.9), "slag_ns": 100.0, "goer": {66: {"mod": true, "attack": true}, 78: {"attack": false}}, "billeder": [50, 66, 76, 84, 90, 94, 97, 102, 110, 118, 130, 150], "fov": 20.0, "midt": Vector3(0, 0.7, -1.2)},
		"tavle_let": {"hold": &"whiteboard", "modstander": Vector3(0, 0, -1.5), "goer": {4: {"attack": true}, 8: {"attack": false}}, "billeder": [2, 8, 12, 15, 17, 19, 22, 26, 32, 40, 55, 80], "fov": 15.0},
		"tavle_storm": {"hold": &"whiteboard", "modstander": Vector3(0, 0, -2.9), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [2, 10, 16, 20, 24, 28, 32, 35, 40, 48, 62, 90], "fov": 20.0, "side_m": 6.2, "side_fov": 44.0, "midt": Vector3(0, 0.9, -1.5)},
		"tavle_kast": {"hold": &"whiteboard", "modstander": Vector3(0, 0, -3.4), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 10, 16, 19, 21, 25, 32, 40, 48, 58, 72, 100], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"billede_kast": {"hold": &"framed_picture", "modstander": Vector3(0, 0, -3.8), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [2, 8, 13, 16, 18, 22, 26, 30, 36, 44, 60, 85], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"tavle_gang": {"hold": &"whiteboard", "goer": {0: {"move": Vector3(0, 0, 1)}, 34: {"move": Vector3(1, 0, 0)}, 66: {"move": Vector3(0, 0, -1)}}, "billeder": _every(10, 7), "side": Vector3(1, 0.1, 0.4), "fov": 17.0},
		"billede_mod_liggende": {"hold": &"framed_picture", "modstander": Vector3(0, 0, -0.6), "slag_ns": 100.0, "goer": {66: {"mod": true, "attack": true}, 70: {"attack": false}}, "billeder": [50, 66, 72, 78, 83, 85, 88, 92, 97, 104, 114, 130], "fov": 20.0, "midt": Vector3(0, 0.7, -1.2)},
		"tavle_riv_loes": {"ved_vaeg": &"whiteboard", "goer": {4: {"grab": true}, 100: {"grab": false}}, "billeder": [2, 6, 10, 18, 30, 44, 58, 66, 70, 74, 82, 95]},
		"kost_let": {"hold": &"broom", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 8: {"attack": false}}, "billeder": [2, 8, 12, 16, 18, 20, 23, 28, 34, 42, 55, 80], "fov": 16.0},
		"to_pinde": {"hold": &"wood_stick", "ogsaa": &"wood_stick", "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 7: {"attack": false}, 28: {"attack": true}, 31: {"attack": false}, 56: {"attack": true}, 70: {"attack": false}}, "billeder": [2, 10, 14, 17, 22, 30, 38, 42, 48, 60, 72, 80], "fov": 14.0},
		"to_pinde_gang": {"hold": &"wood_stick", "ogsaa": &"wood_stick", "goer": {0: {"move": Vector3(0, 0, 1)}, 34: {"move": Vector3(1, 0, 0)}, 50: {"dodge": true}, 53: {"dodge": false}}, "billeder": _every(10, 7), "side": Vector3(0.2, 0.1, -1), "fov": 17.0},
		"to_pinde_kast": {"hold": &"wood_stick", "ogsaa": &"wood_stick", "modstander": Vector3(0, 0, -3.0), "goer": {4: {"grab": true}, 7: {"grab": false}, 40: {"grab": true}, 43: {"grab": false}}, "billeder": [2, 9, 13, 16, 20, 26, 32, 42, 47, 51, 56, 70], "fov": 22.0},
		"danskvand_spray": {"hold": &"soda_maker", "modstander": Vector3(0, 0, -2.2), "goer": {4: {"attack": true}, 60: {"attack": false}}, "billeder": [2, 8, 14, 18, 22, 26, 32, 40, 48, 56, 66, 80], "fov": 18.0},
		"loevblaeser_spray": {"hold": &"leaf_blower", "modstander": Vector3(0, 0, -2.4), "goer": {4: {"attack": true}, 60: {"attack": false}}, "billeder": [2, 8, 14, 18, 22, 26, 32, 40, 48, 56, 66, 80], "fov": 18.0},
		"loevblaeser_let": {"hold": &"leaf_blower", "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 7: {"attack": false}}, "billeder": [2, 9, 13, 16, 18, 20, 23, 27, 33, 42, 55, 75], "fov": 15.0},
		"loevblaeser_haardt": {"hold": &"leaf_blower", "modstander": Vector3(0, 0, -1.7), "sker": {1: _empty}, "goer": {4: {"attack": true}, 16: {"attack": false}}, "billeder": [2, 10, 16, 20, 23, 25, 28, 34, 42, 50, 64, 90], "fov": 15.0},
		"svimmel": {"modstander": Vector3(0, 0, -1.6), "sker": {2: func(r: TestRoom) -> void: r.opponent.stun_for(3.0)}, "goer": {}, "billeder": _every(8, 10), "fov": 14.0},
		"haette": {"modstander": Vector3(0, 0, -1.6), "sker": {2: _hood}, "goer": {}, "billeder": _every(8, 10), "fov": 14.0},
		"viklet_ind": {"modstander": Vector3(0, 0, -1.6), "sker": {2: func(r: TestRoom) -> void: _tie(r.opponent)}, "goer": {}, "billeder": _every(8, 10), "fov": 14.0},
		"lytter": {"modstander": Vector3(0, 0, -1.6), "sker": {2: func(r: TestRoom) -> void: r.opponent.distract(Vector3(4, 0, -2), 3.0)}, "goer": {}, "billeder": _every(8, 10), "fov": 14.0},
		"lokket": {"modstander": Vector3(0, 0, -1.6), "ting": [[&"plant_stem", Vector3(1.4, 0.1, -1.2), 0.0]], "sker": {2: _tempt}, "goer": {}, "billeder": _every(8, 12), "fov": 18.0},
		"stoed": {"modstander": Vector3(0, 0, -1.6), "sker": {2: func(r: TestRoom) -> void: r.opponent.shock_for(1.5), 6: func(r: TestRoom) -> void: r.player.shock_for(1.0)}, "goer": {}, "billeder": _every(2, 5), "fov": 14.0},
		"glider": {"hold": &"metal_rod", "goer": {0: {"move": Vector3(1, 0, 0)}, 26: {"move": Vector3.ZERO}}, "sker": {24: func(r: TestRoom) -> void: r.player.slip(r.player.velocity)}, "billeder": [20, 25, 28, 31, 34, 37, 40, 44, 48, 52, 58, 68], "side": Vector3(0.2, 0.1, 1), "fov": 17.0},
		"snubler": {"goer": {0: {"move": Vector3(1, 0, 0)}, 26: {"move": Vector3.ZERO}}, "sker": {24: func(r: TestRoom) -> void: r.player.trip(r.player.velocity)}, "billeder": [20, 25, 27, 29, 31, 33, 35, 38, 41, 44, 50, 60], "side": Vector3(0.2, 0.1, 1), "fov": 17.0},
		"slam_slag": {"hold": &"metal_rod", "traek": [&"SLAM", &"STUN"], "modstander": Vector3(0, 0, -1.7), "flere": [Vector3(1.1, 0, -2.2), Vector3(-1.9, 0, -2.9)], "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [21, 23, 25, 27, 29, 32, 35, 38, 42, 50, 60, 80], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.7, -1.6)},
		"slam_gulv": {"hold": &"metal_rod", "traek": [&"SLAM", &"STUN"], "modstander": Vector3(1.9, 0, -1.6), "sigt": Vector3(-0.3, 0, -1), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [12, 16, 19, 21, 23, 25, 28, 31, 35, 42, 52, 70], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.7, -1.2)},
		"slam_kast": {"hold": &"office_chair", "traek": [&"SLAM", &"STUN"], "modstander": Vector3(0, 0, -3.6), "flere": [Vector3(1.1, 0, -4.0)], "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [24, 28, 32, 34, 36, 38, 41, 44, 48, 54, 62, 80], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.7, -3.0)},
		"hood_slag": {"hold": &"potted_plant", "traek": [&"HOOD", &"DISARM"], "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [18, 20, 22, 25, 30, 40, 60, 90, 140, 256, 266, 290], "fov": 17.0},
		"hood_kast": {"hold": &"chair_back", "traek": [&"HOOD", &"DISARM"], "modstander": Vector3(0, 0, -3.0), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [12, 18, 24, 27, 30, 34, 40, 60, 100, 180, 262, 290], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.0)},
		"stick_vaeg": {"hold": &"metal_rod", "traek": [&"STICK", &"DISARM"], "fra": Vector3(0, 0, -4.0), "goer": {4: {"attack": true}, 14: {"attack": false}, 50: {"attack": true}, 76: {"attack": false}}, "billeder": [10, 15, 18, 22, 25, 40, 50, 55, 60, 65, 72, 84], "fov": 17.0},
		"stick_krop": {"hold": &"metal_rod", "traek": [&"STICK", &"SHIELD"], "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [19, 21, 23, 27, 33, 36, 40, 45, 50, 58, 70, 90], "fov": 18.0},
		"stick_kast": {"hold": &"metal_rod", "traek": [&"STICK", &"SHIELD"], "fra": Vector3(0, 0, -2.4), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [12, 16, 18, 20, 22, 23, 24, 25, 26, 28, 34, 60], "fov": 18.0, "midt": Vector3(0, 0.9, -4.8)},
		"stick_kast_krop": {"hold": &"metal_rod", "traek": [&"STICK", &"SHIELD"], "modstander": Vector3(0, 0, -3.4), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [14, 20, 24, 27, 30, 34, 38, 44, 52, 62, 76, 95], "fov": 20.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.6)},
		"sticky_slag": {"hold": &"pot_shard", "traek": [&"STICKY", &"DISARM"], "modstander": Vector3(0, 0, -1.2), "goer": {4: {"attack": true}, 7: {"attack": false}}, "billeder": [8, 11, 13, 15, 18, 22, 30, 40, 60, 100, 200, 262], "fov": 15.0},
		"sticky_kast": {"hold": &"chair_back", "traek": [&"STICKY", &"DISARM"], "modstander": Vector3(0, 0, -3.2), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [12, 18, 24, 27, 30, 34, 40, 60, 100, 180, 266, 290], "fov": 20.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.4)},
		"stun_slag": {"hold": &"pot_shard", "traek": [&"STUN", &"DISARM"], "modstander": Vector3(0, 0, -1.2), "goer": {4: {"attack": true}, 7: {"attack": false}}, "billeder": [11, 13, 16, 20, 25, 30, 40, 50, 60, 80, 100, 112], "fov": 15.0},
		"stun_liggende": {"hold": &"shelf_board", "traek": [&"STUN", &"PIN"], "modstander": Vector3(0, 0, -1.6), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [21, 24, 28, 34, 40, 48, 56, 66, 78, 90, 105, 125], "fov": 18.0},
		"traek_return": {"hold": &"potted_plant", "traek": [&"RETURN"] as Array[StringName], "modstander": Vector3(0.6, 0, -4.0), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [10, 18, 28, 34, 38, 42, 46, 52, 58, 64, 72, 90], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"traek_return_skub": {"ting": [[&"bookshelf", Vector3(0, 0.95, -0.95), 0.0, [&"RETURN"] as Array[StringName]]], "modstander": Vector3(0, 0, -2.1), "goer": {4: {"grab": true}, 60: {"grab": false}}, "billeder": [2, 60, 80, 92, 100, 108, 116, 124, 134, 146, 170, 220], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.3)},
		"traek_bounce": {"hold": &"pot_shard", "traek": [&"BOUNCE"] as Array[StringName], "modstander": Vector3(0, 0, -3.2), "flere": [Vector3(1.9, 0, -4.2), Vector3(-1.3, 0, -5.0)], "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [10, 20, 28, 34, 40, 46, 52, 58, 64, 70, 80, 100], "fov": 24.0, "side_m": 7.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.8)},
		"traek_slide": {"hold": &"chair_back", "traek": [&"SLIDE"] as Array[StringName], "modstander": Vector3(0.8, 0, -4.4), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [10, 16, 19, 22, 26, 30, 34, 38, 44, 54, 66, 90], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.6, -2.2)},
		"traek_stack": {"hold": &"potted_plant", "traek": [&"STACK"] as Array[StringName], "modstander": Vector3(0.4, 0, -4.4), "goer": {4: {"grab": true}, 7: {"grab": false}, 18: {"grab": true}, 21: {"grab": false}, 34: {"grab": true}, 37: {"grab": false}}, "billeder": [10, 16, 20, 24, 28, 32, 36, 40, 46, 52, 64, 90], "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -2.2)},
		"traek_vikler": {"hold": &"plant_stem", "traek": [&"WRAP", &"FAST"], "modstander": Vector3(0.6, 0, -3.0), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [20, 26, 30, 34, 40, 50, 60, 80, 100, 120, 150, 175], "fov": 16.0, "side_m": 6.2, "side_fov": 40.0, "midt": Vector3(0.3, 0.8, -1.7)},
		"traek_vikler_slag": {"hold": &"metal_rod", "traek": [&"WRAP", &"SWEEP"], "modstander": Vector3(0, 0, -1.7), "goer": {4: {"attack": true}, 14: {"attack": false}}, "billeder": [18, 21, 24, 28, 34, 40, 48, 60, 76, 100, 120, 150], "fov": 15.0},
		"traek_snor": {"hold": &"plant_stem", "traek": [&"TETHER", &"FAST"], "modstander": Vector3(1.4, 0, -3.0), "goer": {30: {"grab": true}, 33: {"grab": false}}, "billeder": [2, 16, 28, 38, 44, 48, 54, 60, 72, 90, 120, 160], "fov": 18.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0.6, 0.8, -1.5)},
		"traek_retur": {"hold": &"metal_rod", "traek": [&"REFLECT", &"FAST"], "modstander": Vector3(0.8, 0, -4.4), "kommer": [&"plant_stem", 4], "goer": {14: {"attack": true}, 17: {"attack": false}}, "billeder": [6, 14, 20, 24, 27, 30, 33, 36, 42, 48, 54, 70], "fov": 22.0, "side_m": 6.2, "side_fov": 50.0, "midt": Vector3(0.4, 0.9, -2.0)},
		"traek_dobbelt": {"hold": &"office_chair", "traek": [&"DOUBLE", &"SPIN"], "holder_til": 1, "modstander": Vector3(0, 0, -1.4), "goer": {4: {"attack": true}, 8: {"attack": false}, 70: {"attack": true}, 73: {"attack": false}}, "billeder": [12, 18, 22, 26, 32, 40, 52, 66, 76, 84, 92, 110], "fov": 16.0},
		"traek_dobbelt_kast": {"hold": &"office_chair", "traek": [&"DOUBLE", &"SPIN"], "modstander": Vector3(0.6, 0, -3.4), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [10, 20, 26, 32, 38, 42, 46, 52, 60, 72, 90, 120], "fov": 20.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0.3, 0.8, -1.9)},
		"traek_larm": {"hold": &"plant_stem", "traek": [&"NOISE", &"FAST"], "modstander": Vector3(1.6, 0, -2.0), "flere": [Vector3(-0.4, 0, -3.6)], "sigt": Vector3(0.45, 0, -0.9), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [16, 24, 30, 36, 42, 48, 56, 66, 80, 100, 130, 160], "fov": 24.0, "side_m": 5.6, "side_fov": 60.0, "midt": Vector3(0.6, 0.8, -2.2)},
		"traek_lokker": {"hold": &"plant_stem", "traek": [&"BAIT", &"FAST"], "modstander": Vector3(1.0, 0, -2.6), "vred": true, "sigt": Vector3(-0.6, 0, -0.8), "goer": {4: {"grab": true}, 7: {"grab": false}}, "billeder": [10, 30, 45, 60, 75, 90, 110, 140, 180, 220, 260, 300], "fov": 26.0, "side_m": 5.6, "side_fov": 48.0, "midt": Vector3(-1.0, 0.8, -2.0)},
		"traek_skjold": {"hold": &"chair_back", "traek": [&"SHIELD", &"STUN"], "modstander": Vector3(0.6, 0, -4.0), "kommer": [&"plant_stem", 4], "goer": {}, "billeder": [4, 12, 18, 22, 25, 28, 31, 35, 40, 48, 60, 80], "fov": 20.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0.3, 0.9, -1.8)},
		"traek_vand": {"hold": &"plant_stem", "traek": [&"SPRAY", &"WET"], "modstander": Vector3(0.6, 0, -2.0), "goer": {4: {"attack": true}, 60: {"attack": false}}, "billeder": [8, 14, 20, 24, 28, 34, 40, 48, 56, 66, 84, 110], "fov": 18.0, "midt": Vector3(0.3, 0.9, -1.4)},
		"traek_floede": {"hold": &"plant_stem", "traek": [&"SPRAY", &"BLIND"], "modstander": Vector3(0.6, 0, -2.0), "goer": {4: {"attack": true}, 60: {"attack": false}}, "billeder": [8, 14, 20, 24, 28, 34, 40, 48, 56, 66, 84, 110], "fov": 18.0, "midt": Vector3(0.3, 0.9, -1.4)},
		"traek_luft": {"hold": &"metal_rod", "traek": [&"SPRAY", &"PAPER"], "modstander": Vector3(0.6, 0, -2.0), "goer": {4: {"attack": true}, 60: {"attack": false}}, "billeder": [8, 14, 20, 24, 28, 34, 40, 48, 56, 66, 84, 110], "fov": 18.0, "midt": Vector3(0.3, 0.9, -1.4)},
		"slags": {"modstander": Vector3(-1.8, 0, -2.6), "slags": [&"kontormand", &"vagt", &"lagermand", &"bange"], "flere": [Vector3(-0.6, 0, -2.6), Vector3(0.6, 0, -2.6), Vector3(1.8, 0, -2.6)], "goer": {}, "billeder": _every(2, 4), "fov": 16.0, "side": Vector3(0, 0.1, 1), "side_fov": 34.0, "midt": Vector3(0, 0.9, -2.2)},
		"kontor_henter": {"modstander": Vector3(0.4, 0, -3.0), "tager": true, "vred": true, "ting": [[&"broom", Vector3(2.2, 0.1, -2.6), 0.0]], "goer": {}, "billeder": [4, 16, 30, 50, 66, 76, 84, 92, 100, 116, 150, 170], "fov": 22.0, "side": Vector3(0.2, 0.15, 1), "side_fov": 34.0, "midt": Vector3(0.9, 0.9, -1.8)},
		"kontor_slaar": {"modstander": Vector3(0, 0, -2.2), "hans": &"broom", "vred": true, "goer": {}, "billeder": _every(20, 9), "fov": 17.0},
		"kontor_plante": {"modstander": Vector3(0, 0, -2.0), "hans": &"potted_plant", "vred": true, "goer": {}, "billeder": _every(30, 7), "fov": 17.0},
		"vagt_henter": {"modstander": Vector3(0.2, 0, -3.0), "slags": [&"vagt"], "tager": true, "vred": true, "ting": [[&"office_chair", Vector3(2.2, 0.52, -2.8), 30.0]], "goer": {}, "billeder": [4, 16, 30, 50, 66, 74, 82, 90, 98, 112, 140, 170], "fov": 22.0, "side": Vector3(0.2, 0.15, 1), "side_fov": 34.0, "midt": Vector3(0.9, 0.9, -1.8)},
		"vagt_blokerer": {"modstander": Vector3(0, 0, -1.35), "slags": [&"vagt"], "hans": &"office_chair", "goer": {4: {"attack": true}, 7: {"attack": false}, 24: {"attack": true}, 27: {"attack": false}, 54: {"move": Vector3(0, 0, -1)}, 66: {"move": Vector3.ZERO, "kick": true}, 69: {"kick": false}}, "billeder": [2, 9, 12, 14, 18, 24, 32, 36, 66, 76, 82, 94], "fov": 15.0},
		"vagt_slaar": {"modstander": Vector3(0, 0, -1.9), "slags": [&"vagt"], "hans": &"whiteboard", "vred": true, "goer": {}, "billeder": _every(20, 8), "fov": 17.0},
		"lager_henter": {"modstander": Vector3(0.2, 0, -3.4), "slags": [&"lagermand"], "tager": true, "vred": true, "ting": [[&"office_chair", Vector3(2.4, 0.52, -3.0), 30.0]], "goer": {}, "billeder": [30, 66, 78, 86, 94, 104, 120, 150, 160, 168, 180, 200], "fov": 24.0, "side": Vector3(0.6, 0.15, 1), "side_fov": 38.0, "midt": Vector3(0.9, 0.9, -1.8)},
		"lager_kaster": {"modstander": Vector3(0.3, 0, -3.4), "slags": [&"lagermand"], "hans": &"water_jug", "vred": true, "goer": {}, "billeder": _every(24, 8), "fov": 22.0, "side_m": 6.2, "side_fov": 48.0, "midt": Vector3(0, 0.9, -1.8)},
		"lager_skubber": {"modstander": Vector3(0, 0, -1.2), "slags": [&"lagermand"], "goer": {}, "sker": {2: _hits_with.bind(&"foe_shove")}, "billeder": [2, 12, 20, 25, 28, 30, 33, 36, 42, 50, 60, 72], "fov": 17.0},
		"bange_ringer": {"modstander": Vector3(0.6, 0, -4.2), "slags": [&"bange"], "vred": true, "goer": {}, "billeder": [10, 40, 60, 72, 90, 120, 150, 180, 210, 240, 252, 280], "fov": 26.0, "side": Vector3(0.4, 0.15, 1), "side_fov": 40.0, "midt": Vector3(1.0, 0.9, -3.0)},
		"bange_loeber": {"modstander": Vector3(0.4, 0, -2.0), "slags": [&"bange"], "vred": true, "goer": {0: {"move": Vector3(0, 0, -1)}, 60: {"move": Vector3.ZERO}}, "billeder": _every(4, 7), "fov": 24.0, "midt": Vector3(0, 0.9, -2.4), "side_fov": 40.0},
		"bange_flagrer": {"modstander": Vector3(0, 0, -1.1), "slags": [&"bange"], "goer": {}, "sker": {2: _hits_with.bind(&"foe_flail")}, "billeder": _every(2, 4), "fov": 15.0},
		"svaekket": {"modstander": Vector3(0, 0, -1.6), "slidt": 0.65, "goer": {}, "billeder": _every(10, 12), "fov": 15.0},
		"mand_grib": {"modstander": Vector3(0, 0, -1.1), "slidt": 0.65, "goer": {4: {"grab": true}, 40: {"grab": false}, 60: {"move": Vector3(1, 0, 0)}}, "billeder": [2, 10, 16, 24, 32, 35, 38, 42, 48, 58, 74, 90], "fov": 16.0},
		"mand_kast": {"modstander": Vector3(0, 0, -1.1), "slidt": 0.65, "flere": [Vector3(0.3, 0, -4.0)], "goer": {4: {"grab": true}, 40: {"grab": false}, 64: {"grab": true}, 67: {"grab": false}}, "billeder": [50, 66, 72, 78, 82, 86, 90, 96, 104, 116, 136, 170], "fov": 24.0, "side_m": 6.2, "side_fov": 50.0, "midt": Vector3(0, 0.9, -2.0)},
		"mand_sving": {"modstander": Vector3(0, 0, -1.1), "slidt": 0.65, "flere": [Vector3(0.2, 0, -2.1)], "goer": {4: {"grab": true}, 40: {"grab": false}, 64: {"attack": true}, 67: {"attack": false}}, "billeder": [50, 66, 74, 80, 84, 87, 90, 98, 104, 112, 126, 150], "fov": 20.0, "midt": Vector3(0, 0.9, -1.0)},
		"mand_reol": {"modstander": Vector3(0, 0, -1.1), "slidt": 0.65, "ting": [[&"bookshelf", Vector3(0, 0.95, -3.6), 0.0]], "goer": {4: {"grab": true}, 40: {"grab": false}, 64: {"grab": true}, 67: {"grab": false}}, "billeder": [50, 70, 80, 86, 90, 94, 100, 108, 118, 130, 150, 180], "fov": 24.0, "side_m": 6.2, "side_fov": 50.0, "midt": Vector3(0, 0.9, -2.0)},
		"spiller_oer": {"modstander": Vector3(0, 0, -2.4), "goer": {0: {"move": Vector3(1, 0, 0)}}, "sker": {2: func(r: TestRoom) -> void: r.player.stun_for(2.0); Dizzy.on(r.player)}, "billeder": _every(2, 4), "fov": 15.0, "side": Vector3(0, 0.1, 1)},
		"spiller_haette": {"modstander": Vector3(0, 0, -2.4), "goer": {40: {"move": Vector3(1, 0, 0), "dodge": true}}, "sker": {2: _hood_him}, "billeder": _every(2, 6), "fov": 17.0},
		"flok": {"modstander": Vector3(0.4, 0, -2.8), "slags": [&"vagt", &"kontormand", &"lagermand", &"bange"], "flere": [Vector3(-2.4, 0, -1.6), Vector3(2.6, 0, -2.4), Vector3(-0.6, 0, -4.6)], "tager": true, "vred": true, "ting": [[&"office_chair", Vector3(1.4, 0.52, -3.6), 30.0], [&"potted_plant", Vector3(-2.8, 0.31, -3.0), 0.0], [&"water_jug", Vector3(3.8, 0.31, -3.6), 0.0]], "goer": {}, "billeder": _every(20, 24), "fov": 30.0, "side": Vector3(0.3, 0.5, 1), "side_m": 7.5, "side_fov": 50.0, "midt": Vector3(0.2, 0.8, -1.6)},
	}


static func _hits_with(r: TestRoom, blow: StringName) -> void:
	r.opponent._begin(AttackLib.get_attack(blow))


static func _hood_him(r: TestRoom) -> void:
	r.player.blind_for(4.0)
	var bin := r.put(&"trash_bin", r.player.global_position + Vector3.UP * 2.2)
	Attached.on(bin, r.player, &"Head", Attached.over_head(bin), 4.0)


static func _tie(o: Opponent) -> void:
	o.root_for(3.0)
	Rope.tie(o, Color(0.75, 0.35, 0.1))


## Nothing left to spray with.
static func _empty(r: TestRoom) -> void:
	for t in r.player.held.traits:
		t.set("left", 0.0)


static func _hood(r: TestRoom) -> void:
	r.opponent.blind_for(3.0)
	var bin := r.put(&"trash_bin", r.opponent.global_position + Vector3.UP * 2.2)
	Attached.on(bin, r.opponent, &"Head", Attached.over_head(bin), 3.0)


static func _tempt(r: TestRoom) -> void:
	for n in r.get_tree().get_nodes_in_group("props"):
		r.opponent.tempt(n as Prop)
