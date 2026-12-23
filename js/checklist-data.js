// The Revision checklist: every AQA GCSE Physics (8463) spec point, in spec order, with what a student
// should be able to do, in our own words. Each line finishes the sentence "I can…".
// c: spec point. t: its name. po: Physics only. ht: Higher only (both, for the whole point).
// A line that starts [H], [P] or [RP] is Higher only, Physics only or a required practical.
// The tools for each point come from js/spec-index-data.js, and the questions from the tags in
// scripts/quiz-raw (see scripts/build-quiz-bank.js).
window.CHECKLIST_TOPICS = [
  { id: '4.1', name: 'Energy', colour: '--t-energy' },
  { id: '4.2', name: 'Electricity', colour: '--t-electricity' },
  { id: '4.3', name: 'Particle model of matter', colour: '--t-particles' },
  { id: '4.4', name: 'Atomic structure', colour: '--t-atomic' },
  { id: '4.5', name: 'Forces', colour: '--t-forces' },
  { id: '4.6', name: 'Waves', colour: '--t-waves' },
  { id: '4.7', name: 'Magnetism and electromagnetism', colour: '--t-magnetism' },
  { id: '4.8', name: 'Space physics', colour: '--t-space' },
];
window.CHECKLIST = [
  // ---------- 4.1 Energy ----------
  { c: '4.1.1.1', t: 'Energy stores and systems', s: [
    'name the energy stores, and say what a system is',
    'describe how energy moves between stores when a system changes, such as a ball thrown upwards, a car braking or a kettle boiling water',
  ] },
  { c: '4.1.1.2', t: 'Changes in energy', s: [
    'calculate kinetic energy with Eₖ = ½ m v²',
    'calculate gravitational potential energy with Eₚ = m g h',
    'calculate the elastic potential energy in a stretched spring with Eₑ = ½ k e²',
  ] },
  { c: '4.1.1.3', t: 'Energy changes in systems', s: [
    'say what specific heat capacity means, and use ΔE = m c Δθ',
    '[RP] describe how to measure the specific heat capacity of a material',
  ] },
  { c: '4.1.1.4', t: 'Power', s: [
    'say what power means, and that 1 watt is 1 joule per second',
    'calculate power with P = E ÷ t and P = W ÷ t',
    'compare two machines that do the same job in different times',
  ] },
  { c: '4.1.2.1', t: 'Energy transfers in a system', s: [
    'use the idea that energy is never created or destroyed, only transferred, stored or dissipated',
    'explain ways to reduce wasted energy, such as lubrication and thermal insulation',
    'say how thermal conductivity, and the thickness of the walls, affect how quickly a building cools',
    '[P][RP] describe how to test how well different materials insulate',
  ] },
  { c: '4.1.2.2', t: 'Efficiency', s: [
    'calculate efficiency from energy or from power, as a decimal or a percentage',
    '[H] describe ways to make an energy transfer more efficient',
  ] },
  { c: '4.1.3', t: 'National and global energy resources', s: [
    'name the main energy resources, and say which are renewable',
    'compare how they are used, how reliable they are and how they affect the environment',
    'describe how the use of energy resources has changed over time, and why it can be hard to change it faster',
  ] },

  // ---------- 4.2 Electricity ----------
  { c: '4.2.1.1', t: 'Circuit diagram symbols', s: [
    'draw and recognise the circuit symbols',
    'draw and read circuit diagrams',
  ] },
  { c: '4.2.1.2', t: 'Electrical charge and current', s: [
    'say that current is the rate of flow of charge, and use Q = I t',
    'use the fact that the current is the same everywhere in a single closed loop',
  ] },
  { c: '4.2.1.3', t: 'Current, resistance and potential difference', s: [
    'use V = I R',
    'say what happens to the current when the resistance or the potential difference changes',
    '[RP] describe how to investigate the resistance of a wire, and of resistors in series and parallel',
  ] },
  { c: '4.2.1.4', t: 'Resistors', s: [
    'sketch and explain the I–V graphs of a resistor, a filament lamp and a diode',
    'describe how the resistance of a thermistor and an LDR changes, and give a use for each',
    '[RP] describe how to measure the I–V characteristic of a component',
  ] },
  { c: '4.2.2', t: 'Series and parallel circuits', s: [
    'describe what the current, potential difference and resistance do in series and in parallel circuits',
    'calculate currents, potential differences and total resistance in series circuits',
    'explain why adding a resistor in parallel makes the total resistance smaller',
  ] },
  { c: '4.2.3.1', t: 'Direct and alternating potential difference', s: [
    'explain the difference between direct and alternating potential difference',
    'recall that UK mains is a.c., 50 Hz and about 230 V',
  ] },
  { c: '4.2.3.2', t: 'Mains electricity', s: [
    'give the colour and the job of the live, neutral and earth wires',
    'explain why the live wire can be dangerous even when the switch is off',
    'explain how the earth wire keeps you safe',
  ] },
  { c: '4.2.4.1', t: 'Power in circuits', s: [
    'use P = V I and P = I² R',
  ] },
  { c: '4.2.4.2', t: 'Energy transfers in everyday appliances', s: [
    'use E = P t and E = Q V',
    'describe the energy transfers in appliances with motors and heaters',
    'explain what an appliance’s power rating tells you',
  ] },
  { c: '4.2.4.3', t: 'The National Grid', s: [
    'describe the National Grid, and what step-up and step-down transformers do in it',
    'explain why a high potential difference makes it efficient',
  ] },
  { c: '4.2.5.1', t: 'Static charge', po: 1, s: [
    'explain how rubbing insulators together charges them, by moving electrons',
    'use the rule that like charges repel and unlike charges attract',
    'explain what causes a spark',
  ] },
  { c: '4.2.5.2', t: 'Electric fields', po: 1, s: [
    'draw the electric field around a charged sphere',
    'use electric fields to explain the force between charged objects, and sparks',
  ] },

  // ---------- 4.3 Particle model of matter ----------
  { c: '4.3.1.1', t: 'Density of materials', s: [
    'use ρ = m ÷ V',
    'explain the densities of solids, liquids and gases with the particle model',
    '[RP] describe how to find the density of regular and irregular solids, and of liquids',
  ] },
  { c: '4.3.1.2', t: 'Changes of state', s: [
    'name the changes of state, and say that mass is conserved',
    'say what sublimation is: a solid turning straight into a gas',
    'explain why a change of state is a physical change, not a chemical one',
  ] },
  { c: '4.3.2.1', t: 'Internal energy', s: [
    'say that internal energy is the total kinetic and potential energy of the particles',
    'describe what heating does to the internal energy of a system',
  ] },
  { c: '4.3.2.2', t: 'Temperature changes and specific heat capacity', s: [
    'use ΔE = m c Δθ',
    'say what the temperature rise depends on: the mass, the material and the energy supplied',
  ] },
  { c: '4.3.2.3', t: 'Changes of state and specific latent heat', s: [
    'use E = m L, for fusion and for vaporisation',
    'read heating and cooling graphs, and explain the flat parts',
    'explain the difference between specific heat capacity and specific latent heat',
  ] },
  { c: '4.3.3.1', t: 'Particle motion in gases', s: [
    'describe the random motion of gas particles, and how it is linked to temperature',
    'explain why heating a gas at constant volume raises its pressure',
  ] },
  { c: '4.3.3.2', t: 'Pressure in gases', po: 1, s: [
    'explain, with particles, why a bigger volume means a lower pressure at the same temperature',
    'use p V = constant',
  ] },
  { c: '4.3.3.3', t: 'Increasing the pressure of a gas', po: 1, ht: 1, s: [
    'explain why doing work on a gas can make it hotter, as in a bicycle pump',
  ] },

  // ---------- 4.4 Atomic structure ----------
  { c: '4.4.1.1', t: 'The structure of an atom', s: [
    'describe the parts of an atom, and where most of its mass is',
    'give the size of an atom (about 1 × 10⁻¹⁰ m), and say how small the nucleus is compared with it',
    'say how electrons move between energy levels by absorbing or emitting electromagnetic radiation',
  ] },
  { c: '4.4.1.2', t: 'Mass number, atomic number and isotopes', s: [
    'use the atomic number and mass number to find the numbers of protons, neutrons and electrons',
    'say what isotopes are, and how an atom becomes a positive ion',
  ] },
  { c: '4.4.1.3', t: 'The development of the model of the atom', s: [
    'describe the plum pudding model and the nuclear model, and the differences between them',
    'explain how the alpha particle scattering experiment changed the model',
    'say what Bohr and Chadwick added',
  ] },
  { c: '4.4.2.1', t: 'Radioactive decay and nuclear radiation', s: [
    'say that decay is random, and what activity and count-rate mean',
    'describe what alpha, beta and gamma are, and say that a nucleus can also give out a neutron',
    'compare how far they travel in air, what stops them and how ionising they are',
  ] },
  { c: '4.4.2.2', t: 'Nuclear equations', s: [
    'balance nuclear equations for alpha and beta decay',
    'say how each type of radiation changes the mass and charge of the nucleus',
  ] },
  { c: '4.4.2.3', t: 'Half-life', s: [
    'say what half-life means',
    'find a half-life from a graph or from data',
    '[H] calculate the net decline after a number of half-lives, as a ratio',
  ] },
  { c: '4.4.2.4', t: 'Radioactive contamination', s: [
    'explain the difference between contamination and irradiation',
    'compare their hazards, and give suitable precautions',
    'explain why studies of the effects of radiation are published and checked by other scientists (peer review)',
  ] },
  { c: '4.4.3.1', t: 'Background radiation', po: 1, s: [
    'give natural and man-made sources of background radiation',
    'say how the dose depends on where people live and the work they do',
  ] },
  { c: '4.4.3.2', t: 'Different half-lives', po: 1, s: [
    'explain how the half-life of an isotope affects how hazardous it is',
  ] },
  { c: '4.4.3.3', t: 'Uses of nuclear radiation', po: 1, s: [
    'describe how radiation is used to look inside the body and to destroy unwanted tissue',
    'weigh up the risks and benefits of using it',
  ] },
  { c: '4.4.4.1', t: 'Nuclear fission', po: 1, s: [
    'describe nuclear fission, and draw a chain reaction',
    'explain the difference between a nuclear reactor and a nuclear weapon',
  ] },
  { c: '4.4.4.2', t: 'Nuclear fusion', po: 1, s: [
    'describe nuclear fusion, and say where the energy comes from',
  ] },

  // ---------- 4.5 Forces ----------
  { c: '4.5.1.1', t: 'Scalar and vector quantities', s: [
    'explain the difference between scalars and vectors, with examples',
    'draw a vector as an arrow, where the length shows its size',
  ] },
  { c: '4.5.1.2', t: 'Contact and non-contact forces', s: [
    'sort forces into contact and non-contact, with examples of each',
    'describe the pair of forces when two objects interact',
  ] },
  { c: '4.5.1.3', t: 'Gravity', s: [
    'explain the difference between mass and weight',
    'use W = m g',
    'say what the centre of mass is, and how weight is measured',
  ] },
  { c: '4.5.1.4', t: 'Resultant forces', s: [
    'calculate the resultant of two forces in a straight line',
    '[H] draw and read free body diagrams',
    '[H] resolve a force into two components at right angles',
    '[H] find the resultant of two forces with a scale drawing',
  ] },
  { c: '4.5.2', t: 'Work done and energy transfer', s: [
    'use W = F s, and say that 1 joule is 1 newton-metre',
    'describe the energy transfer when work is done, including against friction',
  ] },
  { c: '4.5.3', t: 'Forces and elasticity', s: [
    'explain the difference between elastic and inelastic deformation',
    'explain why it takes more than one force to stretch, bend or compress an object that stays still',
    'use F = k e and Eₑ = ½ k e²',
    'read force–extension graphs, and find the limit of proportionality',
    '[RP] describe how to investigate force and extension for a spring',
  ] },
  { c: '4.5.4', t: 'Moments, levers and gears', po: 1, s: [
    'use M = F d',
    'use the principle of moments for a balanced object',
    'explain how levers and gears pass on the turning effect of a force',
  ] },
  { c: '4.5.5.1.1', t: 'Pressure in a fluid', po: 1, s: [
    'use p = F ÷ A',
    'say that a fluid pushes at right angles to any surface',
  ] },
  { c: '4.5.5.1.2', t: 'Pressure in a column of liquid', po: 1, ht: 1, s: [
    'use p = h ρ g, and find the difference in pressure between two depths',
    'explain upthrust, and why objects float or sink',
  ] },
  { c: '4.5.5.2', t: 'Atmospheric pressure', po: 1, s: [
    'explain what causes atmospheric pressure',
    'explain why it gets lower as you go higher',
  ] },
  { c: '4.5.6.1.1', t: 'Distance and displacement', s: [
    'explain the difference between distance and displacement',
    'give a displacement with its size and its direction',
  ] },
  { c: '4.5.6.1.2', t: 'Speed', s: [
    'use s = v t, and work out an average speed',
    'say what affects how fast a person walks, runs or cycles: age, terrain, fitness and distance',
    'recall typical speeds: walking 1.5 m/s, running 3 m/s, cycling 6 m/s and sound in air 330 m/s',
  ] },
  { c: '4.5.6.1.3', t: 'Velocity', s: [
    'explain the difference between speed and velocity',
    '[H] explain why an object moving in a circle at a steady speed has a changing velocity',
  ] },
  { c: '4.5.6.1.4', t: 'Distance–time graphs', s: [
    'draw and read distance–time graphs',
    'find a speed from the gradient',
    '[H] find the speed at one instant by drawing a tangent',
  ] },
  { c: '4.5.6.1.5', t: 'Acceleration', s: [
    'use a = Δv ÷ t and v² − u² = 2 a s',
    'estimate the size of everyday accelerations',
    'draw and read velocity–time graphs, and find an acceleration from the gradient',
    'explain how a falling object reaches its terminal velocity',
    '[H] find the distance travelled from the area under a velocity–time graph',
    '[P] draw and explain the velocity–time graph of an object that reaches terminal velocity',
  ] },
  { c: '4.5.6.2.1', t: 'Newton’s first law', s: [
    'say what happens to still and moving objects when the resultant force is zero',
    'use it to explain why a vehicle moves at a steady speed',
    '[H] say what inertia means',
  ] },
  { c: '4.5.6.2.2', t: 'Newton’s second law', s: [
    'use F = m a',
    'say how acceleration depends on the resultant force and on the mass',
    '[H] say what inertial mass means',
    '[RP] describe how to investigate the effect of force and mass on acceleration',
  ] },
  { c: '4.5.6.2.3', t: 'Newton’s third law', s: [
    'say that when two objects interact, the forces on them are equal and opposite',
    'pick out third law pairs in everyday examples',
  ] },
  { c: '4.5.6.3.1', t: 'Stopping distance', s: [
    'use stopping distance = thinking distance + braking distance',
    '[P] estimate stopping distances at different speeds, and read graphs of them',
  ] },
  { c: '4.5.6.3.2', t: 'Reaction time', s: [
    'recall typical reaction times (0.2 s to 0.9 s), and what makes them longer',
    'describe ways to measure reaction time, and judge the results',
  ] },
  { c: '4.5.6.3.3', t: 'What affects braking distance', s: [
    'explain how the weather, the road, the brakes and the tyres affect braking distance',
    'explain what this means for road safety',
  ] },
  { c: '4.5.6.3.4', t: 'Braking and energy', s: [
    'describe the work done by the brakes, and why they get hot',
    'explain the dangers of a very large deceleration',
    '[H] estimate the forces when a vehicle slows down',
  ] },
  { c: '4.5.7.1', t: 'Momentum', ht: 1, s: [
    'use p = m v',
  ] },
  { c: '4.5.7.2', t: 'Conservation of momentum', ht: 1, s: [
    'use conservation of momentum to explain what happens in a collision or an explosion',
    '[P] calculate velocities before and after a collision',
  ] },
  { c: '4.5.7.3', t: 'Changes in momentum', po: 1, ht: 1, s: [
    'use F = m Δv ÷ Δt, and say that force is the rate of change of momentum',
    'explain how air bags, seat belts, crash mats and cycle helmets reduce the force',
  ] },

  // ---------- 4.6 Waves ----------
  { c: '4.6.1.1', t: 'Transverse and longitudinal waves', s: [
    'explain the difference between transverse and longitudinal waves, with examples',
    'give evidence that the wave travels, not the water or the air',
  ] },
  { c: '4.6.1.2', t: 'Properties of waves', s: [
    'say what amplitude, wavelength, frequency and period mean, and find them on a diagram',
    'use v = f λ and T = 1 ÷ f',
    'describe how to measure the speed of sound in air, and of ripples on water',
    '[RP] describe how to measure waves in a ripple tank and in a solid',
    '[P] explain how the speed, frequency and wavelength of sound change when it goes into another material',
  ] },
  { c: '4.6.1.3', t: 'Reflection of waves', po: 1, s: [
    'draw ray diagrams for reflection',
    'describe reflection, absorption and transmission at a boundary',
    '[RP] describe how to investigate the reflection and refraction of light',
  ] },
  { c: '4.6.1.4', t: 'Sound waves', po: 1, ht: 1, s: [
    'describe how sound waves make solids, such as the ear drum, vibrate',
    'recall that people hear from 20 Hz to 20 kHz, and explain why there is a limit',
  ] },
  { c: '4.6.1.5', t: 'Waves for detection and exploration', po: 1, ht: 1, s: [
    'explain how ultrasound is used for scans, and find distances from echoes',
    'explain how echo sounding measures the depth of water',
    'explain how P-waves and S-waves give evidence for the Earth’s structure',
  ] },
  { c: '4.6.2.1', t: 'Types of electromagnetic waves', s: [
    'name the seven groups in order of wavelength and frequency',
    'say what all electromagnetic waves have in common',
  ] },
  { c: '4.6.2.2', t: 'Properties of electromagnetic waves 1', s: [
    'draw ray diagrams for refraction',
    '[H] explain refraction with a change of speed, using wave fronts',
    '[H] say that what a material does to electromagnetic waves (absorb, transmit, refract or reflect) depends on their wavelength',
    '[RP] describe how to investigate the infrared radiation from different surfaces',
  ] },
  { c: '4.6.2.3', t: 'Properties of electromagnetic waves 2', s: [
    'say where electromagnetic waves come from, including gamma rays from the nucleus',
    'describe the dangers of ultraviolet waves, X-rays and gamma rays',
    '[H] explain how radio waves are produced and received',
  ] },
  { c: '4.6.2.4', t: 'Uses of electromagnetic waves', s: [
    'give uses for each type of electromagnetic wave',
    '[H] explain why each type suits its use',
  ] },
  { c: '4.6.2.5', t: 'Lenses', po: 1, s: [
    'draw ray diagrams for convex and concave lenses',
    'describe an image as real or virtual, upright or inverted, magnified or diminished',
    'use magnification = image height ÷ object height',
  ] },
  { c: '4.6.2.6', t: 'Visible light', po: 1, s: [
    'explain specular and diffuse reflection',
    'explain the colour of an object, and what a filter does',
    'explain the difference between transparent, translucent and opaque',
  ] },
  { c: '4.6.3.1', t: 'Emission and absorption of infrared radiation', po: 1, s: [
    'say that all objects emit and absorb infrared radiation, and hotter ones emit more',
    'say what a perfect black body is',
  ] },
  { c: '4.6.3.2', t: 'Perfect black bodies and radiation', po: 1, s: [
    'describe how temperature changes the intensity and the wavelengths an object emits',
    '[H] explain a steady, rising or falling temperature by comparing the radiation absorbed and emitted',
    '[H] use this to explain the temperature of the Earth',
  ] },

  // ---------- 4.7 Magnetism and electromagnetism ----------
  { c: '4.7.1.1', t: 'Poles of a magnet', s: [
    'use the rule that like poles repel and unlike poles attract',
    'explain the difference between permanent and induced magnets',
  ] },
  { c: '4.7.1.2', t: 'Magnetic fields', s: [
    'name the magnetic materials: iron, steel, cobalt and nickel',
    'draw the field of a bar magnet, and describe how to plot it with a compass',
    'explain how a compass gives evidence for the Earth’s magnetic core',
  ] },
  { c: '4.7.2.1', t: 'Electromagnetism', s: [
    'draw the magnetic field around a straight wire and around a solenoid',
    'explain what makes an electromagnet stronger',
    '[P] explain how devices that use electromagnets work, such as an electric bell, from a diagram',
  ] },
  { c: '4.7.2.2', t: 'Fleming’s left-hand rule', ht: 1, s: [
    'use Fleming’s left-hand rule to find the direction of the force',
    'use F = B I l, and say what makes the force bigger',
  ] },
  { c: '4.7.2.3', t: 'Electric motors', ht: 1, s: [
    'explain why the coil of an electric motor turns',
  ] },
  { c: '4.7.2.4', t: 'Loudspeakers', po: 1, ht: 1, s: [
    'explain how a moving-coil loudspeaker and headphones work',
  ] },
  { c: '4.7.3.1', t: 'Induced potential', po: 1, ht: 1, s: [
    'explain how a potential difference is induced in a wire or a coil',
    'say what changes its size and its direction',
    'say that an induced current makes a field that opposes the change',
  ] },
  { c: '4.7.3.2', t: 'Uses of the generator effect', po: 1, ht: 1, s: [
    'explain how an alternator makes a.c. and a dynamo makes d.c.',
    'draw and read graphs of their potential difference against time',
  ] },
  { c: '4.7.3.3', t: 'Microphones', po: 1, ht: 1, s: [
    'explain how a moving-coil microphone works',
  ] },
  { c: '4.7.3.4', t: 'Transformers', po: 1, ht: 1, s: [
    'explain how a transformer works, and why it needs a.c.',
    'use Vₚ ÷ Vₛ = nₚ ÷ nₛ and Vₛ Iₛ = Vₚ Iₚ',
    'explain why transformers help the National Grid',
  ] },

  // ---------- 4.8 Space physics ----------
  { c: '4.8.1.1', t: 'Our solar system', po: 1, s: [
    'describe what is in our solar system, and that it is part of the Milky Way galaxy',
    'explain how the Sun formed, and what keeps a star in balance',
  ] },
  { c: '4.8.1.2', t: 'The life cycle of a star', po: 1, s: [
    'describe the life cycles of a star like the Sun and of a much more massive star',
    'explain where the elements come from',
  ] },
  { c: '4.8.1.3', t: 'Orbital motion and satellites', po: 1, s: [
    'say that gravity keeps planets, moons and satellites in orbit',
    'compare planets, moons and artificial satellites',
    '[H] explain why the velocity changes in a circular orbit but the speed doesn’t',
    '[H] explain why a change of speed means a change of radius for a stable orbit',
  ] },
  { c: '4.8.2', t: 'Red-shift', po: 1, s: [
    'explain what red-shift is, and how it changes with distance',
    'explain how it gives evidence for an expanding universe and the Big Bang',
    'say what scientists still don’t understand, such as dark mass and dark energy',
  ] },
];

