class_name RoomScenarios
## Plays in the storeroom, see RoomRun for the words. loop/ark.txt says which of them the improvement loop looks at.


static func all() -> Dictionary:
	return {
		# --- the room ----------------------------------------------------------------------------------------------------
		"rum_start": {"taster": true, "under": "hele rummet", "i_bredden": 2, "smaa": 2, "midt": Vector3(0, 0, 0.6), "naer": {"fov": 38.0, "m": 27.0, "fra": Vector3(0, 1.0, 0.45)}, "spil": [
			{"goer": {"peger": Vector3(1.0, 1.0, -0.6)}, "indtil": 30, "stort": [24], "naert": [24]},
			{"goer": {"gaar_til": Vector3(1.6, 0, -1.6), "peger": null}, "indtil": "fremme", "stort": [30]},
			{"goer": {"peger": "mod"}, "sker": _next, "indtil": 110, "stort": [36, 90], "naert": [90]},
		]},
		"rum_rundtur": {"naer": {"fov": 13.0}, "spil":
			[{"goer": {"peger": null}, "indtil": 14, "stort": [12]}] + _zone(Vector3(-5.9, 0, -6.4), &"stapler") + _zone(Vector3(-6.4, 0, -1.9), &"fruit_bowl") + _zone(Vector3(-7.2, 0, 5.0), &"frying_pan")
			+ _zone(Vector3(-0.9, 0, 5.0), &"kettlebell") + _zone(Vector3(6.9, 0, 5.4), &"floor_vase") + [{"goer": {"gaar_til": Vector3(2.0, 0, 4.6)}, "indtil": "fremme"}] + _zone(Vector3(7.6, 0, -1.1), &"wine_bottle")
			+ _zone(Vector3(6.6, 0, -6.4), &"hammer") + _zone(Vector3(1.6, 0, -6.2), &"potted_plant")},
		"rum_kamp_en": {"fra": Vector3(-6.0, 0, -4.0), "folk": [[&"vagt", Vector3(-2.6, 0, -4.4), {"vred": true}]], "spil": _fight(Bot.Style.FASTEST, 11, 9)},
		"rum_kamp_to": {"fra": Vector3(5.6, 0, -3.4), "folk": [[&"kontormand", Vector3(8.0, 0, -3.0), {"vred": true}], [&"lagermand", Vector3(3.6, 0, -5.0), {"vred": true}]], "naer": {"fov": 15.0}, "spil": _fight(Bot.Style.FASTEST, 11, 10)},
		"rum_kamp_fire": {"fra": Vector3(-3.6, 0, 0.4), "folk": [[&"vagt", Vector3(-1.4, 0, -1.6), {"vred": true}], [&"kontormand", Vector3(-1.2, 0, 1.6), {"vred": true}], [&"lagermand", Vector3(-4.2, 0, -3.4), {"vred": true}], [&"bange", Vector3(0.6, 0, 0.0), {"vred": true}]],
			"naer": {"fov": 18.0}, "spil": _fight(Bot.Style.FASTEST, 11, 11)},
		"rum_kamp_tilfaeldig": {"fra": Vector3(7.0, 0, 5.6), "folk": [[&"kontormand", Vector3(8.6, 0, 6.0), {"vred": true}], [&"vagt", Vector3(5.2, 0, 5.8), {"vred": true}]], "naer": {"fov": 18.0}, "spil": _fight(Bot.Style.RANDOM, 11, 10)},
		"rum_mand_i_reol": {"fra": Vector3(-7.0, 0, -4.3), "folk": [[&"kontormand", Vector3(-7.0, 0, -5.4), {"slidt": 0.65}]], "midt": Vector3(-6.9, 0.9, -5.8), "naer": {"fov": 16.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": 12, "naert": [10], "stort": [10]},
			{"goer": {"grab": true}, "indtil": "holder", "naert": [20]},
			{"goer": {"peger": Vector3(-7.0, 1.0, -7.2)}, "indtil": 20, "naert": [14], "stort": [14]},
			{"goer": {"grab": true}, "indtil": 3},
			{"goer": {}, "indtil": 200, "naert": [10, 18, 24, 28, 32, 38, 46, 64, 100], "stort": [18, 28, 46, 100]},
		]},
		"rum_pistol": {"fra": Vector3(-4.6, 0, -4.6), "hold": &"pistol", "folk": [[&"kontormand", Vector3(-1.6, 0, -5.6)]], "naer": {"fov": 15.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"attack": true}, "indtil": 30, "naert": [1, 3, 6, 16], "stort": [1, 3]},
			{"goer": {"peger": Vector3(-6.4, 1.5, -7.1)}, "indtil": 24, "naert": [22], "stort": [22]},
			{"goer": {"attack": true}, "indtil": 40, "naert": [1, 4, 14, 38], "stort": [2, 14]},
		]},
		"rum_haglgevaer": {"fra": Vector3(-6.2, 0, -4.3), "hold": &"shotgun", "folk": [[&"kontormand", Vector3(-6.6, 0, -5.9)]], "naer": {"fov": 15.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"attack": true}, "indtil": 60, "naert": [2, 6, 12, 22, 34, 56], "stort": [2, 12, 40]},
			{"goer": {"peger": Vector3(-7.4, 1.0, -7.1)}, "indtil": 30, "stort": [28]},
			{"goer": {"attack": true}, "indtil": 60, "naert": [2, 8, 24, 56], "stort": [2, 24]},
		]},
		"rum_haglgevaer_haenger": {"fra": Vector3(9.4, 0, -4.9), "ser": Vector3(9.6, 0, -7.0), "naer": {"fov": 13.0}, "spil": [
			{"goer": {"peger": &"shotgun"}, "indtil": 24, "naert": [20], "stort": [20]},
			{"goer": {"gaar_til": Vector3(9.5, 0, -6.5)}, "indtil": "fremme"},
			{"goer": {"grab": true}, "indtil": "holder", "naert": [8, 24]},
			{"goer": {}, "indtil": 24, "naert": [20], "stort": [20]},
		]},
		"rum_soempistol": {"fra": Vector3(6.6, 0, -5.0), "hold": &"nail_gun", "folk": [[&"vagt", Vector3(5.4, 0, -5.9)]], "naer": {"fov": 11.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": 20},
			{"goer": {"attack": true}, "indtil": 90, "naert": [30, 80], "stort": [60]},
			{"goer": {"peger": Vector3(5.4, 0.9, -7.2)}, "indtil": 30},
			{"goer": {"attack": true}, "indtil": 40, "naert": [20]},
			{"goer": {"attack": true, "peger": Vector3(6.6, 0.9, -7.2)}, "indtil": 60, "naert": [20, 58], "stort": [58]},
		]},
		"rum_pistoler_ligger": {"fra": Vector3(5.6, 0, 0.2), "ser": Vector3(6.0, 0, -1.6), "naer": {"fov": 13.0}, "spil": [
			{"goer": {"peger": &"pistol"}, "indtil": 24, "naert": [20], "stort": [20]},
			{"goer": {"gaar_til": Vector3(-4.6, 0, -5.9), "peger": Vector3(-4.9, 0.8, -6.9)}, "indtil": "fremme", "stort": [2]},
			{"goer": {"peger": &"pistol"}, "indtil": 24, "naert": [20], "stort": [20]},
			{"goer": {"grab": true}, "indtil": "holder", "naert": [6, 14, 30], "stort": [30]},
		]},
		"rum_sving_gennem_hylde": {"fra": Vector3(8.0, 0, -0.75), "hold": &"barbell", "midt": Vector3(8.0, 0.8, -1.9), "naer": {"fov": 14.0}, "spil": [
			{"goer": {"peger": Vector3(8.0, 1.0, -1.8)}, "indtil": 12, "naert": [10], "stort": [10]},
			{"goer": {"attack": true}, "indtil": _heavy},
			{"goer": {}, "indtil": 120, "naert": [4, 10, 16, 20, 24, 28, 34, 42, 54, 70, 110], "stort": [10, 20, 28, 54, 110]},
		]},
		"rum_kvittering": {"fra": Vector3(-7.6, 0, -4.6), "ser": Vector3(-4, 0, -4.6), "hold": &"aquarium", "folk": [[&"kontormand", Vector3(-4.6, 0, -4.4)]], "i_bredden": 2, "midt": Vector3(-5.4, 0.8, -4.4), "spil": [
			{"goer": {"peger": "mod"}, "indtil": 12, "naert": [10], "stort": [10]},
			{"goer": {"grab": true}, "indtil": 3},
			{"goer": {}, "indtil": "ramt", "naert": [12, 26]},
			{"goer": {}, "indtil": 90, "naert": [1, 6, 14, 30, 60], "stort": [2, 24, 70]},
		]},
		"rum_vaelger_ting": {"fra": Vector3(-6.9, 0, -6.25), "ser": Vector3(-6.9, 0, -7.0), "midt": Vector3(-6.9, 0.9, -6.7), "naer": {"fov": 11.0}, "spil": [
			{"goer": {"peger": &"cash_box"}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"peger": &"laptop"}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"peger": &"hole_punch"}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"peger": &"golf_club"}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"peger": &"cable_reel"}, "indtil": 20, "naert": [18]},
			{"goer": {"peger": &"laptop"}, "indtil": 20, "naert": [18]},
			{"goer": {"grab": true}, "indtil": 6, "naert": [4]},
			{"goer": {}, "indtil": "holder", "naert": [3, 7, 13], "stort": [7]},
			{"goer": {"gaar_til": Vector3(-6.5, 0, -5.2)}, "midt": Vector3(-6.7, 0.9, -6.0), "indtil": 40, "naert": [8, 30], "stort": [30]},
		]},
		# --- things that are unlike each other in use --------------------------------------------------------------------
		"ting_rullebord": {"fra": Vector3(-2.4, 0, -0.6), "ser": Vector3(0, 0, -0.6), "ting": [[&"food_trolley", Vector3(-1.5, 0.02, -0.6), -90.0]], "folk": [[&"kontormand", Vector3(1.0, 0, -0.6)]], "midt": Vector3(-0.2, 0.8, -0.6), "naer": {"fov": 14.0}, "spil": [
			{"goer": {"peger": &"food_trolley"}, "indtil": 12, "naert": [10], "stort": [10]},
			{"goer": {"grab": true, "peger": "mod"}, "indtil": 8, "naert": [6]},
			{"goer": {}, "indtil": 120, "naert": [2, 6, 10, 14, 18, 24, 32, 44, 70, 110], "stort": [6, 14, 24, 44, 110]},
		]},
		"ting_vaegtstang": {"fra": Vector3(-2.6, 0, 6.1), "folk": [[&"kontormand", Vector3(0.4, 0, 5.0)], [&"vagt", Vector3(0.6, 0, 6.2)]], "spil":
			_pick_up(&"barbell", Vector3(-1.9, 0, 5.4)) + _blow([4, 12, 20, 26, 32, 40, 54, 80], [12, 26, 40, 80])},
		"ting_kaede": {"fra": Vector3(5.8, 0, -6.3), "folk": [[&"lagermand", Vector3(3.6, 0, -4.7)]], "spil":
			_pick_up(&"chain", Vector3(6.0, 0, -5.0)) + _blow([4, 10, 16, 20, 26, 40, 60, 90], [10, 20, 40, 90])},
		"ting_tallerkener": {"fra": Vector3(-6.9, 0, -1.7), "folk": [[&"vagt", Vector3(-3.2, 0, -0.6)]], "spil":
			_pick_up(&"plate_stack", Vector3(-6.4, 0, -0.8)) + _throw([4, 14, 20], [14]) + _throw([10, 20], [20]) + _throw([14, 24, 50], [14, 50])},
		"ting_serveringsbakke": {"fra": Vector3(-7.0, 0, 5.2), "folk": [[&"kontormand", Vector3(-3.6, 0, 5.8)]], "spil":
			_pick_up(&"serving_tray", Vector3(-7.0, 0, 5.8)) + _throw([4, 10, 16, 22, 28, 36, 44, 70], [10, 28, 44, 70])},
		"ting_bildaek": {"fra": Vector3(9.0, 0, -3.5), "folk": [[&"kontormand", Vector3(5.6, 0, -3.0)]], "spil":
			_pick_up(&"car_tire", Vector3(8.8, 0, -3.0)) + _throw([6, 14, 22, 30, 38, 50, 70, 110], [14, 30, 50, 110])},
		"ting_madras": {"fra": Vector3(7.9, 0, 5.2), "folk": [[&"lagermand", Vector3(4.4, 0, 5.7)]], "spil":
			_pick_up(&"mattress", Vector3(7.6, 0, 5.7)) + _blow([4, 12, 20, 28, 34, 40, 54, 80], [12, 28, 40, 80])},
		"ting_lagkage": {"fra": Vector3(-6.6, 0, -1.7), "folk": [[&"vagt", Vector3(-3.4, 0, -0.6), {"vred": true}]], "spil":
			_pick_up(&"anniversary_cake", Vector3(-6.4, 0, -1.0)) + _throw([4, 12, 18, 24, 32, 50, 80, 110], [12, 24, 50, 110])},
		"ting_cementsaek": {"fra": Vector3(9.4, 0, -3.6), "folk": [[&"lagermand", Vector3(6.4, 0, -3.1)]], "spil":
			_pick_up(&"cement_bag", Vector3(8.0, 0, -3.1)) + _blow([6, 16, 24, 30, 36, 44, 60, 90], [16, 30, 44, 90])},
		"ting_trykluftflaske": {"fra": Vector3(9.6, 0, -6.4), "folk": [[&"kontormand", Vector3(6.6, 0, -3.2)]], "spil":
			_pick_up(&"air_cylinder", Vector3(8.2, 0, -3.2)) + [
			{"goer": {"attack": true}, "indtil": 60, "naert": [6, 14, 22, 34, 50], "stort": [22, 50]},
			{"goer": {}, "indtil": 60, "naert": [6, 20, 50], "stort": [20, 50]}]},
		# --- the others --------------------------------------------------------------------------------------------------
		"folk_vagt_bag_stol": {"fra": Vector3(-5.6, 0, -3.8), "folk": [[&"vagt", Vector3(-4.2, 0, -4.4), {"hans": &"office_chair"}]], "naer": {"fov": 12.0}, "spil": [
			{"goer": {"peger": "mod", "gaar_til": "mod", "paa_naer": 1.35}, "indtil": 20, "naert": [18], "stort": [18]},
			{"goer": {"attack": true}, "indtil": 3},
			{"goer": {}, "indtil": 20, "naert": [3, 6, 9, 14], "stort": [6]},
			{"goer": {"attack": true}, "indtil": 3},
			{"goer": {}, "indtil": 30, "naert": [6, 10, 20], "stort": [6]},
			{"goer": {"kick": true}, "indtil": 3},
			{"goer": {}, "indtil": 60, "naert": [8, 12, 18, 40], "stort": [12, 18, 40]},
		]},
		"folk_lagermand_kaster": {"fra": Vector3(1.2, 0, 5.2), "ser": Vector3(4, 0, 6), "folk": [[&"lagermand", Vector3(3.6, 0, 5.4), {"vred": true}]], "spil": [
			{"goer": {"peger": "mod"}, "indtil": _his_hands_on_it, "naert": [20], "stort": [20]},
			{"indtil": _he_throws, "naert": [10, 24, 40, 60], "stort": [24, 60]},
			{"indtil": 130, "naert": [10, 24, 32, 40, 48, 60, 90], "stort": [24, 40, 90]},
		]},
		"folk_bange_ringer": {"fra": Vector3(-1.4, 0, -1.6), "folk": [[&"bange", Vector3(1.8, 0, -3.6), {"vred": true}]], "midt": Vector3(1.6, 0.8, -3.9), "naer": {"fov": 23.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": _he_calls, "naert": [10], "stort": [10]},
			{"indtil": 260, "naert": [10, 40, 80, 130, 170, 200, 230], "stort": [40, 80, 130, 200, 230]},
		]},
		"folk_mand_kastes": {"fra": Vector3(-1.0, 0, 1.4), "folk": [[&"kontormand", Vector3(-1.0, 0, 0.3), {"slidt": 0.65}], [&"vagt", Vector3(-0.6, 0, -2.6)]], "midt": Vector3(-0.8, 0.8, -0.6), "naer": {"fov": 20.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": 12, "naert": [10], "stort": [10]},
			{"goer": {"grab": true}, "indtil": "holder", "naert": [14, 26]},
			{"goer": {"peger": "mod"}, "indtil": 20, "naert": [16], "stort": [16]},
			{"goer": {"grab": true}, "indtil": 3},
			{"goer": {}, "indtil": 130, "naert": [6, 12, 18, 24, 32, 44, 64, 110], "stort": [12, 24, 44, 110]},
		]},
		"folk_mand_som_skjold": {"fra": Vector3(-1.0, 0, 1.0), "ting": [[&"trash_bin", Vector3(0.4, 0.02, -2.2), 0.0]], "folk": [[&"kontormand", Vector3(-1.0, 0, -0.1), {"slidt": 0.65}], [&"lagermand", Vector3(-0.8, 0, -2.4)]],
			"midt": Vector3(-0.8, 0.8, -0.8), "naer": {"fov": 20.0}, "spil": [
			{"goer": {"peger": "mod"}, "indtil": 12, "naert": [10], "stort": [10]},
			{"goer": {"grab": true}, "indtil": "holder", "naert": [20]},
			{"goer": {"peger": "mod"}, "sker": _he_minds, "indtil": _his_hands_on_it, "naert": [20], "stort": [20]},
			{"indtil": _he_strikes, "naert": [10]},
			{"indtil": 90, "naert": [10, 24, 34, 40, 46, 52, 62, 80], "stort": [10, 34, 46, 80]},
		]},
	}


