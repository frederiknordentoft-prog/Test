extends TestCase
## BLIND: for two seconds he does not know where anybody is.

func run() -> void:
	await _hits("attack", Vector3(0, 0, -1.4), 9)
	await _hits("grab", Vector3(0, 0, -3.6), 9)
	await _hits("grab", Vector3(0, 0, -3.6), 1)
	await _strikes_at_nobody()
	await _with_shock()


func _hits(button: String, foe: Vector3, lasts: int) -> void:
	var how := "%s, holder %d" % [button, lasts]
	await fresh(foe)
	var o := room.opponent
	await give_with(&"potted_plant", [&"BLIND"], lasts)
	from_now()
	await tap(button)
	var blind := 0
	var saw := false
	for i in 240:
		await frame()
		blind += int(o.blind_s > 0.0)
		saw = saw or o.blind_s > 0.0 and o.sees_enemy()
	ok(absi(blind - 120) <= 10, "%s: han var blind i %d ticks, skal være 2 s" % [how, blind])
	ok(not saw, "%s: han så spilleren alligevel" % how)
	ok(seen(&"BLIND") == 1, "%s: trækket viste sig %d gange" % [how, seen(&"BLIND")])
	ok(o.sees_enemy(), "%s: han fik ikke synet igen" % how)


## The player walks round behind him: he does not turn after him until he can see again.
func _strikes_at_nobody() -> void:
	await fresh(Vector3(0, 0, -1.4))
	var o := room.opponent
	await give_with(&"potted_plant", [&"BLIND"])
	await tap("attack")
	await frame(30)
	o.passive = false
	o._cool = 9999
	room.player.global_position = o.global_position + Vector3(0, 0, -2.5)
	await frame(40)
	var to := (room.player.global_position - o.global_position).slide(Vector3.UP).normalized()
	ok(o.blind_s > 0.0 and o.facing().dot(to) < 0.5, "blind fandt han alligevel spilleren")
	await frame(110)
	to = (room.player.global_position - o.global_position).slide(Vector3.UP).normalized()
	ok(o.is_down() or o.facing().dot(to) > 0.8, "han fandt ham ikke igen, da han kunne se")


func _with_shock() -> void:
	await fresh(Vector3(0, 0, -3.6))
	await give_with(&"potted_plant", [&"BLIND", &"SHOCK"], 1)
	from_now()
	await tap("grab")
	await frame(40)
	ok(room.opponent.blind_s > 0.0 and room.opponent.shock_s > 0.0, "projektoren: blind %.1f s, stød %.1f s" % [room.opponent.blind_s, room.opponent.shock_s])
	room.restart()
	await frame(40)
	ok(room.player.doing == Player.Do.FREE, "rummet kom ikke i gang igen")
