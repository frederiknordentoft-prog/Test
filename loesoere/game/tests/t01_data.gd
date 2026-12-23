extends TestCase
## T1: every definition is whole, its parts exist, its scene has the markers its grip needs, and no two things are alike.


func run() -> void:
	var seen := {}
	var cross := AttackLib.get_attack(&"cross").impulse_ns
	var listed := _csv()
	for id: StringName in PropRegistry.ids():
		var d := PropRegistry.get_def(id)
		for e in d.validate():
			ok(false, "%s: %s" % [id, e])
		for b in d.breaks_into:
			ok(PropRegistry.has_def(b), "%s går i stykker til %s, som ikke findes" % [id, b])
		for t in d.traits:
			ok(ResourceLoader.exists("res://scripts/traits/%s.gd" % String(t).to_lower()), "%s har trækket %s, som ikke er lavet" % [id, t])
		if not ok(ResourceLoader.exists(PropRegistry.scene_path(id)), "%s mangler sin scene" % id):
			continue
		ok(ResourceLoader.exists(PropRegistry.BROKEN % [id, id]), "%s mangler sin knækkede scene" % id)
		var p := PropRegistry.spawn(id)
		ok(p.def == d, "%s: scenen peger på en anden definition" % id)
		ok(p.get_node_or_null("GripA") != null, "%s mangler GripA" % id)
		if d.grip in [Defs.Grip.LONG, Defs.Grip.WIDE, Defs.Grip.OVERHEAD, Defs.Grip.PUSH, Defs.Grip.SHIELD]:
			ok(p.get_node_or_null("GripB") != null, "%s mangler GripB" % id)
		ok(not p.find_children("*", "CollisionShape3D", false).is_empty(), "%s har ingen form" % id)
		p.free()
		if d.grip != Defs.Grip.PUSH:
			if ok(d.light != null and d.heavy != null, "%s mangler et angreb" % id):
				for a: AttackDef in [d.light, d.heavy]:
					ok(AttackLib.for_prop(a, d).impulse_ns >= cross, "%s slår svagere end cross med %s" % [id, a.id])
		if not listed.has(id):
			continue          # what is left of something does not count among the things
		var pair := Array(d.traits.map(func(x: StringName) -> String: return String(x)))
		pair.sort()
		var key := "%s %s" % [d.grip, pair]
		ok(not seen.has(key), "%s og %s har samme greb og samme to træk" % [id, seen.get(key)])
		seen[key] = id
		var row: Dictionary = listed[id]
		ok(is_equal_approx(d.mass_kg, float(row["kg"])) and Defs.Grip.keys()[d.grip] == row["greb"] and d.price_kr == int(row["pris_kr"])
			and d.durability_hits == int(row["slag"]) and "+".join(d.traits) == row["traek"], "%s passer ikke med objects.csv" % id)
	fact("%d definitioner, %d af dem fra listen på %d" % [PropRegistry.ids().size(), seen.size(), listed.size()])
	ok(seen.size() >= 5, "der er kun %d ting" % seen.size())


func _csv() -> Dictionary:
	var out := {}
	var lines := FileAccess.get_file_as_string("res://data/objects.csv").strip_edges().split("\n")
	var head := lines[0].strip_edges().split(";")
	for l in lines.slice(1):
		var cells := l.strip_edges().split(";")
		var row := {}
		for i in head.size():
			row[head[i]] = cells[i]
		out[StringName(cells[0])] = row
	return out
