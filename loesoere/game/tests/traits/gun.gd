extends TestCase
## Loaded, a press sends something out of it that lands where a blow would never get to. Without the trait, or empty, the same thing only
## strikes, and in an opponent's hands it is a club. See also T30.

var _shots := 0
var _blows := 0


func run() -> void:
	Events.hit_landed.connect(_note)
	var ids := PropRegistry.ids().filter(func(i: StringName) -> bool: return PropRegistry.get_def(i).traits.has(&"GUN"))
	ok(ids.size() >= 1, "intet kan skyde")
	for id: StringName in ids:
		await _far(id)
		await _in_their_hands(id)
	Events.hit_landed.disconnect(_note)


func _note(e: HitEvent) -> void:
	_shots += int(e.shot)
	_blows += int(e.prop != null and not e.shot)


func _far(id: StringName) -> void:
	for how: String in ["ladt", "tom", "uden GUN"]:
		await fresh(Vector3(0, 0, -3.0))
		var pr: Prop
		if how == "uden GUN":
			pr = await give_with(id, [&"FAST"])
		else:
			pr = await give(id)
		if how == "tom":
			unload(pr)
		_shots = 0
		from_now()
		await tap("attack")
		await frame(40)
		ok((_shots > 0) == (how == "ladt") and (seen(&"GUN") > 0) == (how == "ladt"), "%s, %s: %d træf på 3 m" % [id, how, _shots])
		ok((room.opponent.taken_ns > 0.0) == (how == "ladt"), "%s, %s: det tog %.0f af ham på 3 m" % [id, how, room.opponent.taken_ns])


## He takes it by the barrel, as it were.
func _in_their_hands(id: StringName) -> void:
	await fresh(Vector3(0, 0, -1.6))
	var o := room.opponent
	var pr := room.put(id, START + Vector3(0, 1, -1))
	await frame()
	ScenarioRun.arm(o, pr)
	o.passive = false
	room.player.max_ns = 1e6
	_shots = 0
	_blows = 0
	await frame(600)
	ok(_blows > 0 and _shots == 0, "%s: kontormanden slår %d gange og skyder %d med den" % [id, _blows, _shots])
