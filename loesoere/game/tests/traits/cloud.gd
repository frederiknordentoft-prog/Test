extends TestCase
## CLOUD: thrown or gone to pieces it hangs in the air for five seconds, and nobody sees through it.

func run() -> void:
	await _shows("grab", Vector3(0, 0, -3.6), 9)
	await _shows("grab", Vector3(0, 0, -3.6), 1)
	await _shows("grab", Vector3.INF, 9)
	await _shows("attack", Vector3(0, 0, -1.4), 1)
	await _again()
	await _with_soil()
	await _restarted()


func _clouds() -> int:
	return tree.get_nodes_in_group("clouds").size()


func _shows(button: String, foe: Vector3, lasts: int) -> void:
	var how := "%s, mål %s, holder %d" % [button, foe, lasts]
	await fresh(foe)
	await give_with(&"potted_plant", [&"CLOUD"], lasts)
	from_now()
	await tap(button)
	var hung := 0
	var hid := false
	for i in 420:
		await frame()
		hung += int(_clouds() > 0)
		if i > 0 and _clouds() > 0 and not hid:
			var c := tree.get_nodes_in_group("clouds")[0] as Cloud
			hid = Cloud.hides(c.global_position + Vector3.LEFT * 3.0, c.global_position + Vector3.RIGHT * 3.0)
	ok(seen(&"CLOUD") == 1, "%s: trækket viste sig %d gange" % [how, seen(&"CLOUD")])
	ok(hid, "%s: man kan se gennem skyen" % how)
	ok(absi(hung - 300) < 8, "%s: skyen hang i %d ticks, skal være 5 s" % [how, hung])


## Picked up and thrown once more it does it once more; a blow that it stands up to gives none.
func _again() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var p := await give_with(&"potted_plant", [&"CLOUD"])
	from_now()
	await tap("attack")
	await frame(40)
	ok(seen(&"CLOUD") == 0, "et slag, den holdt til, gav en sky")
	for i in 2:
		if room.player.held == null:
			room.player._hold(p)
		await frame(14)
		await tap("grab")
		await frame(90)
	ok(seen(&"CLOUD") == 2, "to kast gav %d skyer" % seen(&"CLOUD"))


## A bag of flour: he stands in it and sees nothing, and strikes no better for it.
func _with_soil() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"CLOUD", &"BLIND"], 1)
	from_now()
	await tap("grab")
	await frame(40)
	ok(seen(&"CLOUD") == 1 and seen(&"BLIND") == 1 and room.opponent.blind_s > 0.0, "melposen: sky %d, blind %d" % [seen(&"CLOUD"), seen(&"BLIND")])


func _restarted() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"CLOUD"], 1)
	await tap("grab")
	await frame(30)
	room.restart()
	await frame(5)
	ok(_clouds() == 0, "skyen overlevede, at rummet begyndte forfra")
