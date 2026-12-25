class_name AttackLib
## Finds attacks by id and scales a grip's attack by the mass of the thing.

const REF := {Defs.Grip.ONE_HAND: 3.0, Defs.Grip.LONG: 2.5, Defs.Grip.WIDE: 12.0, Defs.Grip.OVERHEAD: 15.0, Defs.Grip.SHIELD: 14.0, Defs.Grip.PUSH: 15.0}
const DIR := "res://data/attacks/"
static var _cache := {}
static var _scaled := {}


static func get_attack(id: StringName) -> AttackDef:
	if not _cache.has(id):
		_cache[id] = load(DIR + id + ".tres") as AttackDef
	return _cache[id]


static func clear() -> void:
	_cache.clear()
	_scaled.clear()


static func all_ids() -> PackedStringArray:
	var out := PackedStringArray()
	for f in ResourceLoader.list_directory(DIR):
		if f.ends_with(".tres"):
			out.append(f.get_basename())
	return out


static func for_prop(base: AttackDef, prop: PropDef) -> AttackDef:
	var key := "%s|%s|%s" % [base.id, prop.id, &"FAST" in prop.traits]
	if _scaled.has(key):
		return _scaled[key]
	var r := sqrt(prop.mass_kg / float(REF[prop.grip]))
	var d := base.duplicate() as AttackDef
	if base.impulse_ns > 0.0:
		d.impulse_ns = maxf(base.impulse_ns * clampf(r, 0.9, 1.6), get_attack(&"cross").impulse_ns)
	var speed := clampf(r, 0.8, 1.4)
	if &"FAST" in prop.traits:
		speed *= 0.7
	d.windup = maxi(roundi(base.windup * speed), 3)
	d.recovery = maxi(roundi(base.recovery * speed), 4)
	_scaled[key] = d
	return d
