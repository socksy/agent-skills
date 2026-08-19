# Clojure Philosophy: A Synthesis for Systems Thinkers

A reference document synthesizing Rich Hickey and the broader Clojure community's design philosophy,
distilled for application to any programming language or system design problem.

*Generated from transcripts of ~40 talks covering 2008–2023.*

---

## Section 1: Overall Synthesis — The Unified Philosophy

Every talk in this collection circles the same problem from a different angle: programmers keep making things harder than they need to be. Not because they're careless, but because the default tools, frameworks, and mental models of mainstream software development are optimized for the wrong things.

The common thread is a distinction between what's *inherent* in a problem and what's *introduced* by our solutions. Rich Hickey calls this inherent vs. incidental complexity — "Latin for not your fault" vs. "Latin for your fault." Stuart Halloway's debugging talks make the same cut between a failure and its actual cause. The names differ; the diagnosis is the same. Most of the difficulty in building and maintaining software is self-inflicted.

**The core error is entangling things that should be separate.**

This manifests in many forms. In the small: braiding state and identity together in mutable objects. In the large: conflating the language of communication between services with the implementation language inside them. In data modeling: treating information as a mutable place rather than an accumulation of immutable facts. In API design: conflating "change" with "breakage" when they're two fundamentally different things. Hickey's word for this is "complecting" — weaving separate concerns into a knot. All complexity, in the technical sense, comes from this.

One of the most consequential forms of complecting is **treating information as a place rather than a fact.** Hickey names this anti-pattern **PLOP — Place-Oriented Programming**. You can tell it's happening any time new information replaces old information: an UPDATE statement, an assignment to a field, a cache line overwritten. PLOP made sense when a machine had four kilowords of memory and a five-megabyte disk cost thousands of dollars. That constraint is gone, but the habit isn't.

When you model data as a mutable variable — a cell that gets overwritten — you've collapsed four distinct concepts into one: identity (the thing being tracked), value (what's true about it now), state (the value of an identity at a point in time), and time (when that became true). Traditional databases do this. Object-oriented systems do this. Most REST APIs do this. You update records. You patch resources. You mutate state. And then you spend enormous energy managing the consequences: cache invalidation, concurrency locks, audit trails, event logs — all of which are workarounds for the fact that you threw away information that you needed.

Hickey's deepest point is that facts don't change. Bill Clinton was president. That remains true even after someone else became president. The correct model is accretion: new facts accumulate; old facts remain. This isn't a Clojure-ism. It's how history works, how science works, how ledgers work. Hickey's read on "big data" is that a large part of it exists because companies discovered their databases had been throwing information away, and the only place it survived was in log files — which are, in his words, "full of crap." The logs weren't the right model; they were just the only place that hadn't overwritten anything. The right model is a database that accretes facts.

Once you accept that, immutability follows naturally. If facts are permanent, values are immutable. Immutable values can be shared freely — across threads, processes, languages — without coordination. The entire class of concurrency bugs isn't solved; it evaporates, because there's nothing to coordinate over. You don't lock a fact. Guy Steele makes a related point from the parallelism direction: the accumulator — "first I'll set sum to zero" — is a sequential design pattern, and the fix is to stop writing loops that accumulate and instead express the computation as divide-and-conquer with an associative combining operation, so the implementation has the "wiggle room" to run it however it likes. Immutable data is what makes that restructuring safe.

**Immutability is only practical because of persistent data structures.** A naive reading of "never mutate" suggests copying the whole collection on every change, which would be ruinous. Persistent data structures avoid this. They're implemented as trees (specifically, bit-mapped hash tries with ~32-way branching) where an "update" produces a new root that shares almost all of its structure with the old one — only the path from root to the changed node is copied. The result: an update on a map of a million entries touches roughly `log₃₂(1M) ≈ 4` nodes, not a million. Old and new versions coexist; both are valid; neither is corrupted by the other. This is the engineering breakthrough that lets you treat data the way the philosophy says you should. Without structural sharing, immutability is a slogan. With it, immutability is the cheap default. What it buys: lock-free concurrent reads, snapshot semantics for free, time-travel debugging (every prior value is still a valid value), trivial undo, safe sharing across thread/process boundaries, and the ability to take a "photo" of state at any moment without freezing the system to do it. Most modern languages now ship persistent or persistent-ish collections (Scala's `Vector`, Java's `List.of` + Vavr, Rust's `im` crate, Immutable.js, Python's `pyrsistent`). The mechanism is portable; only the defaults differ.

**Simplicity is a precise technical term, not an aesthetic preference.**

Hickey defines "simple" with unusual care: one fold, one braid, one concern. A simple thing does one thing. Complexity is what happens when you weave two concerns together into a knot — what he calls "complecting." The knot isn't just aesthetically displeasing; it's cognitively expensive. Humans can hold roughly seven things in working memory. When two concepts are braided together, loading one forces loading the other. Enough braiding and you can no longer reason about the system at all.

This is why the simple/easy distinction matters. Easy means nearby, familiar, low-friction to use *right now*. Simple means few entanglements, which enables reasoning, which enables change. These pull in opposite directions. The frameworks and ORMs and "batteries included" approaches that feel easy impose enormous hidden complexity — and you discover it when you try to change something. Real agility (not process-agility, not standup-agility) comes from structural simplicity. You cannot refactor your way out of a fundamentally entangled design.

**Design is pulling things apart.**

The instinct of most programmers is to add structure. Design, in this philosophy, is the opposite: finding the places where two things are unnecessarily joined and separating them. Stuart Sierra's component system captures one concrete expression of this: if your database connection, HTTP server, and background job scheduler are all entangled in global mutable state, you can't test them in isolation and you can't swap implementations. Replace global mutable state with records that carry their dependencies explicitly, and suddenly you can start and stop subsystems, test with in-memory fakes, and reason about initialization order.

**Transducers are the canonical worked example of decomplecting.** Most languages implement `map`, `filter`, and `mapcat` separately for every container type: there's a `map` for lists, another for streams, another for observables, another for channels, another for async iterables. Each rewrite re-entangles three concerns: the *transformation* (what you're doing to each element), the *source* (where elements come from), and the *context* (how the process is driven — eagerly into a collection, lazily, or asynchronously over a channel). Transducers pull these apart. A transducer is a transformation expressed without reference to source or context: it takes a "reducing function" (a step, plus an init and a completion arity, with an early-termination signal) and returns a modified one. You compose transducers with ordinary function composition. The same composed transformation can then be applied to a collection, a lazy sequence, a channel, an observable, or a reduction — the *context* supplies the step function and the source. The payoff is concrete: Hickey inverts Perlis — a hundred functions on *no* data structure at all — no intermediate collections between pipeline stages, and one implementation of `map` instead of N. The principle generalizes far beyond Clojure: any time you find yourself writing the same transformation logic against different containers, the transformation and the container are complected, and you can separate them.

Stuart Halloway's debugging talks apply the same idea to investigation: state the problem precisely and separately from your assumptions about it, change one thing at a time, and write everything down. His point about the REPL is that the feedback loop only helps if the code is made of values — "REPL plus imperative gives you faster spaghetti; REPL plus functional gives you faster bricks." That is the practical reason to prefer functions that return data you can look at over functions whose only output is a side effect.

**Every interface is a social contract.**

Hickey's *Spec-ulation* says it directly: "it's a social thing." The moment you expose an interface, people you've never met build on it — the user base of a library is open and unknown. Narrowing what you accept, or reducing what you provide, breaks them. He formalizes as the complete set of safe changes: **accretion** (provide more), **relaxation** (require less), and **fixation** (correct clearly wrong behavior without changing what's provided or required). That's it. Every other change — requiring more, providing less, repurposing a name for something incompatible — is breakage. The point isn't that you must never break anything; it's that "change" as a concept hides this distinction, and tools like semantic versioning launder breakage as routine maintenance. Once you name the three safe moves, the temptation to "just rename it" loses its disguise.