// ---------- What a student has marked, saved on this device ----------
// 'check.rag' is { '4.1.1.1': 'r' | 'a' | 'g' }. Used by the checklist and by its quizzes.
window.PKCheck = (() => {
  const NAMES = { r: 'Red', a: 'Amber', g: 'Green' };
  const MEANS = { r: 'I don’t know this yet', a: 'I know some of it', g: 'I know this' };
  // Someone who has chosen GCSE Combined on the home page starts on Combined here too
  const course = () => PK.store.get('check.course', PK.store.get('home.level', '') === 'combined' ? 'combined' : 'physics');
  const tier = () => (PK.store.get('check.tier', 'higher') === 'foundation' ? 'foundation' : 'higher');
  const marks = () => { const m = PK.store.get('check.rag', {}); return m && typeof m === 'object' ? m : {}; };
  function mark(code, v) { const m = marks(); if (v) m[code] = v; else delete m[code]; PK.store.set('check.rag', m); PK.keep(); }
  // Is something flagged Physics only or Higher in this student's course?
  const fits = (po, ht) => !(po && course() === 'combined') && !(ht && tier() === 'foundation');
  // A line of the checklist: { text, po, ht, rp }
  function line(s) {
    const o = { text: s };
    for (let m; (m = o.text.match(/^\[(H|P|RP)\]\s*/)); o.text = o.text.slice(m[0].length)) o[{ H: 'ht', P: 'po', RP: 'rp' }[m[1]]] = true;
    return o;
  }
  const points = () => window.CHECKLIST.filter((p) => fits(p.po, p.ht));
  const lines = (p) => p.s.map(line).filter((l) => fits(l.po, l.ht));
  const byCode = (c) => window.CHECKLIST.find((p) => p.c === c);
  // The GCSE questions in the bank on a spec point that suit this course and tier
  const questionsOn = (code, bank) => bank.filter((q) => (q.sp || '').split(' ').some((s) => {
    const flags = (s.match(/[hp]+$/) || [''])[0];
    return s.slice(0, s.length - flags.length) === code && fits(flags.includes('p'), flags.includes('h'));
  }));
  // The three buttons for a point
  const buttons = (code) => {
    const now = marks()[code];
    return `<div class="rag" role="group" aria-label="How sure are you?" data-rag="${code}">${['r', 'a', 'g'].map((k) => `<button type="button" class="rag-b ${k}" data-v="${k}" aria-pressed="${now === k}"><span class="dot" aria-hidden="true"></span>${NAMES[k]}</button>`).join('')}</div>`;
  };
  // Tapping a colour marks the point; tapping it again clears it
  function listen(root, after) {
    root.addEventListener('click', (e) => {
      const b = e.target.closest('.rag-b'); if (!b) return;
      const box = b.closest('.rag'), code = box.dataset.rag, v = marks()[code] === b.dataset.v ? null : b.dataset.v;
      mark(code, v);
      box.querySelectorAll('.rag-b').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === v)));
      if (after) after(code, v);
    });
  }
  return { NAMES, MEANS, course, tier, marks, mark, fits, line, lines, points, byCode, questionsOn, buttons, listen };
})();
