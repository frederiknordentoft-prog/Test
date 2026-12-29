class_name Harm
## What a blow does to a thing, and to what stands there for good: how much of it is used up, and how that looks. A thing's
## own blows wear it as its list says (Prop.hp); this is what is done to it.

## By Defs.Mat, N·s: a blow no harder than the first leaves next to nothing, and the second is what it takes in all, for 3 kg that last 4 blows.
const GIVES: Array[float] = [12.0, 20.0, 3.0, 5.0, 8.0, 4.0, 15.0, 5.0]
const TAKES: Array[float] = [300.0, 400.0, 40.0, 60.0, 130.0, 70.0, 350.0, 50.0]
const LEAVES := 0.25                   ## but so much of what is over SOFT_NS is left in it from any blow: with patience everything goes to pieces
const SOFT_NS := 4.0
const BIG := Vector2(0.6, 2.0)         ## what is lighter and what is heavier takes so many times that, at least and at most
const LASTS := Vector2(0.6, 1.8)       ## and what soon wears out and what never does
const FIST := 0.8                      ## how hard a fist is, or a man who comes flying; a thing is as hard as its bite
const SOLE := 0.7
const BLAST := 1.5
const BACK := 0.5                      ## so much of the blow what he struck with gets back from what it met
const WORN: Array[float] = [0.35, 0.7] ## from here on it is seen to be damaged, and badly so
const SCARS := 8                       ## no more marks than that on one thing
const SCAR_M := Vector2(0.05, 0.13)    ## and so wide, from the lightest blow to the hardest

static var _scar: BoxMesh
static var _colors := {}               ## id -> the colour there is most of on it
static var _inks := {}


static func clear() -> void:
	_scar = null
	_inks.clear()
	_colors.clear()


## How hard what struck was.
static func hardness(e: HitEvent) -> float:
	if e.blast:
		return BLAST
	if e.shot:
		return e.hurt
	if e.prop:
		return (e.prop as Prop).def.bite
	var by := Actor.fist_of(e)
	return SOLE if by and by.id == &"kick" else FIST


## What of it a blow uses up, 1: all.
static func done(ns: float, mat: Defs.Mat, takes: float) -> float:
	return maxf(maxf(ns - GIVES[mat], (ns - SOFT_NS) * LEAVES), 0.0) / takes


static func takes(d: PropDef) -> float:
	return (d.tough if d.tough > 0.0 else TAKES[d.material]) * clampf(sqrt(d.mass_kg / 3.0), BIG.x, BIG.y) * clampf(sqrt(d.durability_hits / 4.0), LASTS.x, LASTS.y)


## The colour there is most of on it: that is what flies off.
static func color_of(p: Prop) -> Color:
	if _colors.has(p.def.id):
		return _colors[p.def.id]
	var much := {}
	for n in p.find_children("*", "MeshInstance3D", true, false):
		var mi := n as MeshInstance3D
		if mi.mesh == null or ["Wear", "Mount", "Torn", "Scar"].any(func(s: String) -> bool: return mi.name.begins_with(s)):
			continue
		for i in mi.mesh.get_surface_count():
			var m := mi.mesh.surface_get_material(i) as BaseMaterial3D
			if m == null:
				continue
			var a := mi.mesh.surface_get_arrays(i)
			var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
			var at: PackedInt32Array = a[Mesh.ARRAY_INDEX] if a[Mesh.ARRAY_INDEX] else PackedInt32Array(range(v.size()))
			var area := 0.0
			for k in range(0, at.size() - 2, 3):
				area += (v[at[k + 1]] - v[at[k]]).cross(v[at[k + 2]] - v[at[k]]).length()
			much[m.albedo_color] = float(much.get(m.albedo_color, 0.0)) + area
	var best: Color = ImpactFx.COLOR[p.def.material]
	var most := 0.0
	for c: Color in much:
		if much[c] > most:
			most = much[c]
			best = c
	_colors[p.def.id] = Color(best, 1.0)
	return _colors[p.def.id]


## A dark square where the blow landed, flat on what it struck. `hard`: 0..1.
static func scar(on: Node3D, at: Vector3, out: Vector3, color: Color, hard: float) -> void:
	if _scar == null:
		_scar = BoxMesh.new()
		_scar.size = Vector3(1.0, 1.0, 0.2)
	var ink := Color(color.darkened(0.55), 1.0)
	if not _inks.has(ink):
		var m := StandardMaterial3D.new()
		m.albedo_color = ink
		m.roughness = 1.0
		_inks[ink] = m
	var old := on.find_children("Scar*", "MeshInstance3D", false, false)
	if old.size() >= SCARS:
		old[0].free()
	var mi := MeshInstance3D.new()
	mi.name = "Scar"
	mi.mesh = _scar
	mi.material_override = _inks[ink]
	mi.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	on.add_child(mi, true)
	var x := out.cross(Vector3.UP if absf(out.y) < 0.9 else Vector3.RIGHT).normalized()
	mi.global_transform = Transform3D(Basis(x, out.cross(x), out).rotated(out, float(old.size()) * 1.1).scaled_local(Vector3.ONE * lerpf(SCAR_M.x, SCAR_M.y, hard)), at)


## A box of something goes to pieces: flat ones, off along `v`.
static func to_bits(room: Node3D, at: Transform3D, size: Vector3, color: Color, many: int, v: Vector3) -> void:
	var rng := RandomNumberGenerator.new()
	rng.seed = int(at.origin.x * 100.0) + int(at.origin.z * 1000.0)
	var m := StandardMaterial3D.new()
	m.albedo_color = color
	m.roughness = 0.9
	for i in many:
		var bm := BoxMesh.new()
		bm.size = Vector3(size.x * rng.randf_range(0.3, 0.5), 0.02, size.z * rng.randf_range(0.3, 0.5)).max(Vector3(0.08, 0.02, 0.08))
		bm.material = m
		var mi := MeshInstance3D.new()
		mi.mesh = bm
		var c := CollisionShape3D.new()
		c.shape = BoxShape3D.new()
		(c.shape as BoxShape3D).size = bm.size
		var b := RigidBody3D.new()
		b.mass = 0.3
		b.collision_layer = Layers.DEBRIS
		b.collision_mask = Layers.WORLD | Layers.PROPS
		b.add_child(mi)
		b.add_child(c)
		room.add_child(b)
		b.global_transform = at * Transform3D(Basis.from_euler(Vector3(rng.randf(), rng.randf(), rng.randf()) * TAU), size * Vector3(rng.randf_range(-0.35, 0.35), rng.randf_range(-0.35, 0.35), rng.randf_range(-0.35, 0.35)))
		b.reset_physics_interpolation()
		b.linear_velocity = v * rng.randf_range(0.4, 1.1) + Vector3(rng.randf_range(-1.2, 1.2), rng.randf_range(0.6, 2.4), rng.randf_range(-1.2, 1.2))
		b.angular_velocity = Vector3(rng.randf_range(-8.0, 8.0), rng.randf_range(-8.0, 8.0), rng.randf_range(-8.0, 8.0))
		DebrisBudget.add(b)