This applies inside a single system as much as between systems. If your internal services make hard assumptions about the shape of data they receive, every schema change is a migration event. If your information model is associative — maps of named fields rather than ordered positional structs — adding a new field affects nothing. Old consumers see what they need; new consumers see the rest. Order dependencies (positional arguments, ordered tuple protocols, positional CSV columns) are fragility baked into the interface.

Hickey's "Language of the System" argument is that a system is made of protocols, formats, and simple services, and that choosing the format data takes on the wire is as important a decision as choosing a programming language — every wire-level technology that survived (HTTP, JSON, SQL, queues) is data, and every one that tried to put objects or procedure calls on the wire (CORBA, RMI, DCOM) is gone. Keep transforming, moving, routing, and remembering as separate services; put queues between them so producers don't need to know who the consumers are or whether they're up; design for distributed error modes because they're the only error modes.

**The hardest problems aren't technical.**

Alan Kay distinguishes invention from innovation and argues that most of what the industry calls progress is just packaging existing ideas in more marketable forms. Real invention requires a long horizon — decades, not quarters — and most organizations aren't set up for it. PARC's trick was to buy its way into the future: build machines that cost what a machine fifteen years out would cost, so you could find out what it's like to live there.

This sounds removed from backend systems design, but the implication is direct: architecture decisions compound over years. Hickey's graph of this (deliberately drawn with no numbers) is that the easy choice is fast at first and the simple choice overtakes it, and the crossover arrives sooner than you think. Hickey's hammock-driven development makes the same point from the other direction: the cheapest place to fix a bug is before you write the code. Bugs that survive to production are almost never typos; they're misconceptions baked in at design time. Tests catch implementation errors; they can't catch design errors. Only thinking catches design errors.

**The integrated picture.**

Everything connects. Immutable values enable safe sharing. Safe sharing enables parallelism. Parallelism enables scale. Simplicity (separated concerns) enables reasoning. Reasoning enables confident change. Confident change is what real agility means.

The data model sets the trajectory. A system built on mutable state in the middle — records that get updated in place, objects that carry identity and value together — will fight you at every scale. A system built on accumulated facts, immutable values, and functions that transform them will compose, parallelize, and evolve in ways that surprise you pleasantly rather than painfully.

None of this is Clojure-specific. Clojure is a particular embodiment of these principles — but the principles predate Clojure, survive any language, and apply equally to a Go service, a Postgres schema, a Kafka topic design, or a REST API contract.

---

## Section 2: Per-Speaker Teachings

### Rich Hickey

Hickey's central contribution is a set of distinctions so fundamental that once you see them, you can't unsee them. Simple vs. easy. Values vs. places. Information vs. process. Inherent vs. incidental complexity. Each distinction sounds obvious stated plainly, and yet nearly every mainstream framework and language default violates them.

The simple/easy distinction is the one most worth sitting with. Easy is relative to you: your training, your tools, your familiarity. Simple is objective: a thing with one fold, one concern. These routinely trade off against each other. "gem install hairball" is easy. CRUD with an ORM is easy. They're both enormously complex — in the technical sense of having many braided concerns. The price of that complexity is paid when you try to change something. By then, the "easy" choice has become an expensive constraint.

The values/places distinction is where his philosophy of information lives. In "Are We There Yet?" he borrows two lines from Alfred North Whitehead — "there's no such thing as a mutable object; we've invented them, we need to uninvent them" and "there's a becoming of continuity" — and then says explicitly, "I am not restating Whitehead. I'm making this up now." (Later, asked about it, he said Whitehead wasn't an inspiration for Clojure; the connection was noticed after the fact.) The model is his own: an identity (Fred, the river) is not a thing that changes; it's a label we attach to a causally-related sequence of immutable values over time. Time is the succession of those values, not a dimension the values sit in.

This isn't just philosophical musing. It has direct design consequences. If identity is a sequence of values, then you need: (1) immutable values for each point-in-time state, (2) managed references that coordinate atomic succession from one value to the next, and (3) the ability for observers to perceive values without participating in the timeline. Different coordination needs get different reference types: atomic (single identity, synchronous), transactional (multiple identities, synchronous), agent (asynchronous). The mainstream alternative — mutable objects with locks — conflates identity, value, state, and time into a single thing, and then tries to paper over the consequences.

The hardware argument reinforces this but doesn't originate it. We modeled data as mutable places because memory was expensive in the 1960s. That constraint is gone. But even if it weren't, the argument would stand: the model is wrong because it doesn't match how information actually works. Facts accrete; they don't get overwritten.

His treatment of composition deserves particular attention. Simple things compose into simple wholes. Complected things compose into complected wholes — and each layer of composition amplifies rather than contains the entanglement. This is why "pull things apart" is design: each separation is an investment that pays compound interest in every future composition. Conversely, every convenience shortcut that entangles two concerns slightly is a debt that compounds similarly.

Spec-ulation (2016) is Hickey's most pointed talk, and it's not about clojure.spec the library — it's a rant about semantic versioning and the culture of breaking changes in software ecosystems. His argument proceeds in layers. First, he shows that the actual dependency truth lives at the function-call level, not at the artifact level — your code calls specific functions by name, but your dependency declarations point at entire JARs, most of which you don't need. Artifacts are collections of namespaces; namespaces are collections of functions. The only operations on a collection are adding and removing members. Adding is growth. Removing is always breakage.

From this he derives that "change" is not a thing — it's one of two things: growth or breakage. Growth means: provide more, require less, fix bugs. Breakage means: require more, provide less, or put something unrelated under an existing name. Semantic versioning is broken because its biggest semantic — the major version bump — is a recipe for shipping breakage. "What does it mean? It means you're screwed." His alternative: never break anything. If you need an incompatible function, give it a new name (foo-2, or a new namespace). Old and new coexist. This turns breakage into accretion, and accretion is how Maven Central works — "an accreting collection of immutable things" that never breaks and never versions itself. Dependency hell is mutability hell, just at a different scale.

Maybe Not (2018) addresses a specific technical problem: how schema and spec systems handle optionality. Hickey's argument is that bundling required/optional designations into the schema definition itself (as most type systems and clojure.spec's own `s/keys` do) is a mistake, because what's "required" depends entirely on context. A function that looks up movie times needs a user's ID and zip code. A function that ships an order needs their full name and complete address. Both operate on "user" data, but they require different subsets. No single declaration of "user has these required fields and those optional ones" can express both.

His solution separates three concerns that schemas typically conflate: attributes (individual named types — `::zip` is an int), schemas (which attributes *can* appear together — a user *can* have id, name, address), and selections (which attributes are *required* in a specific context — get-movie-times needs id and zip). Schemas describe shape without implying requirements. Selections describe requirements without being locked to one shape. This is a spec system designed for growth — adding a new attribute to a schema breaks nothing, because no existing selection demanded it.

What Hickey is ultimately arguing across all these talks is that correctness — not just functional correctness, but the ability to reason about a system confidently — depends entirely on structural simplicity. Tests don't provide this. Type systems don't provide this. Both can coexist with profoundly complex systems; they catch errors within the complexity but don't reduce it. Only design reduces complexity. Only separating concerns, choosing values over places, and refusing to complect what should be separate can produce a system that a human being can actually understand. And understanding is the prerequisite for everything else: debugging, changing, scaling, explaining.