# --- pieces ----------------------------------------------------------------------------------------------------------

## Over there, and the mouse on something he can reach.
static func _zone(at: Vector3, id: StringName) -> Array:
	return [{"goer": {"gaar_til": at, "peger": id}, "indtil": "fremme"}, {"indtil": 30, "stort": [28], "naert": [28]}]


## Twelve pictures `every` ticks from the bot's first blow or throw at somebody.
static func _fight(style: Bot.Style, a_seed: int, every: int) -> Array:
	return [{"bot": [style, a_seed], "indtil": _comes_to_blows}, {"indtil": every * 11, "naert": range(0, every * 12, every), "stort": range(every, every * 12, every * 2)}]


static func _comes_to_blows(r: RoomRun) -> bool:
	var o := r.foe()
	return o != null and r.room.player.runner.active() and o.global_position.distance_to(r.room.player.global_position) < 2.4


## With the mouse on it he takes it, and carries it to where he will use it.
static func _pick_up(id: StringName, to: Vector3) -> Array:
	return [{"goer": {"peger": id}, "indtil": 12, "naert": [10], "stort": [10]},
		{"goer": {"grab": true}, "indtil": 8, "naert": [7]},
		{"goer": {}, "indtil": "holder", "naert": [5]},
		{"goer": {"gaar_til": to, "peger": "mod"}, "indtil": "fremme", "naert": [16], "stort": [16]},
		{"indtil": 10}]


## The hard one, right up in front of him.
static func _blow(naert: Array, stort: Array) -> Array:
	return [{"goer": {"gaar_til": "mod", "paa_naer": 1.6, "peger": "mod"}, "indtil": "fremme"}, {"goer": {"attack": true}, "indtil": _heavy}, {"goer": {}, "indtil": naert.max(), "naert": naert, "stort": stort}]


static func _throw(naert: Array, stort := []) -> Array:
	return [{"goer": {"grab": true, "peger": "mod"}, "indtil": 3}, {"goer": {}, "indtil": naert.max(), "naert": naert, "stort": stort}]


static func _heavy(r: RoomRun) -> bool: return r.room.player.runner.heavy
static func _his_hands_on_it(r: RoomRun) -> bool: return r.foe().held != null
static func _he_throws(r: RoomRun) -> bool: return r.foe().runner.active()
static func _he_calls(r: RoomRun) -> bool: return r.foe().brain is TimidBrain and (r.foe().brain as TimidBrain).calling()
static func _he_strikes(r: RoomRun) -> bool: return r.foe().runner.active()
static func _next(r: RoomRun) -> void: (r.room as Storeroom).next_wave()


static func _he_minds(r: RoomRun) -> void:
	r.foe().passive = false
