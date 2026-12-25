class_name PropBreaker
## Turns a thing into its parts: loose props that can be picked up again, and small pieces that disappear.


## Gives the part that stays in the hand of whoever held it, if any.
static func shatter(p: Prop, v: Vector3, by: Node3D) -> Prop:
	var held := p.holder != null
	var parts := shatter_all(p, v, by)
	return parts[0] if held and not parts.is_empty() else null


static func shatter_all(p: Prop, v: Vector3, by: Node3D) -> Array[Prop]:
	var parts: Array[Prop] = []
	if p.state == Defs.PropState.BROKEN:
		return parts
	var room := p.get_parent() as Node3D
	var xf := p.global_transform
	p.set_state(Defs.PropState.BROKEN)
	for t in p.traits:
		t.on_break(xf.origin, v)
	var buries := p.has_trait(&"PIN")      # its pieces stay lying on whoever is under it
	var rng := RandomNumberGenerator.new()
	rng.seed = hash(p.def.id) + int(xf.origin.x * 100.0)
	for i in p.def.breaks_into.size():
		var part := PropRegistry.spawn(p.def.breaks_into[i])
		var at := p.get_node_or_null("Part%d" % (i + 1)) as Node3D
		room.add_child(part)
		if part.is_anchored():
			part.come_loose()
		part.global_transform = (at.global_transform if at else xf.translated(Vector3.UP * 0.1 * i)).orthonormalized()
		part.reset_physics_interpolation()
		part.instigator = by
		part.linear_velocity = v + Vector3(rng.randf_range(-1.0, 1.0), rng.randf_range(0.8, 2.0), rng.randf_range(-1.0, 1.0))
		part.angular_velocity = Vector3(rng.randf_range(-5.0, 5.0), rng.randf_range(-5.0, 5.0), rng.randf_range(-5.0, 5.0))
		parts.append(part)
	var pieces := PropRegistry.spawn_broken(p.def.id)
	if pieces:
		room.add_child(pieces)
		pieces.global_transform = xf
		pieces.reset_physics_interpolation()
		for c in pieces.get_children():
			var b := c as RigidBody3D
			if b == null:
				continue
			b.collision_layer = Layers.DEBRIS
			b.collision_mask = Layers.WORLD | Layers.PROPS | (Layers.RAGDOLL if buries else 0)
			b.linear_velocity = v * rng.randf_range(0.5, 1.2) + Vector3(rng.randf_range(-1.8, 1.8), rng.randf_range(0.5, 2.8), rng.randf_range(-1.8, 1.8))
			b.angular_velocity = Vector3(rng.randf_range(-9.0, 9.0), rng.randf_range(-9.0, 9.0), rng.randf_range(-9.0, 9.0))
			DebrisBudget.add(b)
	Events.prop_broken.emit(p, by)
	p.queue_free()
	return parts