Design in Practice (2023) is the most concrete of his talks. It's explicitly about demystifying design — "not just going to the hammock." He breaks design into phases (Describe, Diagnose, Delimit, Direction, Design, Dev), each driven by a framework of four questions borrowed from a Jesuit teacher: Where are you at? Where are you going? What do you know? What do you need to know? The first two are what standups address. The latter two are what's usually missing — they orient activity around expanding understanding rather than just checking off tasks. What he calls "the heart of the talk" is the decision matrix: approaches as columns (the status quo always first), criteria as rows, each cell a short factual note, subjectivity confined to the cell's colour, and a "?" anywhere you don't know yet — "you are not shopping"; a column that's all green means you haven't found the tradeoffs. He advocates the Socratic method as a team practice, precise naming (use the dictionary, go to the etymology, let the word break when your thinking changes), glossaries maintained throughout a project, and writing as a thinking tool rather than an archival activity. The key reframe: design progress is measured by increasing understanding, not by artifacts produced or checklists completed.

*Transducers* (2014) is worth study even if you never write Clojure, because it's the clearest demonstration of what pulling concerns apart looks like in code. Hickey notices that `map`, `filter`, and `mapcat` have been independently re-implemented for collections, lazy sequences, streams, channels, and observables — and that each implementation re-fuses the *transformation* (apply `f`) with the *traversal* (walk a list, pull from a stream, read from a channel) and the *construction* (cons onto a list, push to a buffer, fire an observer). His move: extract the transformation as a function that takes a "reducing step" and returns a modified reducing step. Now `map f` is a transducer; it doesn't know whether it'll be run over a vector or a channel. The context — `into`, `sequence`, `transduce`, `chan` — supplies the step. Composition with `comp` builds pipelines that work uniformly across contexts, with no intermediate collections. The technique transfers to any language with first-class functions; Hickey's own example of a target is RxJava, which could "throw away half its functions" and take transducers instead.

*Value of Values* (2012) is where the term **PLOP** appears. Hickey gives the place-oriented anti-pattern a name so it can be discussed without circumlocution. The talk's other contribution is enumerating what immutable values actually buy you, beyond "they're safer": they can be shared without coordination, they support reproducible results (a function of values is testable; a function of places is conditional on the place's current contents), and they're trivially fabricated — you can write a value literal in any language, but you can't fabricate an instance of someone's bespoke class without their constructor. The argument from programmer self-interest is sharp: every developer already uses immutable values for the things they care about — source control, log files — and would never accept place-oriented alternatives for those. The question is why we tolerate it for our application data.

*Effective Programs* (2017) is Hickey's account of what Clojure is *for* and his most direct engagement with static type systems. The target is "situated programs": long-running, information-driven, talking to other systems and to people, living in a changing world with irregular rules ("two-for-Tuesday") and a library ecosystem. Compilers and theorem provers are not situated programs; most business software is. "Effective" means producing the intended result; "correct" too often means making the type checker happy. He ranks the problems of programming by cost: domain complexity first, then misconceptions (ten times more expensive than anything below), then the middle band a language can actually help with — place-orientation, poor information handling, brittleness and coupling, parochialism, distribution, concurrency — and only at the bottom the trivialisms (typos, inconsistencies) that type checkers catch. On types he is blunt, not mild: "types are an anti-pattern for program maintenance and for extensibility"; a type like `list of a → list of a` "means nothing" because names, not shapes, carry semantics; closed structs with positional fields turn information into "data concretions" where relational models, Datalog, and RDF are data *abstractions*. The lesson for typed languages is not "use types in the small" — it is that the information your program handles (wire formats, database, public API) should be open, additive, named-attribute data that grows by accretion, and that verification belongs à la carte at the system level, not woven into every declaration.

Hammock-driven development rounds this out with a process claim: the right time to invest in design is before implementation, not after. Most bugs are misconceptions, not typos. Writing everything down, repeatedly reconsidering from different angles, sleeping on the problem, actively looking for tradeoffs — these aren't luxuries. They're the cheapest form of correctness. A misconception caught in design costs nothing. Caught in code review, it costs rework. Caught in production, it costs trust and possibly data.

### Stuart Halloway

Halloway's contribution is empiricism applied to the daily work of programming. Where Hickey works at the level of design principles, Halloway asks: given that something is broken, or that you're about to write something, how do you proceed so that you learn rather than guess?

*Debugging with the Scientific Method* (2015) is the core of it. Write a problem statement — steps, expected, actual. Form hypotheses that "carve the world in half" so each experiment removes as much of the search space as possible (`git bisect` is this, partially automated). Change one thing at a time. Strip the reproduction down to only what the hypothesis needs. Distrust reports — "everybody lies; reproduce." Read the manual, twice. And the single most important piece of advice, repeated across his talks: write things down. A fix, in this framing, is just the last experiment. "Weak science is stronger than strong tools."

*Sherlock Holmes, Consulting Developer* (2019) restates it through Holmes. State the problem, and separate the problem from your assumptions about it ("There were no footmarks." "Meaning that you saw none?"). Use simple tools. Always keep a second-best theory. Account for trifles — does your explanation cover every point? Keep an index (Holmes has a "little brain-attic," not a mind palace). Act with precision: Lestrade is the one with a bias for action, and it is the wrong trait for a detective.

*REPL-Driven Development* (2017) opens by disowning its own title: "I don't really believe in REPL-driven development" — *you* drive. The REPL and TDD alike find only local maxima unless you have a plan. Aim small, miss small. Type into a file, not the REPL, so nothing is lost; keep a dated scratch file. Promote proven code upward by accretion and relaxation, never by changing what a name means. Wrap libraries that expose builders, getters, and setters so that what should have been data stops being a sequence of stateful calls. *Running With Scissors* (2018) adds the line quoted above about spaghetti and bricks, and a slots-versus-sets table: closed structs are combinatorial and brittle, open sets of named attributes are linear and extensible. *Agility & Robustness* (2016) compares types, tests, and spec: types are fragile through over-specification, tests are expensive and example-bound, spec is dynamic, generative, and reaches across the system; use it at boundaries and don't over-specify.

### Stuart Sierra

Sierra's contribution starts from a specific, concrete problem: where does the state go in a Clojure application? OO languages have an obvious answer — a class has fields, a constructor, lifecycle methods. Clojure namespaces are not classes. They can't be instantiated or parameterized. So the default is `def`, which creates global singletons. Sierra's earlier talk "Clojure in the Large" recommended making state local — passing it as arguments rather than reaching into globals. People responded by putting all state in one big map and passing it everywhere. This was better, but it recreated global state in a different form: everything could see everything, and ordering of initialization was implicit.

Components solve this by giving each piece of stateful behavior its own record with declared dependencies, a pure constructor (no side effects), and lifecycle methods (start/stop) that handle resource management. A system is just a map of components. When you start the system, it topologically sorts the dependency graph, starts each component in order, and assoc's each component's dependencies into it. The result: every function receives exactly what it needs, nothing more.

The benefit Sierra names first in the talk is that it forces you to think about the boundaries between parts of your code; automatic start ordering, easy swapping, and being able to split a monolith follow from that. (The reload-the-running-REPL workflow that people associate with Components — stop in reverse dependency order, reload code, start fresh — comes from his later writing, not this talk.) Testing benefits follow naturally: swap a real database for an in-memory version by assoc'ing a different implementation into the system map before starting it. Sierra calls this "associative injection" and contrasts it with var-level mocking (`with-redefs`, `binding`), which is scoped to time — it creates a window during which the alternate world is true, and if anything asynchronous escapes that window, you get race conditions. Associative injection is scoped to data flow instead, so it works correctly regardless of threading.

The deeper principle is about scope. Global mutable state is the worst case because any part of the system can affect any other part at any time. State in a component's record is scoped to that component's lifecycle. State in a local variable is scoped to one invocation. The smaller the scope, the easier to reason about.

