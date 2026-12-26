class_name Turns
## The token the opponents in a room share. At most two are at it at a time, from the windup until it is over, throws too,
## and no two blows land so close together that the first dodge or parry does not leave time for the next.

const MOST := 2
const APART := 12                ## ticks
const ANSWERS := 7               ## and so long he has, from he has himself again, before the next one lands
const TOUCHES_M := 0.3           ## what is thrown is there so far from the middle of him


static func others(o: Opponent) -> Array[Opponent]:
	var out: Array[Opponent] = []
	for n in o.get_tree().get_nodes_in_group("opponents"):
		if n != o and not (n as Opponent).is_down():
			out.append(n)
	return out


## May he begin something that lands in so many ticks?
static func may(o: Opponent, lands_in: int) -> bool:
	var at_it := 0
	for a in others(o):
		at_it += int(a.runner.active() or a.sent_ticks > 0)
		if a.lands_in() < INF and absf(a.lands_in() - lands_in) < APART:
			return false
	return at_it < MOST


## Held up by a blow he took himself, somebody else's can come to land with his: the later one waits with his arm back.
static func waits(o: Opponent) -> bool:
	var mine := o.lands_in()
	var on := (o.enemy as Player).helpless() if o.enemy is Player else 0
	if on > 0 and mine < on + ANSWERS:         # not when he has himself, or the arm would never come
		return true
	for a in others(o):
		var his := a.lands_in()
		if his < INF and mine - his < APART and (mine > his or mine == his and o.get_instance_id() > a.get_instance_id()):
			return true
	return false