### Alex Miller

Miller's *Dependency Heaven* (2017) is a tooling talk with one architectural idea at its centre: dependency *management* (what code do I want on my classpath?) and artifact *production* (compile, package, deploy) have been entangled in every Clojure build tool, and Clojure itself cares about neither — it cares about source on a classpath. Pull them apart and you get `clj` and `deps.edn`: a tool that resolves dependencies and builds a classpath, and explicitly does not compile, package, or deploy.

Along the way he restates Spec-ulation's growth-versus-breakage distinction as the reason dependency resolution is hard, and observes that "our dependency declarations are lies": Maven picks the versions that actually run, which are rarely the ones you tested against. Resolution should surface real conflicts rather than silently choosing. Classpath order should not matter, so the tool supports replacement rather than prepending.

Local directories and git repositories as dependency sources — so you can develop a library and its consumer together, in place, before publishing — were future work at the time of the talk and arrived later. The underlying point stands: the tool should describe what you actually want and get out of the way.

### David Nolen

Nolen applies functional principles to UI state management. His core insight is that the entire view is a function of state. Not a piece of the view. Not the changed parts. Everything. This sounds expensive but, with structural sharing in immutable data structures, it's fast enough to be practical and conceptually much simpler.

The UI architecture that follows: the whole application state lives in one immutable value; the view is re-derived from it; components are functions of the data they're handed. Because the state is a value, a render is reproducible from a snapshot, undo is a few lines (keep the old values), and a change stream is just a sequence of diffs. Nolen's specific mechanism is the cursor — a reference to a path into the global state that a widget can read and update without knowing the rest of the tree.

His diagnosis of why object-oriented UI frameworks fight you is the same as Hickey's about objects generally: "objects are not modular with respect to state." Swap one widget for another that looks the same and it doesn't work, because the first was carrying hidden state the second doesn't have. Put the state in one value outside the components and that problem evaporates — and so does a class of memory leaks, because nothing is subscribing to anything.

His companion talk, *Invention, Innovation and ClojureScript* (2014), is a direct reply to Alan Kay's (below): invention matters, but "innovation is equally important and honestly, for most of us, that's what we can do" — Clojure's persistent vectors are an innovation on Bagwell's hash array mapped tries, not an invention, and that was enough. The broader lesson for backend systems: if your service processes events by updating shared mutable objects, you have the same problems Nolen diagnosed in UI frameworks. If it processes events by producing new values derived from old values, you have the same tractability gains.

### Alan Kay

Kay's talk covers far more ground than a single thesis. He tells the history of Xerox PARC — personal computers, GUIs, laser printers, Ethernet, "real object-oriented programming" (not what C++ became), desktop publishing — all done by about two dozen people in five years, at roughly $10M/year in today's dollars, generating roughly $40 trillion in wealth. The central mechanism: they bought their way into the future using Moore's Law in reverse. Each Alto cost ~$85,000 because it had the computing power of machines that wouldn't be affordable for another fifteen years. That's why they could do hundreds of user-interface experiments without optimizing. That's why they could explore ideas that seemed impractical.

The distinction between invention and innovation (from Regis McKenna) structures the talk. Invention creates gating technologies — paradigm shifts that enable entire new industries. Innovation packages existing inventions for the market. Both are difficult. But invention generates orders of magnitude more value, and almost nobody funds it anymore. PARC's inventions enabled thousands of incremental companies. A single inventor like Newton changed the context of human thought so fundamentally that virtually every technology company since is downstream of his work. Knowledge dominates IQ: Henry Ford could do things Leonardo couldn't, not because he was smarter, but because he was born into a century that had the gasoline engine.

Kay's model of the mind matters here. We each have a "ghost" (our beliefs, what we call normal, what we call reality) and a "dream" (our moment-to-moment consciousness, which is actually a constrained hallucination). The ghost distorts perception — we literally don't see what's in front of us when it contradicts our beliefs (he demonstrates this with size constancy). "Normal means almost asleep." Most people — 95% — are instrumental reasoners who judge new ideas by whether they advance their current goals. Only about 1% are both intrinsically interested in new ideas and inner-directed enough to pursue them without social approval. The 80% (instrumental + socially-directed) can only adopt something when the group sanctions it — which means they literally cannot do something "just because it's a good idea."

The practical translation for architecture: the "Wayne Gretzky game." Put the puck 30 years out — something that would be cool to have, with no visible path to getting there. Work backward to 10-15 years (what would this look like as a real system?), then to 5 years (what research would it need?), then to now (what can we build today that lets us explore?). A five-year research horizon is the minimum for serious invention. Set a three-year horizon and your engineers will do completely different things. The present is "the least important time we live in." Once you see it as a construction rather than reality, you can construct something else.

### Guy Steele

Steele's talk is titled *How to Think About Parallel Programming: Not!*, and the "Not!" is the thesis: the best way to write parallel programs is to not have to think about parallelism, the same way a garbage collector means you don't think about freeing memory. Give the implementation room and let it deal with it.

The concrete target is the accumulator. "As soon as you say 'first I'll set sum to zero,' you're already hosed" — you've written an order into the program that the problem didn't have. Accumulation is asymmetric (an input and a running total); divide-and-conquer is symmetric: split, solve, combine. If the combining operation is associative (and better still commutative, idempotent, with an identity), the implementation has "wiggle room" — that's the word he wants you to take away — to run the pieces in any order, on any number of cores. MapReduce is this pattern at one scale; he wants it at every scale, with user-defined combining operators, and Fortress's `BIG OPLUS` is the language form of it.

Immutable data and pure functions show up as the means, not the thesis: the restructuring is only safe when the pieces don't share state, and Steele notes his own work was pushed "more and more in the direction of using immutable data structures" for that reason. Hickey cites this talk as one of the inspirations for reducers and fold.

### Evan Czaplicki

Czaplicki's *The Hard Parts of Open Source* (2018) is about the people, not the code. He maintains Elm, a language with a small user base and strong opinions, and the talk is an attempt to understand why open-source discussion so reliably turns hostile.

He names three recurring patterns. "Why don't you just…" — the request that assumes the answer is easy and the maintainer is withholding it ("why don't you just release 0.18.1 now?… it is more complex than it sounds"). "On whose authority?" — the reflex that a decision must be justified to everyone who shows up. And "all discussion is constructive" — the belief that any volume of argument is a contribution. He traces the first two to an intellectual history of *freedom* in computing (Wiener, the Whole Earth Catalog, the Hacker's Manifesto: hierarchy has failed, order will emerge from the network) and the third to a history of *engagement* (Freud, Bernays' *Propaganda*, *Nudge*, "viral by design"): platforms are built to mix extremes and decontextualize people, because that keeps them posting.

His proposal is "intentional communication": decide what a place is *for*, and design the discussion so that "yell angrily" isn't a reachable state. "Constructive discussion is about mutual understanding, rather than mutual agreement." Free labour is not unlimited labour. The connection to the rest of this document is indirect but real: the people pushing for a breaking change or a feature "while we're at it" are not the people who will carry its cost, and a maintainer needs language for saying so.

---

## Section 3: The Clojure Mindset — Universal Principles

**1. Distinguish simple from easy.**
Easy means low friction right now, for you, given your background. Simple means few entanglements, few braided concerns. These often conflict. Frameworks and ORMs are easy. They are rarely simple. Optimize for simple; accept that it may be harder in the short run. Simplicity pays back over months and years; the difficulty of "easy" arrives when you try to change something.

**2. Complexity is braiding.**
Two concerns that should be separate but are woven together — that's complexity in the technical sense. It's not about lines of code or number of moving parts. A large system can be simple if the parts are genuinely independent. A small system can be complex if everything is entangled. The question to ask: can I change this one thing without touching that? If not, they're braided.

**3. Information is not a place.**
Facts don't change. New facts accrue. If your data model overwrites information — updating records rather than appending events — you've lost the ability to answer "what was true at time T?" and introduced an entire class of concurrency problems. Append-only models have neither problem.

**4. Separate identity, value, state, and time.**
These four concepts are distinct and should be handled separately. Identity is the logical thing being tracked. Value is what's currently true about it. State is the sequence of values over time. Time is when each value was true. Conflating any two creates unnecessary problems. A mutable object conflates all four.

**5. Pure functions are the simplest thing.**
A function that takes values in and produces a value out, without touching anything external, is maximally simple: same input, same output, always. It can be tested in isolation, reasoned about in isolation, run in parallel, cached, composed. Every deviation from this — shared state access, time-of-day reads, network calls — must be managed separately. Put impurity at the edges; keep the interior pure.

**6. Design is pulling things apart.**
The instinct is to add structure and put things together. Real design runs the other direction: find the places where two concerns are unnecessarily joined and separate them. Each separation is an investment that compounds. When things are separate, you can change one without touching the other.

**7. Interfaces are social contracts.**
Once you expose an interface, someone builds on it. Valid changes: adding what you provide, relaxing what you accept, fixing clearly broken behavior. Invalid changes: removing what you provide, restricting what you accept. Any time you're tempted to break an interface, the question is not "can I do this?" but "what are my users doing that this would break?"

**8. Only grow interfaces; never narrow them.**
This is the structural condition for evolving a system without coordination failures. A service that can extend its data without breaking existing consumers can evolve independently. A service that must negotiate schema changes with all consumers is perpetually blocked.

**9. Data should be generic; behavior should be functions on data.**
Wrapping information in bespoke classes ties the data to a specific implementation. Generic maps, records, and associative structures can be processed by generic algorithms, serialized uniformly, and evolved independently of any specific consumer. Information should be stupid and portable. The smarts go in functions that operate on it.

**10. Validate at boundaries, not everywhere.**
Checking invariants at every point creates coupling: every function knows about the invariants of every other function's outputs. Better: validate rigorously at system entry points, trust data inside the system, and validate again at system exit points. Cleaner code, better error messages, failures closer to their cause.

**11. The system's identity is in its communication language.**
What programming language you use inside a service matters far less than the names and structures of the data flowing between services. A well-designed information model that both services understand is worth more than perfect internal architecture in either service. Get the naming right, get the shapes right, document them explicitly, and treat them as commitments.

**12. Understand the problem before solving it.**
Most bugs are misconceptions, not typos. Tests catch implementation errors but not design errors. The cheapest place to fix a design error is before you write any code. Writing down the problem, finding the unknowns, looking hard for tradeoffs, sleeping on it — this is the cheapest correct path through a hard problem.

**13. Make things observable.**
If you can't see what a component is doing without running the whole system, you've entangled observation with execution. Prefer functions that return data you can inspect over functions that fire side effects you can only infer. Prefer explicit state over implicit state. Prefer named outputs over positional ones.

**14. Null serves too many masters. Be explicit about absence.**
When "no value" and "error occurred" and "not yet computed" are all represented by the same sentinel value, every consumer must disambiguate. The disambiguation logic scatters through the codebase and is rarely consistent. Be explicit about what kind of absence you mean. Fail fast when you encounter unexpected absence.

**15. Scope discipline is underrated.**
Most successful systems succeed by doing one thing well and saying no to everything adjacent. Each addition is a new contract, a new interaction to test, a new dimension of complexity. "What is this system for?" must have a crisp answer. If it doesn't, every adjacent request looks reasonable.

---

## Section 3.5: Named Anti-Patterns

These are the recurring failure modes the philosophy is reacting against. Naming them is half the value — once you can point at PLOP or complecting in a concrete piece of code, the conversation becomes a design discussion instead of a taste argument.

**PLOP — Place-Oriented Programming.** Treating storage locations as the unit of information. Symptom: an UPDATE statement, an assignment that overwrites prior data, a cache that loses what was there before. Diagnostic: ask "could I answer the question *what was true at 3pm yesterday?* without consulting a separate log?" If no, the data model is place-oriented. Fix: append, don't overwrite. Make the prior value still queryable.

**Complecting.** Braiding two concerns into one construct so that you cannot reason about, change, or test either in isolation. Examples: a class that mixes identity with value (mutable objects), a function that mixes computation with I/O, an ORM model that mixes schema with persistence with validation with serialization, an iterator that mixes traversal with transformation. Diagnostic: ask "to change X, must I touch Y?" If yes, they're complected. Fix: separate them — usually by introducing a data structure that one side produces and the other consumes.

**Easy mistaken for simple.** Reaching for a tool because it has a one-line install or a friendly tutorial, without auditing how many concerns it bundles. Rails, Django, Hibernate, and Spring are easy and complex. The tax is paid later, when you try to change behavior the framework assumed was fixed. Diagnostic: count distinct concerns the tool conflates (routing + persistence + validation + serialization + auth). The higher the count, the higher the future change cost.

**Breakage disguised as change.** Treating "we're on v2 now" as authorization to rename, remove, or restrict things callers depend on. SemVer's major version bump is the canonical disguise. Diagnostic: classify every change as accretion (provide more), relaxation (require less), fixation (correct wrong behavior), or breakage. If you can't fit it in the first three, you're breaking your consumers.

**Required-by-default schemas.** Declaring requiredness at the type or schema level, so the same record shape can't serve two contexts with different needs. Manifests as proliferating "DTO" variants — `UserCreate`, `UserUpdate`, `UserView`, `UserSummary` — each a near-copy of the others. Diagnostic: count how many near-duplicate types exist for the same logical entity. Fix: describe the attributes once, declare requiredness per-call-site.

**Positional protocols.** Ordered arguments past the second or third position, ordered tuple fields, ordered CSV columns without headers, ordered JSON arrays where each position has a different meaning. Adding a field is a breaking change; readers must know the order. Diagnostic: "can I add a new field without coordinating with every consumer?" If no, it's positional. Fix: name everything.

**Global mutable state.** Module-level variables that any code can read or write. Symptom: tests that fail when run in a different order, behavior that depends on import order, "works on my machine" bugs. Diagnostic: grep for top-level `var`, `let mut`, package-level mutable vars, singletons, or anything resembling `os.environ` accessed deep inside business logic. Fix: pass the state explicitly (Sierra's Components pattern), or push the mutation to an explicit boundary.

**Stringly-typed everything.** Using strings for things that have structure (paths, IDs, dates, currencies, enums) and parsing/validating ad hoc at every call site. Diagnostic: count how many places parse the same string format. Fix: parse once at the boundary, carry structured values internally.

**Update-in-place state machines.** A `status` column that overwrites itself: `pending` → `processing` → `done` → (later) `refunded`. The current value is the only one you can query, so reconstructing history requires audit-log archaeology. Diagnostic: try to write the query "how long did this order sit in `processing`?" If the answer requires joining against a separate events table, the primary model is PLOP. Fix: model the events as the primary record, derive the current status from them.

**Observation entangled with execution.** A function whose only output is side effects, so the only way to know what it did is to run the whole system. Diagnostic: "can I unit-test this without mocking five things?" Fix: return the data; let a thin outer layer perform the effect. (See Example 4.)

**Scope creep through "while we're at it."** Adding capabilities adjacent to the core mission because they feel cheap. Each addition is a new contract, a new failure mode, a new dimension of testing. Diagnostic: ask "what is this system *for*?" — if the answer takes more than a sentence, scope discipline has already eroded.

---

## Section 3.6: Complecting at the Code Level

Everything above is about systems. This section is about a diff: a few hundred lines of Rust, Go, TypeScript, Python, whatever, written by someone who asked for it to be made simpler.

First, the trap. "Simplify" has a folk meaning that has nothing to do with this document: fewer lines, fewer files, less repetition, a cleverer expression, a more "reusable" helper, a pattern from a well-known book. Those are metrics of *ease* (familiar, short, nearby) and sometimes of compression. They are not simplicity and several of them actively produce complexity. A clever one-liner that fuses three concerns is more complex than the six lines it replaced. A generic helper that serves two unrelated call sites has just coupled them. Do not reach for those metrics. The only test is Hickey's: **to change this, must I touch that?** Fewer entanglements, not fewer characters. Line count, nesting depth, and function size are useful *proxies* — a 200-line function usually braids several concerns — but they're proxies, and when they conflict with the entanglement test, the entanglement test wins.

Hickey was also clear that **modularity is not simplicity.** You can split code into many modules, traits, and layers and have every one of them reach into the others. Structure that doesn't separate concerns is just more to read.

### What complects what

This is Hickey's table from *Simple Made Easy*, with the mainstream construct on the left, what it braids together in the middle, and the simpler replacement on the right. Read a diff against it.

| Construct | What it complects | Simpler alternative |
|---|---|---|
| Mutable state | everything that touches it, across time | immutable values; state only at the edges, in one named place |
| Objects with mutable fields | identity + value + state + time | plain data (structs/records/maps) + functions that take and return them |
| Methods | a function + the state it reads + the namespace it lives in | free functions over data; keep behavior off the data type unless it's genuinely polymorphic |
| Syntax / DSL | meaning + order | data: a struct, a map, a table, an enum the code interprets |
| Inheritance, `switch` on type, exhaustive `match` on tag | the *who* with the *what* | polymorphism à la carte: an interface/trait defined for the one operation you need, or a lookup table |
| Variables reassigned over time | value + time | a new binding for the new value; or a managed reference if it truly must be shared |
| Imperative loops, hand-rolled folds with accumulators | *what* you're computing with *how* it's traversed | `map`/`filter`/iterator chains; set operations; a pure function over the whole collection |
| Actors, callbacks, handlers with logic inside | *what* is done with *who* does it and *when* | queues/channels carrying data; handlers that only turn the event into a value and hand it on |
| ORM / smart model objects | schema + persistence + validation + serialization + behavior | declarative queries returning plain data |
| Conditionals scattered through the code | *why* (the policy) with the rest of the program | rules as data: a table, a map, a list of predicates |
| Inconsistency (three ways of doing the same thing) | the reader's attention | one way |

Two rows deserve expansion because they come up in nearly every review.

**Order.** Hickey's "order complects" sounds abstract; in Rust or Go it is concrete. A function with five positional parameters of which three are `bool`. A tuple `(String, u32, bool)` where position carries meaning. A struct whose methods must be called in a particular sequence (`set_config` before `start`, or `start` panics). A list where index 0 means one thing and index 1 another. In each case the reader must know something that isn't written down, and adding or reordering anything breaks callers silently. The fix is always the same: **name things and let data flow enforce sequence.** Positional parameters beyond two or three become a params struct with named fields (or keyword args). Tuples with semantic positions become structs. A "call A before B" protocol becomes "B takes A's result as an argument" — then the compiler enforces what a comment used to. Required values go in the constructor; only optional ones go in a builder.

**State.** Pure, idempotent functions over values are the default, in every language. A function that takes data and returns data can be tested without mocks, run in parallel, cached, composed, and understood from its signature. Hold that line hard. But real programs model processes — a server, a connection pool, a cursor, a cache — so some state is genuinely required. Do not hide it in a global, a package-level `var`, a `lazy_static`, a `thread_local`, or a singleton; do not smear it through the call graph so that every function reads or writes a little. Put it in one explicit, named place at the boundary of the system and pass it in (Example 3). Compute the decision as a pure function; perform the effect in a thin outer layer (Example 4). The shape to aim for: a core that is values in, values out, and an edge that does IO and nothing else. Halloway's version: a fast feedback loop on imperative code gives you faster spaghetti; on functional code it gives you faster bricks.

### Abstractions: keep, add, or inline?

The synthesis says design is pulling things apart. The skill using this document says inline single-use helpers. Both are right; the discriminator is whether the separation *reduces entanglement* or merely *adds structure*.

Keep (or add) a separation when it lets you answer "I don't know, and I don't want to know" about the other side. Hickey's recipe for a good abstraction is to ask *who, what, when, where, why, how* and make each its own small interface: the **what** is a tiny set of operations with no reference to how they're implemented; the **who** is supplied from outside, late; the **how** lives behind the interface and can change alone. If a helper, trait, or module has this shape — a small surface, callers that don't care what's behind it — it's earning its place.

Inline when the abstraction is a layer without a boundary: a trait with one implementation and no second one in sight, a "strategy" that is only ever one strategy, a `Pipeline` type holding exactly two fixed steps, a factory that constructs one thing, a config struct with ten fields of which nine are always the default. These add a concept the reader must load and return nothing. Two lines from *Design, Composition and Performance* apply: **a solution larger than the problem is two problems**, and **design is making decisions — making everything configurable is not design, it's declining to decide.** Build the abstraction when the second case arrives, not before.

On repetition: dedupe when the repeats are the *same concern*, not merely the same shape. Two functions that look alike but serve unrelated workflows, merged into one with a `kind` flag and a `switch` inside, are now coupled: change one path and you must retest the other. That's complecting disguised as DRY (Example 7).

### Data, not classes

Encapsulation is for implementation details. Information has no implementation, so it has nothing to encapsulate. A `User` that's a struct of named fields can be printed, compared, serialized, diffed, built in a test with a literal, and passed across any boundary. A `User` class with private fields, a constructor that validates, getters, and a `save()` method has tied the information to one representation and one set of behaviors, and every consumer that wants to do something new with it must go through that class. Hickey: defining a new type for every shape of information is like inventing a new language to write each short story. His question about Java's `HttpServletRequest`: "how many maps is that?" One. With a hundred functions on it instead of a hundred methods. Prefer plain data, with functions beside it. Reserve types for things that genuinely need invariants enforced at construction (a non-empty string, a validated email, a unit of measure) — and even then, the type should be small and transparent, not a god object.

### Construct versus artifact

You are reviewing the artifact, not the experience of typing it. Hickey's warning is that programmers judge constructs by how they feel to write — concise, clever, familiar — when the only thing that matters is the program that results: can it be understood, changed, and trusted. Ask what a reader with none of the author's context sees. Not a junior per se — Hickey's third sense of "easy" is *near our capabilities*, and nobody's capabilities are large: roughly seven things in working memory. We can't get smarter, so the code has to come to us. If understanding one function requires holding four others in mind, that is the defect, however elegant each one is alone.

---

## Section 3.7: Worked Examples

Short before/after sketches that show the principles applied to a diff. None are Clojure; most are Rust or Go, because that's where this skill is mostly used. Example 2 is SQL because PLOP lives in schemas.

### Example 1 — Abstraction that's larger than the problem (Rust)

**Before.** A "pipeline" abstraction built for two steps that never change:

```rust
trait Step {
    fn run(&self, input: Order) -> Result<Order, Error>;
}
struct Validate;
struct Normalize;
impl Step for Validate {
    fn run(&self, o: Order) -> Result<Order, Error> { validate(o) }
}
impl Step for Normalize {
    fn run(&self, o: Order) -> Result<Order, Error> { Ok(normalize(o)) }
}
struct Pipeline { steps: Vec<Box<dyn Step>> }
impl Pipeline {
    fn new() -> Self { Self { steps: Vec::new() } }
    fn with(mut self, s: impl Step + 'static) -> Self { self.steps.push(Box::new(s)); self }
    fn run(&self, mut o: Order) -> Result<Order, Error> {
        for s in &self.steps { o = s.run(o)?; }
        Ok(o)
    }
}

// the only call site in the codebase:
let order = Pipeline::new().with(Validate).with(Normalize).run(order)?;
```

**After.**

```rust
let order = normalize(validate(order)?);
```

A trait, two unit structs, a heap-allocated vector of trait objects, and a builder — all to express two function calls whose order is fixed. The reader must load the concept of `Step` and `Pipeline` and then discover they do nothing. The trait also complects *what* (validate, normalize) with *how* it's sequenced (position in a `Vec`). If steps ever become data chosen at runtime, add `Pipeline` then; it'll be obvious what it needs to be.

### Example 2 — PLOP → Accretion (order status)

**Before** (Postgres). A single mutable column. History is unrecoverable:

```sql
CREATE TABLE orders (id uuid PRIMARY KEY, status text, updated_at timestamptz);
UPDATE orders SET status = 'shipped', updated_at = now() WHERE id = $1;
```

Question "how long did order X sit in `processing`?" requires an audit table that should have been the primary model.

**After.** Events are the record; current status is derived:

```sql
CREATE TABLE order_events (
  order_id   uuid NOT NULL,
  event      text NOT NULL,         -- 'created' | 'paid' | 'shipped' | 'refunded'
  occurred_at timestamptz NOT NULL,
  payload    jsonb
);
CREATE INDEX ON order_events (order_id, occurred_at);

-- current status is a view, not a column
CREATE VIEW orders_current AS
  SELECT DISTINCT ON (order_id) order_id, event AS status, occurred_at
  FROM order_events ORDER BY order_id, occurred_at DESC;
```

The history question is now trivial. Reasoning about concurrent state transitions is also simpler: two events with the same timestamp are still two facts, not a lost update.

### Example 3 — Components / explicit dependencies (Go)

**Before.** Package-level globals; initialization order is implicit; testing requires monkey-patching:

```go
var DB *sql.DB
var Cache *redis.Client

func GetUser(id string) (*User, error) {
    if u, ok := Cache.Get(id); ok { return u, nil }
    row := DB.QueryRow("SELECT ... WHERE id = $1", id)
    // ...
}
```

To test `GetUser`, you must reach into the package and replace `DB` and `Cache`. Tests can't run in parallel; one test's setup leaks into another's.

**After.** Dependencies passed explicitly; lifecycle is a constructor:

```go
type UserService struct {
    db    *sql.DB
    cache Cache  // interface, not a concrete client
}

func NewUserService(db *sql.DB, cache Cache) *UserService { return &UserService{db, cache} }

func (s *UserService) GetUser(id string) (*User, error) { /* uses s.db and s.cache */ }
```

Now tests inject a fake `Cache` directly. Two `UserService` instances with different DBs can coexist. Initialization order is encoded in the type signature — you literally cannot construct a `UserService` without first having a `*sql.DB`.

### Example 4 — Decision tangled with IO (Go)

**Before.** Reading, deciding, and acting are one loop. To test the decision you need a database and an HTTP server:

```go
func ReconcileInvoices(ctx context.Context, db *sql.DB, client *http.Client) error {
    rows, err := db.QueryContext(ctx, `SELECT id, amount, paid, days_overdue FROM invoices WHERE due < now()`)
    if err != nil { return err }
    defer rows.Close()
    for rows.Next() {
        var inv Invoice
        if err := rows.Scan(&inv.ID, &inv.Amount, &inv.Paid, &inv.DaysOverdue); err != nil { return err }
        if inv.Paid || inv.Amount <= 0 { continue }
        if inv.DaysOverdue > 30 || inv.Amount > 1000 {
            if err := escalate(ctx, client, inv); err != nil { return err }
        } else {
            if err := remind(ctx, client, inv); err != nil { return err }
        }
        if _, err := db.ExecContext(ctx, `UPDATE invoices SET reminded_at = now() WHERE id = $1`, inv.ID); err != nil { return err }
    }
    return rows.Err()
}
```

**After.** The decision is a pure function over values. IO is a thin shell around it:

```go
type ActionKind int
const (
    Remind ActionKind = iota
    Escalate
)
type Action struct {
    Kind    ActionKind
    Invoice Invoice
}

// Pure. Table-testable with literals, no mocks.
func PlanReminders(invoices []Invoice) []Action {
    var out []Action
    for _, inv := range invoices {
        if inv.Paid || inv.Amount <= 0 { continue }
        kind := Remind
        if inv.DaysOverdue > 30 || inv.Amount > 1000 { kind = Escalate }
        out = append(out, Action{kind, inv})
    }
    return out
}

func ReconcileInvoices(ctx context.Context, db *sql.DB, client *http.Client) error {
    invoices, err := loadOverdue(ctx, db)
    if err != nil { return err }
    for _, a := range PlanReminders(invoices) {
        if err := perform(ctx, db, client, a); err != nil { return err }
    }
    return nil
}
```

The policy — which invoices, which action — is now data in, data out. It can be unit-tested with a slice literal, reviewed in isolation, and changed without touching SQL or HTTP. `loadOverdue` and `perform` do IO and nothing else. Note the "before" wasn't *long*; it was braided.

### Example 5 — Order that the reader must know (Rust)

**Before.** Positional booleans, and a type that must be driven in the right sequence:

```rust
fn create_user(name: &str, email: &str, admin: bool, verified: bool, notify: bool) -> User { /* ... */ }
create_user("ana", "ana@example.com", false, true, false);

let mut srv = Server::new();
srv.set_config(cfg);   // must be called before start(), or start() panics
srv.set_store(store);  // ditto
srv.start();
```

**After.** Names instead of positions; required inputs in the constructor so a half-configured server can't exist:

```rust
struct NewUser<'a> {
    name: &'a str,
    email: &'a str,
    admin: bool,
    verified: bool,
    notify: bool,
}
create_user(NewUser { name: "ana", email: "ana@example.com", admin: false, verified: true, notify: false });

let srv = Server::new(cfg, store);
srv.start();
```

In the "before", `false, true, false` means nothing at the call site, and the `set_*`-then-`start` protocol is a rule that lives only in a comment (or a panic). In the "after", the compiler enforces both. Adding a field to `NewUser` with a default breaks no caller that uses `..Default::default()`; adding a sixth positional `bool` breaks every one. Builders are fine for *optional* configuration; required values belong in `new`.

### Example 6 — Policy braided into control flow (Go)

**Before.** The rules are spread across branches. Adding a country means adding a branch and reading all the others to see where it fits:

```go
func ShippingCost(country string, weightKg float64) (float64, error) {
    if country == "US" {
        if weightKg < 1 { return 5, nil }
        return 5 + 2*weightKg, nil
    }
    if country == "CA" {
        if weightKg < 1 { return 7, nil }
        return 7 + 3*weightKg, nil
    }
    if country == "GB" {
        if weightKg < 1 { return 6, nil }
        return 6 + 2.5*weightKg, nil
    }
    return 0, fmt.Errorf("unsupported country %q", country)
}
```

**After.** The policy is data; the code interprets it once:

```go
type rate struct{ base, perKg float64 }

var rates = map[string]rate{
    "US": {5, 2},
    "CA": {7, 3},
    "GB": {6, 2.5},
}

func ShippingCost(country string, weightKg float64) (float64, error) {
    r, ok := rates[country]
    if !ok { return 0, fmt.Errorf("unsupported country %q", country) }
    if weightKg < 1 { return r.base, nil }
    return r.base + r.perKg*weightKg, nil
}
```

The *why* (what each country costs) was complected with the *how* (branching). Now the rates are a table you can read at a glance, load from config later, and test as a value. Adding a country is a row. The computation appears once instead of three times, so a change to the formula can't drift between branches.

### Example 7 — A "simplification" that isn't (Go)

**Before.** Two functions that look alike:

```go
func SendWelcome(ctx context.Context, m Mailer, u User) error {
    body := renderWelcome(u)
    return m.Send(ctx, u.Email, "Welcome!", body)
}

func SendPasswordReset(ctx context.Context, m Mailer, u User, token string) error {
    link := resetLink(u.ID, token)
    body := renderReset(u, link)
    return m.Send(ctx, u.Email, "Reset your password", body)
}
```

**After (wrong).** Fewer functions, fewer lines, "DRY":

```go
func SendEmail(ctx context.Context, m Mailer, u User, kind string, token string) error {
    var subject, body string
    switch kind {
    case "welcome":
        subject, body = "Welcome!", renderWelcome(u)
    case "reset":
        subject, body = "Reset your password", renderReset(u, resetLink(u.ID, token))
    default:
        return fmt.Errorf("unknown email kind %q", kind)
    }
    return m.Send(ctx, u.Email, subject, body)
}
```

This is the trap from the top of Section 3.6. The two originals shared a *shape*, not a *concern*: onboarding and account recovery change for different reasons, on different schedules, owned by different people. The merged version has a stringly-typed `kind`, a `token` parameter that is meaningless for one of the two paths, a `switch` that will grow a case per email, and a single function that every email-related change must now flow through and retest. Line count went down; entanglement went up. Leave the two functions alone. If a third email arrives with the same `m.Send(ctx, u.Email, subject, body)` tail, that tail — and only that tail — is the shared concern worth naming.

---

## Section 4: Diagnostic Questions for Architecture Review

Use these when evaluating any architecture plan. The examples lean toward a Go backend re-architecture (the original context this section was written for), but every question applies equally to a frontend codebase, a data pipeline, an ML system, or a library API.

### Complexity

- Can you explain the system to a new engineer using fewer than ten distinct concepts? If not, are each of those concepts genuinely necessary, or are several of them the same concept in different forms?
- For any two components A and B: if we change A's internal implementation, must we change B? If yes, why? Is that coupling load-bearing, or is it an artifact of how the boundary was drawn?
- Are there concerns that are currently joined that don't need to be? What would it cost to separate them now vs. in six months?
- Where are the hotspots — the files or services that change most frequently? What does the change history tell you about whether those hotspots are caused by design problems?
- How many things must a programmer hold in their head simultaneously to make a correct change here? Can that number be reduced?

### State & Time

- Where is mutable state in this system, and who can change it? Is that scope as small as possible?
- Can you query "what was the state at time T?" for any significant piece of state? If not, when might you need to?
- When two concurrent requests arrive, what shared state do they contend over? Is any of that contention unnecessary?
- When information changes — a user updates an email, an order status changes — is the old information discarded or preserved? Under what circumstances might you want the old information?
- Are events the primary record, with the current state derived from them? Or is the current state primary, with events an afterthought?
- Does any part of the system have to coordinate with another part just to read data? Why?

### Interfaces & Evolution

- For every internal and external API: which direction can it change without breaking callers? Can it add fields? Can it remove them? Can it restrict accepted inputs?
- If you need to make a breaking change to an interface, what is the migration path? Is it automated or manual?
- Are all interface contracts documented explicitly? Is that documentation verified by tests, or only by convention?
- Are there positional protocols in this system (ordered arguments, ordered tuple fields, ordered columns)? What happens when you need to add a field?
- Do consumers of this API depend on optional fields being present? What happens when those fields are absent?
- How many consumers must be modified when this interface changes? Is that number as small as it could be?

### Testing

- Can you test a single subsystem without starting the full system? If not, why not? What would it take to enable that?
- Are tests testing behavior (observable outputs from inputs) or implementation (specific internal calls)? Implementation tests break when you refactor; behavior tests don't.
- Where does this system rely on mutable global state? Can that state be isolated so tests don't share it?
- Are there property-based tests that cover the space of valid inputs, or only example-based tests that cover inputs the author thought of?
- When a test fails, does the output tell you what was wrong with the system, or only that something was wrong?
- Is it possible to replay a production failure in a test environment? What information would you need to do that?

### Composition

- Can any subsystem be extracted and run independently (different process, different machine, different language)? If not, what prevents it?
- When two pieces of this system are combined, does the composition become more complex than either piece alone, or about as complex as the simpler one?
- Are there well-defined seams where implementations can be swapped — e.g., in-memory storage swapped for real storage, real network swapped for a fake? How much code must change to make that swap?
- Do the components communicate through data structures or through shared behavior? Data is easier to inspect, serialize, and reason about.
- When this system scales — ten times the traffic, ten times the data, ten new team members — which parts hold up and which fall over? Is that result predictable from the current design?
- If you add a new requirement, does it fit into the existing design, or does it require changing the design? What does your answer tell you about whether the current design reflects the actual problem?

---

## Talk Reference

### Rich Hickey (30 talks in the repo, 2008–2023)
Most important:
- **Simple Made Easy** (2011) — The definitive treatment of simplicity vs. ease, complecting, and architectural agility
- **Are We There Yet?** (2009) — Identity as a label over successive immutable values; the epochal time model; perception must not be in the timeline
- **The Value of Values** (2012) — Information as facts; origin of the PLOP term; concrete benefits of values (sharing, reproducibility, fabrication); programmer-self-interest argument
- **Hammock-Driven Development** (2010) — Design before code; dual-mind processing; most bugs are misconceptions
- **The Language of the System** (2012) — Information design between components determines system fate
- **Deconstructing the Database** (2012) — Separate the database *value* (immutable, queryable anywhere) from the database *process* (a single writer that coordinates novelty); time as first-class
- **Spec-ulation** (2016) — Semantic versioning is broken; "change" is either growth or breakage; dependency hell is mutability hell; never break, only accrete (accretion/relaxation/fixation are the complete set of safe changes)
- **Maybe Not** (2018) — Schema optionality done wrong; separating attributes, schemas, and selections; context-dependent requirements
- **Design in Practice** (2023) — Demystifying design as concrete practice; phases (Describe/Diagnose/Delimit/Direction/Design/Dev); Socratic method; writing as thinking
- **Transducers** (2014) — The canonical worked example of decomplecting: separating transformation from source and from context; one composable abstraction across collections, sequences, channels, and observables
- **Effective Programs** (2017) — Situated programs; the problems of programming ranked by cost; "types are an anti-pattern for maintenance and extensibility"; data abstractions vs. data concretions
- **Design, Composition and Performance** (2013) — Design is taking things apart; information vs. mechanism; a solution larger than the problem is two problems; instruments are limited yet sufficient
- **Persistent Data Structures and Managed References** — Bit-mapped hash tries; structural sharing as the mechanism that makes immutability practical

### Stuart Halloway
- **Debugging with the Scientific Method** (2015)
- **REPL-Driven Development** (2017)
- **Sherlock Holmes, Consulting Developer** (2019)
- **Running With Scissors: Live Coding With Data** (2018)
- **Agility & Robustness: Clojure Spec** (2016)

### Stuart Sierra
- **Components: Just Enough Structure** (2014)

### Alex Miller
- **Dependency Heaven** (2017)

### David Nolen
- **The Functional Final Frontier** (2014)
- **Invention, Innovation and ClojureScript** (2014)

### Alan Kay
- **The Future Doesn't Have to Be Incremental** (2014)

### Guy Steele
- **How to Think About Parallel Programming: Not!** (2010)

### Evan Czaplicki
- **The Hard Parts of Open Source** (2018)
